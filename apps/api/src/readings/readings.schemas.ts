import { z } from "zod";
import { optionalText } from "../households/households.schemas.js";

// Metros cubicos enteros, como los marca el contador
export const valueSchema = z.number().int().min(0).max(9_999_999);
const reason = z.string().trim().min(3).max(200);

export const createReadingSchema = z
  .strictObject({
    id: z.uuid(),
    // El contador y el mes que la persona vio; si ya son otros, no se guarda nada
    meterId: z.uuid(),
    period: z.iso.date(),
    value: valueSchema.nullable(),
    isDamaged: z.boolean().default(false),
    reason: reason.nullable().default(null),
    note: optionalText(200).default(null),
  })
  // El motivo explica por que no se pudo leer
  .refine(({ value, isDamaged, reason }) => (value === null ? reason !== null && !isDamaged : reason === null));

export const correctReadingSchema = z.strictObject({
  id: z.uuid(),
  value: valueSchema,
  isDamaged: z.boolean().default(false),
  reason,
  note: optionalText(200).default(null),
});

export const chooseReadingSchema = z.strictObject({ reason });

export type CreateReading = z.output<typeof createReadingSchema>;
export type CorrectReading = z.output<typeof correctReadingSchema>;
