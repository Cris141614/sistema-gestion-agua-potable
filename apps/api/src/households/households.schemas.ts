import { z } from "zod";

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable();

const householdFields = z.strictObject({
  holderName: z
    .string()
    .trim()
    .normalize()
    .min(3)
    .max(100)
    .regex(/^\p{L}[\p{L}\p{M}\s.'-]*$/u)
    .transform((value) => value.replace(/\s+/g, " ")),
  reference: optionalText(200),
  sector: optionalText(60),
  phone: z
    .string()
    .regex(/^(\d{8})?$/)
    .transform((value) => value || null)
    .nullable(),
  // Lo que cabe en la pegatina de la ficha
  notes: optionalText(250),
});

// El id lo crea el formulario; repetirlo no vuelve a guardar la vivienda
export const createHouseholdSchema = householdFields
  .partial({ reference: true, sector: true, phone: true, notes: true })
  .extend({ id: z.uuid() });
export const updateHouseholdSchema = householdFields.extend({ isActive: z.boolean() }).partial();
export const numberSchema = z.coerce.number().int().positive().max(2147483647);

export type CreateHousehold = z.output<typeof createHouseholdSchema>;
export type UpdateHousehold = z.output<typeof updateHouseholdSchema>;
