import { z } from "zod";
import { router, protectedProcedure, withMonthlyLimit } from "../trpc.js";
import { db } from "../../db/client.js";
import { calculations } from "../../db/schema.js";
import { desc, eq } from "drizzle-orm";
import { VERBA_CALCULATORS, type VerbaType } from "../../services/calculator.js";
import { PLANS } from "../../config/products.js";

const verbaTypeSchema = z.enum([
  "horas_extras",
  "adicional_noturno",
  "dsr_he",
  "insalubridade",
  "periculosidade",
  "ferias_terco",
  "decimo_terceiro",
  "fgts",
  "multa_fgts",
]);

export const calculatorRouter = router({
  compute: withMonthlyLimit("calculationsUsed", PLANS.free.limits.calculationsPerMonth)
    .input(
      z.object({
        verbaType: verbaTypeSchema,
        caseName: z.string().max(255).optional(),
        // Validated loosely here; each formula function further validates its own shape.
        inputs: z.record(z.string(), z.union([z.number(), z.string()])),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const fn = VERBA_CALCULATORS[input.verbaType as VerbaType];
      // Coerce numeric-looking strings (form inputs) to numbers before computing.
      const numericInputs = Object.fromEntries(
        Object.entries(input.inputs).map(([k, v]) => [k, typeof v === "string" ? Number(v) : v])
      );

      const result = fn(numericInputs as never);

      await db.insert(calculations).values({
        userId: ctx.user.id,
        caseName: input.caseName ?? "Cálculo sem título",
        verbaType: input.verbaType,
        inputs: numericInputs,
        result: result.toFixed(2),
      });

      return { result };
    }),

  history: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(200).default(50) }))
    .query(async ({ ctx, input }) => {
      return db.query.calculations.findMany({
        where: eq(calculations.userId, ctx.user.id),
        orderBy: [desc(calculations.createdAt)],
        limit: input.limit,
      });
    }),
});
