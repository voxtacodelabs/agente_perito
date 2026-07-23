import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";
import { db } from "../../db/client.js";
import { contacts } from "../../db/schema.js";
import { notifyOwner } from "../../services/notifications.js";

export const contactRouter = router({
  submit: publicProcedure
    .input(
      z.object({
        name: z.string().min(2).max(255),
        email: z.string().email(),
        message: z.string().min(10).max(4000),
        // Honeypot field: real users never fill this in; bots often do.
        website: z.string().max(0).optional(),
      })
    )
    .mutation(async ({ input }) => {
      if (input.website) {
        // Silently accept-and-drop suspected bot submissions.
        return { success: true };
      }

      await db.insert(contacts).values({
        name: input.name,
        email: input.email,
        message: input.message,
      });

      await notifyOwner.newContact(input);

      return { success: true };
    }),
});
