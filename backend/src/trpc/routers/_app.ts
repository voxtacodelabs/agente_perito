import { router } from "../trpc.js";
import { authRouter } from "./auth.js";
import { chatRouter } from "./chat.js";
import { calculatorRouter } from "./calculator.js";
import { billingRouter } from "./billing.js";
import { contactRouter } from "./contact.js";

export const appRouter = router({
  auth: authRouter,
  chat: chatRouter,
  calculator: calculatorRouter,
  billing: billingRouter,
  contact: contactRouter,
});

export type AppRouter = typeof appRouter;
