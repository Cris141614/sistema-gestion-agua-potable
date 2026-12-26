import { z } from "zod";

export interface Meter {
  id: string;
  serial: string | null;
  model: string | null;
  installedOn: string | null;
  notes: string | null;
  isActive: boolean;
}

export const meterName = ({ serial }: Pick<Meter, "serial">) => serial ?? "Sin serie";

const dateFormat = new Intl.DateTimeFormat("es-GT", { dateStyle: "long", timeZone: "UTC" });

// Las fechas sin hora llegan como 2026-03-05
export const formatDate = (date: string) => dateFormat.format(new Date(date));

export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Guatemala" });

export const meterLimits = { serial: 40, model: 60, notes: 500 };

// Las mismas reglas de apps/api/src/meters/meters.schemas.ts, con mensajes para el encargado
export const meterSchema = (previous?: Meter) =>
  z.object({
    serial: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^([A-Z0-9][A-Z0-9 ./-]*)?$/, "La serie solo lleva letras sin tilde, números, espacios, puntos, guiones y barras.")
      .max(meterLimits.serial, "La serie es muy larga. Usa 40 caracteres como máximo."),
    model: z.string().trim().max(meterLimits.model, "La marca o modelo es muy largo. Usa 60 letras como máximo."),
    installedOn: z
      .string()
      .refine((date) => date || !previous, { error: "Escribe la fecha del cambio.", abort: true })
      .refine((date) => !date || date >= "1900-01-01", { error: "Revisa el año de la fecha.", abort: true })
      .refine((date) => date <= today(), { error: "La fecha no puede ser después de hoy.", abort: true })
      .refine((date) => !date || !previous?.installedOn || date >= previous.installedOn, {
        error: `El contador anterior se instaló el ${previous?.installedOn && formatDate(previous.installedOn)}. Escribe esa fecha o una después.`,
      }),
    notes: z.string().trim().max(meterLimits.notes, "Las notas son muy largas. Usa 500 letras como máximo."),
  });

export type MeterValues = z.infer<ReturnType<typeof meterSchema>>;
