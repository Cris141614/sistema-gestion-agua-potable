import { z } from "zod";
import { optionalText } from "../households/households.schemas.js";
import { valueSchema } from "../readings/readings.schemas.js";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Guatemala" });

const meterFields = z.strictObject({
  serial: z
    .string()
    .trim()
    .toUpperCase()
    .max(40)
    .regex(/^([A-Z0-9][A-Z0-9 ./-]*)?$/)
    .transform((value) => value.replace(/\s+/g, " ") || null)
    .nullable(),
  model: optionalText(60),
  installedOn: z
    .union([z.literal(""), z.iso.date().refine((value) => value >= "1900-01-01" && value <= today())])
    .transform((value) => value || null)
    .nullable(),
  notes: optionalText(500),
});

// replacesId es el contador que la persona vio en uso; si ya es otro, no se cambia nada
// Al cambiarlo se anota donde termina el anterior, o null si no se puede leer, y donde empieza el nuevo
export const createMeterSchema = meterFields.partial().extend({
  id: z.uuid(),
  replacesId: z.uuid().nullable(),
  finalReading: valueSchema.nullable().optional(),
  initialReading: valueSchema.optional(),
});
export const updateMeterSchema = meterFields.partial();

export type CreateMeter = z.output<typeof createMeterSchema>;
export type UpdateMeter = z.output<typeof updateMeterSchema>;
