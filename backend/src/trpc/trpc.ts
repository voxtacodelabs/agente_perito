import { initTRPC, TRPCError } from "@trpc/server";
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { verifyAccessToken } from "../services/auth.js";
import { db } from "../db/client.js";
import { usageCounters } from "../db/schema.js";
import { eq, and } from "drizzle-orm";

export function createContext({ req }: CreateExpressContextOptions) {
  const authHeader = req.headers.authorization;
  let user: { id: number; role: "user" | "admin"; plan: "free" | "pro" | "enterprise" } | null =
    null;

  if (authHeader?.startsWith("Bearer ")) {
    try {
      const payload = verifyAccessToken(authHeader.slice("Bearer ".length));
      user = { id: payload.sub, role: payload.role, plan: payload.plan };
    } catch {
      // Invalid/expired token: leave user null; protectedProcedure will reject.
    }
  }

  return { user, req };
}

export type Context = ReturnType<typeof createContext>;

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;

/** Requires a valid access token. */
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Faça login para continuar." });
  }
  return next({ ctx: { ...ctx, user: ctx.user } });
});

/** Requires the "admin" role, e.g. for the owner's internal dashboard. */
export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Acesso restrito ao administrador." });
  }
  return next({ ctx });
});

/**
 * Enforces the Free tier's monthly quota for a given resource before letting
 * the request through, and increments the counter on success via `next()`.
 * Pro/Enterprise plans have Infinity limits so this is a no-op for them.
 */
export function withMonthlyLimit(resource: "chatMessagesUsed" | "calculationsUsed", limit: number) {
  return protectedProcedure.use(async ({ ctx, next }) => {
    if (limit === Infinity) return next({ ctx });

    const periodKey = new Date().toISOString().slice(0, 7); // "YYYY-MM"
    const existing = await db.query.usageCounters.findFirst({
      where: and(eq(usageCounters.userId, ctx.user.id), eq(usageCounters.periodKey, periodKey)),
    });

    const used = resource === "chatMessagesUsed" ? existing?.chatMessagesUsed ?? 0 : existing?.calculationsUsed ?? 0;
    if (used >= limit) {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: "Limite mensal do plano Gratuito atingido. Faça upgrade para continuar.",
      });
    }

    const result = await next({ ctx });

    if (existing) {
      await db
        .update(usageCounters)
        .set({ [resource]: used + 1 })
        .where(eq(usageCounters.id, existing.id));
    } else {
      await db.insert(usageCounters).values({
        userId: ctx.user.id,
        periodKey,
        [resource]: 1,
      });
    }

    return result;
  });
}
