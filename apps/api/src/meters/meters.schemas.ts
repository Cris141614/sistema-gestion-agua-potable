import { z } from "zod";
import { optionalText } from "../households/households.schemas.js";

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
export const createMeterSchema = meterFields.partial().extend({ id: z.uuid(), replacesId: z.uuid().nullable() });
export const updateMeterSchema = meterFields.partial();

export type CreateMeter = z.output<typeof createMeterSchema>;
export type UpdateMeter = z.output<typeof updateMeterSchema>;
