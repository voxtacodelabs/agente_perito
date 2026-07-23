import Stripe from "stripe";
import { db } from "../db/client.js";
import { subscriptions, stripeEvents, users } from "../db/schema.js";
import { eq } from "drizzle-orm";
import { PLANS, type PlanId } from "../config/products.js";

function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured.");
  return new Stripe(key);
}

export async function createCheckoutSession(params: {
  userId: number;
  userEmail: string;
  plan: Exclude<PlanId, "free">;
}): Promise<{ url: string }> {
  const stripe = getStripe();
  const planConfig = PLANS[params.plan];

  const existing = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.userId, params.userId),
  });

  const customerId =
    existing?.stripeCustomerId ??
    (
      await stripe.customers.create({
        email: params.userEmail,
        metadata: { userId: String(params.userId) },
      })
    ).id;

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: planConfig.priceId, quantity: 1 }],
    success_url: `${process.env.APP_URL}/dashboard/planos?checkout=success`,
    cancel_url: `${process.env.APP_URL}/dashboard/planos?checkout=canceled`,
    client_reference_id: String(params.userId),
    metadata: { userId: String(params.userId), plan: params.plan },
  });

  if (!session.url) throw new Error("Stripe did not return a checkout URL.");
  return { url: session.url };
}

export async function createBillingPortalSession(customerId: string): Promise<{ url: string }> {
  const stripe = getStripe();
  const portal = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.APP_URL}/dashboard/planos`,
  });
  return { url: portal.url };
}

/**
 * Verifies the Stripe signature and returns a parsed event. Must be called
 * with the *raw* request body (see server.ts, which mounts this route before
 * the JSON body-parser).
 */
export function constructWebhookEvent(rawBody: Buffer, signature: string): Stripe.Event {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET is not configured.");
  return stripe.webhooks.constructEvent(rawBody, signature, secret);
}

/**
 * Applies a Stripe event to our database. Idempotent: each event.id is
 * recorded in `stripe_events`; retried deliveries are no-ops.
 */
export async function applyWebhookEvent(event: Stripe.Event): Promise<void> {
  const already = await db.query.stripeEvents.findFirst({
    where: eq(stripeEvents.id, event.id),
  });
  if (already) return;

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = Number(session.client_reference_id);
      const plan = (session.metadata?.plan as PlanId) ?? "pro";
      if (userId && session.subscription && session.customer) {
        await upsertSubscription({
          userId,
          stripeCustomerId: String(session.customer),
          stripeSubscriptionId: String(session.subscription),
          plan,
          status: "active",
        });
      }
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const existing = await db.query.subscriptions.findFirst({
        where: eq(subscriptions.stripeSubscriptionId, sub.id),
      });
      if (existing) {
        const status = mapStripeStatus(sub.status);
        const periodEndUnix = sub.items.data[0]?.current_period_end;
        await db
          .update(subscriptions)
          .set({
            status,
            cancelAtPeriodEnd: sub.cancel_at_period_end,
            currentPeriodEnd: periodEndUnix ? new Date(periodEndUnix * 1000) : undefined,
            plan: status === "canceled" ? "free" : existing.plan,
          })
          .where(eq(subscriptions.id, existing.id));
        await db
          .update(users)
          .set({
            plan: status === "canceled" ? "free" : existing.plan,
            planStatus: toUserPlanStatus(status),
          })
          .where(eq(users.id, existing.userId));
      }
      break;
    }
    default:
      // Unhandled event types are safely ignored.
      break;
  }

  await db.insert(stripeEvents).values({ id: event.id, type: event.type });
}

async function upsertSubscription(params: {
  userId: number;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  plan: PlanId;
  status: "active" | "trialing" | "canceled" | "past_due" | "incomplete";
}) {
  const existing = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.userId, params.userId),
  });

  if (existing) {
    await db
      .update(subscriptions)
      .set({
        stripeCustomerId: params.stripeCustomerId,
        stripeSubscriptionId: params.stripeSubscriptionId,
        plan: params.plan,
        status: params.status,
      })
      .where(eq(subscriptions.id, existing.id));
  } else {
    await db.insert(subscriptions).values({
      userId: params.userId,
      stripeCustomerId: params.stripeCustomerId,
      stripeSubscriptionId: params.stripeSubscriptionId,
      plan: params.plan,
      status: params.status,
    });
  }

  await db
    .update(users)
    .set({ plan: params.plan, planStatus: toUserPlanStatus(params.status) })
    .where(eq(users.id, params.userId));
}

/**
 * `subscriptions.status` supports Stripe's full vocabulary (including
 * "trialing"/"incomplete"), but `users.planStatus` only tracks the coarser
 * states the rest of the app gates on. Map the former onto the latter.
 */
function toUserPlanStatus(
  status: "active" | "trialing" | "canceled" | "past_due" | "incomplete"
): "active" | "canceled" | "past_due" | "none" {
  switch (status) {
    case "active":
    case "trialing":
      return "active";
    case "past_due":
      return "past_due";
    case "canceled":
      return "canceled";
    default:
      return "none";
  }
}

function mapStripeStatus(
  status: Stripe.Subscription.Status
): "active" | "trialing" | "canceled" | "past_due" | "incomplete" {
  switch (status) {
    case "active":
      return "active";
    case "trialing":
      return "trialing";
    case "past_due":
    case "unpaid":
      return "past_due";
    case "canceled":
    case "incomplete_expired":
      return "canceled";
    default:
      return "incomplete";
  }
}
