import "dotenv/config";
import express from "express";
import cors from "cors";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "./trpc/routers/_app.js";
import { createContext } from "./trpc/trpc.js";
import { constructWebhookEvent, applyWebhookEvent } from "./services/stripe.js";

const app = express();

app.use(
  cors({
    origin: process.env.APP_URL ?? "http://localhost:5173",
    credentials: true,
  })
);

/**
 * Stripe webhook: MUST be mounted before express.json() and receive the raw
 * request body, or signature verification will fail.
 */
app.post(
  "/webhooks/stripe",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const signature = req.headers["stripe-signature"];
    if (typeof signature !== "string") {
      return res.status(400).send("Missing Stripe-Signature header.");
    }
    try {
      const event = constructWebhookEvent(req.body, signature);
      await applyWebhookEvent(event);
      res.json({ received: true });
    } catch (err) {
      console.error("[stripe-webhook] verification/processing failed:", err);
      res.status(400).send(`Webhook Error: ${(err as Error).message}`);
    }
  }
);

app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => res.json({ status: "ok", service: "agente-perito-api" }));

app.use(
  "/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext,
    onError({ error, path }) {
      console.error(`[trpc] ${path ?? "<no-path>"}:`, error);
    },
  })
);

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => {
  console.log(`Agente Perito API listening on :${port}`);
});
