import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure, withMonthlyLimit } from "../trpc.js";
import { db } from "../../db/client.js";
import { conversations, messages } from "../../db/schema.js";
import { and, desc, eq } from "drizzle-orm";
import { askPerito } from "../../services/llm.js";
import { notifyOwner } from "../../services/notifications.js";
import { PLANS } from "../../config/products.js";

/** Throws NOT_FOUND unless the conversation belongs to the requesting user. */
async function assertOwnsConversation(conversationId: number, userId: number) {
  const conv = await db.query.conversations.findFirst({
    where: and(eq(conversations.id, conversationId), eq(conversations.userId, userId)),
  });
  if (!conv) throw new TRPCError({ code: "NOT_FOUND", message: "Conversa não encontrada." });
  return conv;
}

export const chatRouter = router({
  createConversation: protectedProcedure
    .input(z.object({ title: z.string().max(255).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [result] = await db.insert(conversations).values({
        userId: ctx.user.id,
        title: input.title ?? "Nova consulta",
      });
      const conversationId = result.insertId;

      await notifyOwner.newConsultation({ userId: ctx.user.id, conversationId });

      return { id: conversationId };
    }),

  getConversations: protectedProcedure.query(async ({ ctx }) => {
    return db.query.conversations.findMany({
      where: eq(conversations.userId, ctx.user.id),
      orderBy: [desc(conversations.updatedAt)],
    });
  }),

  getMessages: protectedProcedure
    .input(z.object({ conversationId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      await assertOwnsConversation(input.conversationId, ctx.user.id);
      return db.query.messages.findMany({
        where: eq(messages.conversationId, input.conversationId),
        orderBy: [messages.createdAt],
      });
    }),

  sendMessage: withMonthlyLimit("chatMessagesUsed", PLANS.free.limits.chatMessagesPerMonth)
    .input(
      z.object({
        conversationId: z.number().int().positive(),
        content: z.string().min(1).max(8000),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await assertOwnsConversation(input.conversationId, ctx.user.id);

      await db.insert(messages).values({
        conversationId: input.conversationId,
        role: "user",
        content: input.content,
      });

      const history = await db.query.messages.findMany({
        where: eq(messages.conversationId, input.conversationId),
        orderBy: [messages.createdAt],
      });

      const result = await askPerito(
        history.map((m) => ({ role: m.role, content: m.content }))
      );

      await db.insert(messages).values({
        conversationId: input.conversationId,
        role: "assistant",
        content: result.text,
      });

      await db
        .update(conversations)
        .set({ updatedAt: new Date() })
        .where(eq(conversations.id, input.conversationId));

      return { reply: result.text };
    }),
});
