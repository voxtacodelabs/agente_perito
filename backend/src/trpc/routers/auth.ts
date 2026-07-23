import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, publicProcedure, protectedProcedure } from "../trpc.js";
import { db } from "../../db/client.js";
import { users } from "../../db/schema.js";
import { eq } from "drizzle-orm";
import {
  hashPassword,
  verifyPassword,
  signAccessToken,
  issueRefreshToken,
  consumeRefreshToken,
  revokeAllRefreshTokens,
} from "../../services/auth.js";
import { notifyOwner } from "../../services/notifications.js";

const emailSchema = z.string().email().max(320);
const passwordSchema = z
  .string()
  .min(8, "A senha deve ter ao menos 8 caracteres.")
  .max(128);

export const authRouter = router({
  signup: publicProcedure
    .input(
      z.object({
        name: z.string().min(2).max(255),
        email: emailSchema,
        password: passwordSchema,
      })
    )
    .mutation(async ({ input }) => {
      const existing = await db.query.users.findFirst({ where: eq(users.email, input.email) });
      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "Este e-mail já está cadastrado." });
      }

      const passwordHash = await hashPassword(input.password);
      const [result] = await db.insert(users).values({
        name: input.name,
        email: input.email,
        passwordHash,
      });

      const userId = result.insertId;
      const accessToken = signAccessToken({ sub: userId, role: "user", plan: "free" });
      const refreshToken = await issueRefreshToken(userId);

      await notifyOwner.newUser({ name: input.name, email: input.email });

      return { accessToken, refreshToken, user: { id: userId, name: input.name, email: input.email, plan: "free" as const } };
    }),

  login: publicProcedure
    .input(z.object({ email: emailSchema, password: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const user = await db.query.users.findFirst({ where: eq(users.email, input.email) });
      if (!user || !user.passwordHash) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "E-mail ou senha inválidos." });
      }

      const valid = await verifyPassword(input.password, user.passwordHash);
      if (!valid) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "E-mail ou senha inválidos." });
      }

      const accessToken = signAccessToken({ sub: user.id, role: user.role, plan: user.plan });
      const refreshToken = await issueRefreshToken(user.id);

      return {
        accessToken,
        refreshToken,
        user: { id: user.id, name: user.name, email: user.email, plan: user.plan },
      };
    }),

  refresh: publicProcedure
    .input(z.object({ refreshToken: z.string() }))
    .mutation(async ({ input }) => {
      const userId = await consumeRefreshToken(input.refreshToken);
      if (!userId) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Sessão expirada. Faça login novamente." });
      }
      const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
      if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

      const accessToken = signAccessToken({ sub: user.id, role: user.role, plan: user.plan });
      const newRefreshToken = await issueRefreshToken(user.id);
      return { accessToken, refreshToken: newRefreshToken };
    }),

  logout: protectedProcedure.mutation(async ({ ctx }) => {
    await revokeAllRefreshTokens(ctx.user.id);
    return { success: true };
  }),

  me: protectedProcedure.query(async ({ ctx }) => {
    const user = await db.query.users.findFirst({ where: eq(users.id, ctx.user.id) });
    if (!user) throw new TRPCError({ code: "NOT_FOUND" });
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      plan: user.plan,
      planStatus: user.planStatus,
      role: user.role,
    };
  }),
});
