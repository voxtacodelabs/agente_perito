/**
 * Agente Perito — Database schema (Drizzle ORM / MySQL)
 *
 * Design notes:
 * - `users` holds auth + plan cache (denormalized `plan`/`planStatus` for fast reads;
 *   `subscriptions` remains the source of truth reconciled from Stripe webhooks).
 * - `conversations`/`messages` back the chat feature; ownership is enforced at the
 *   tRPC procedure layer (see trpc/routers/chat.ts) — every query is scoped to userId.
 * - `calculations` persists each verba computed in the calculator so a user (or their
 *   accountant/lawyer) can retrieve a full dossiê ("processo") later.
 * - `contacts` backs the public contact form.
 * - `usageCounters` enforces the Free tier's monthly quota without extra queries.
 */
import {
  mysqlTable,
  serial,
  int,
  varchar,
  text,
  mysqlEnum,
  timestamp,
  boolean,
  decimal,
  json,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/* ------------------------------------------------------------------ */
/* Users & auth                                                       */
/* ------------------------------------------------------------------ */

export const users = mysqlTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }), // null when OAuth-only
    oauthProvider: varchar("oauth_provider", { length: 64 }), // e.g. "google", null for email/password
    oauthSubject: varchar("oauth_subject", { length: 255 }),
    role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
    plan: mysqlEnum("plan", ["free", "pro", "enterprise"]).default("free").notNull(),
    planStatus: mysqlEnum("plan_status", ["active", "canceled", "past_due", "none"])
      .default("none")
      .notNull(),
    emailVerifiedAt: timestamp("email_verified_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    emailIdx: uniqueIndex("users_email_idx").on(t.email),
  })
);

export const refreshTokens = mysqlTable(
  "refresh_tokens",
  {
    id: serial("id").primaryKey(),
    userId: int("user_id").notNull(),
    tokenHash: varchar("token_hash", { length: 255 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    revokedAt: timestamp("revoked_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdx: index("refresh_tokens_user_idx").on(t.userId),
  })
);

/* ------------------------------------------------------------------ */
/* Chat (Perito IA)                                                    */
/* ------------------------------------------------------------------ */

export const conversations = mysqlTable(
  "conversations",
  {
    id: serial("id").primaryKey(),
    userId: int("user_id").notNull(),
    title: varchar("title", { length: 255 }).default("Nova consulta").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    userIdx: index("conversations_user_idx").on(t.userId),
  })
);

export const messages = mysqlTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    conversationId: int("conversation_id").notNull(),
    role: mysqlEnum("role", ["user", "assistant"]).notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    convIdx: index("messages_conversation_idx").on(t.conversationId),
  })
);

/* ------------------------------------------------------------------ */
/* Calculator (verbas trabalhistas)                                    */
/* ------------------------------------------------------------------ */

export const calculations = mysqlTable(
  "calculations",
  {
    id: serial("id").primaryKey(),
    userId: int("user_id").notNull(),
    caseName: varchar("case_name", { length: 255 }).default("Cálculo sem título").notNull(),
    verbaType: mysqlEnum("verba_type", [
      "horas_extras",
      "adicional_noturno",
      "dsr_he",
      "insalubridade",
      "periculosidade",
      "ferias_terco",
      "decimo_terceiro",
      "fgts",
      "multa_fgts",
    ]).notNull(),
    inputs: json("inputs").notNull(), // raw params the user supplied
    result: decimal("result", { precision: 14, scale: 2 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdx: index("calculations_user_idx").on(t.userId),
  })
);

/* ------------------------------------------------------------------ */
/* Monetization                                                        */
/* ------------------------------------------------------------------ */

export const subscriptions = mysqlTable(
  "subscriptions",
  {
    id: serial("id").primaryKey(),
    userId: int("user_id").notNull().unique(),
    stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
    stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }),
    stripePriceId: varchar("stripe_price_id", { length: 255 }),
    plan: mysqlEnum("plan", ["free", "pro", "enterprise"]).default("free").notNull(),
    status: mysqlEnum("status", ["active", "trialing", "canceled", "past_due", "incomplete"])
      .default("active")
      .notNull(),
    currentPeriodEnd: timestamp("current_period_end"),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    stripeCustomerIdx: index("subscriptions_stripe_customer_idx").on(t.stripeCustomerId),
  })
);

// Idempotency ledger for Stripe webhooks — prevents double-processing on retries.
export const stripeEvents = mysqlTable("stripe_events", {
  id: varchar("id", { length: 255 }).primaryKey(), // Stripe event.id
  type: varchar("type", { length: 100 }).notNull(),
  processedAt: timestamp("processed_at").defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Usage limits (Free tier quotas)                                     */
/* ------------------------------------------------------------------ */

export const usageCounters = mysqlTable(
  "usage_counters",
  {
    id: serial("id").primaryKey(),
    userId: int("user_id").notNull(),
    periodKey: varchar("period_key", { length: 7 }).notNull(), // "YYYY-MM"
    chatMessagesUsed: int("chat_messages_used").default(0).notNull(),
    calculationsUsed: int("calculations_used").default(0).notNull(),
  },
  (t) => ({
    userPeriodIdx: uniqueIndex("usage_counters_user_period_idx").on(t.userId, t.periodKey),
  })
);

/* ------------------------------------------------------------------ */
/* Public contact form                                                 */
/* ------------------------------------------------------------------ */

export const contacts = mysqlTable("contacts", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  message: text("message").notNull(),
  status: mysqlEnum("status", ["new", "read", "responded"]).default("new").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Relations (for query API ergonomics)                                */
/* ------------------------------------------------------------------ */

export const usersRelations = relations(users, ({ many, one }) => ({
  conversations: many(conversations),
  calculations: many(calculations),
  subscription: one(subscriptions, {
    fields: [users.id],
    references: [subscriptions.userId],
  }),
}));

export const conversationsRelations = relations(conversations, ({ many, one }) => ({
  messages: many(messages),
  user: one(users, { fields: [conversations.userId], references: [users.id] }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
}));
