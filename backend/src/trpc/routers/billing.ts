import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure } from "../trpc.js";
import { db } from "../../db/client.js";
import { subscriptions, users } from "../../db/schema.js";
import { eq } from "drizzle-orm";
import { createCheckoutSession, createBillingPortalSession } from "../../services/stripe.js";

export const billingRouter = router({
  createCheckoutSession: protectedProcedure
    .input(z.object({ plan: z.enum(["pro", "enterprise"]) }))
    .mutation(async ({ ctx, input }) => {
      const user = await db.query.users.findFirst({ where: eq(users.id, ctx.user.id) });
      if (!user) throw new TRPCError({ code: "NOT_FOUND" });
      return createCheckoutSession({ userId: user.id, userEmail: user.email, plan: input.plan });
    }),

  createPortalSession: protectedProcedure.mutation(async ({ ctx }) => {
    const sub = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.userId, ctx.user.id),
    });
    if (!sub?.stripeCustomerId) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Nenhuma assinatura encontrada." });
    }
    return createBillingPortalSession(sub.stripeCustomerId);
  }),

  getSubscription: protectedProcedure.query(async ({ ctx }) => {
    const sub = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.userId, ctx.user.id),
    });
    return (
      sub ?? {
        plan: "free" as const,
        status: "active" as const,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
      }
    );
  }),
});
