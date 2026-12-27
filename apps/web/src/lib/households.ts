import { z } from "zod";
import type { Meter } from "./meters";

export interface Household {
  number: number;
  holderName: string;
  reference: string | null;
  sector: string | null;
  phone: string | null;
  notes: string | null;
  isActive: boolean;
}

export interface HouseholdRow extends Household {
  meter: { serial: string | null } | null;
  lastReading: { value: number; createdAt: string } | null;
}

export interface HouseholdDetail extends Household {
  // El primero es el contador en uso; los demas son los anteriores, del mas nuevo al mas viejo
  meters: Meter[];
}

export const householdLimits = { holderName: 100, phone: 8, reference: 200, sector: 60, notes: 250 };

// Las mismas reglas de apps/api/src/households/households.schemas.ts, con mensajes para el encargado
export const householdSchema = z.object({
  holderName: z
    .string()
    .trim()
    .normalize()
    .min(1, { error: "Escribe el nombre del titular.", abort: true })
    .regex(/^\P{N}*$/u, { error: "El nombre no lleva números. Escribe solo letras.", abort: true })
    .regex(/^\p{L}[\p{L}\p{M}\s.'-]*$/u, {
      error: "El nombre solo lleva letras, espacios, puntos, guiones y apóstrofos.",
      abort: true,
    })
    .min(3, "El nombre es muy corto. Escribe al menos 3 letras.")
    .max(householdLimits.holderName, "El nombre es muy largo. Usa 100 letras como máximo."),
  phone: z
    .string()
    .trim()
    .regex(/^\d*$/, { error: "El teléfono solo lleva números, sin espacios ni guiones.", abort: true })
    .regex(/^(\d{8})?$/, "El teléfono debe tener 8 números."),
  reference: z.string().trim().max(householdLimits.reference, "La referencia es muy larga. Usa 200 letras como máximo."),
  sector: z.string().trim().max(householdLimits.sector, "El sector es muy largo. Usa 60 letras como máximo."),
  notes: z.string().trim().max(householdLimits.notes, "Las notas son muy largas. Usa 250 letras como máximo."),
});

export type HouseholdValues = z.infer<typeof householdSchema>;

export const formatNumber = (number: number) => String(number).padStart(3, "0");

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Un numero corto busca la serie exacta; lo demas busca sin importar tildes ni mayusculas
export function matches({ number, holderName, reference, meter }: Pick<HouseholdRow, "number" | "holderName" | "reference" | "meter">, search: string) {
  const text = plain(search.trim());
  const serial = plain(meter?.serial ?? "");
  return (
    (/^\d+$/.test(text) && Number(text) === number) ||
    plain(`${holderName} ${reference ?? ""}`).includes(text) ||
    (/^\d{1,3}$/.test(text) ? serial === text : serial.includes(text))
  );
}
