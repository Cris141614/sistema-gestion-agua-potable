import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { ApiError, api } from "./api";

export interface RoundRow {
  number: number;
  holderName: string;
  reference: string | null;
  sector: string | null;
  meter: { id: string; serial: string | null } | null;
  status: "pending" | "missed" | "review" | "read" | "no-meter";
  previous: number | null;
  value: number | null;
  consumption: number | null;
  isInitial: boolean;
  isDamaged: boolean;
}

export interface Round {
  period: string;
  households: RoundRow[];
}

interface Previous {
  id: string;
  value: number;
  createdAt: string;
}

// Metros del contador anterior que se suman a la lectura; null si no se pudieron calcular
type Carried = { id: string; consumption: number | null } | null;

export interface Candidate {
  id: string;
  kind: "install" | "monthly" | "removal";
  period: string | null;
  value: number | null;
  isDamaged: boolean;
  reason: string | null;
  note: string | null;
  actor: string;
  createdAt: string;
  consumption: number | null;
}

export interface Reading extends Candidate {
  previous: Previous | null;
  carried: Carried;
  isInitial: boolean;
}

export interface HouseholdReadings {
  period: string;
  household: {
    number: number;
    holderName: string;
    reference: string | null;
    sector: string | null;
    isActive: boolean;
  };
  meter: { id: string; serial: string | null } | null;
  previous: Previous | null;
  carried: Carried;
  reading: Reading | null;
  candidates: Candidate[];
  readings: Reading[];
}

export const readingLimits = { value: 7, text: 200 };

export const valueField = (message: string) => z.string().regex(/^\d+$/, message);
export const rejectNotDigits = { pattern: /\D/g, message: "Solo números enteros, sin puntos ni decimales." };

const numberFormat = new Intl.NumberFormat("es-GT");
export const cubic = (value: number) => `${numberFormat.format(value)} m³`;

const shortDate = new Intl.DateTimeFormat("es-GT", { day: "numeric", month: "short", timeZone: "America/Guatemala" });
export const formatShort = (date: string) => shortDate.format(new Date(date));

const monthFormat = new Intl.DateTimeFormat("es-GT", { month: "long", timeZone: "UTC" });
export const monthOf = (period: string) => monthFormat.format(new Date(period));
export const periodName = (period: string) => `${monthOf(period)} ${period.slice(0, 4)}`;

// Vista previa mientras se escribe; el valor que cuenta lo calcula el backend
export function preview(value: number, previous: Previous | null, carried: Carried, isDamaged: boolean) {
  if (!previous) return { total: null, text: "Es la lectura inicial. No genera consumo." };
  if (isDamaged) return { total: null, text: "Contador dañado. El consumo no se calcula." };
  const own = `${numberFormat.format(value)} − ${numberFormat.format(previous.value)} = ${cubic(value - previous.value)}`;
  if (!carried) return { total: value - previous.value, text: own };
  if (carried.consumption === null) return { total: null, text: `${own}, más los del contador anterior, que no se pudo leer.` };
  return {
    total: value - previous.value + carried.consumption,
    text: `${own}, más ${cubic(carried.consumption)} del contador anterior`,
  };
}

export const conflictOf = (error: unknown) =>
  error instanceof ApiError && error.status === 409 ? (error.body as { reason: string; value: number }) : undefined;

export const useRound = () => useQuery({ queryKey: ["readings"], queryFn: () => api<Round>("/readings") });

export const isPending = ({ status }: RoundRow) => status !== "read" && status !== "no-meter";

// La siguiente vivienda sin visitar; si ya no hay, la que no se pudo leer o esta por revisar. Al final vuelve a empezar
export function nextPending(households: RoundRow[], number = 0) {
  const waiting = households.filter((row) => isPending(row) && row.number !== number);
  const unvisited = waiting.filter(({ status }) => status === "pending");
  const pending = unvisited.length ? unvisited : waiting;
  return pending.find((row) => row.number > number) ?? pending[0];
}

export function progressOf(households: RoundRow[]) {
  const total = households.filter(({ status }) => status !== "no-meter").length;
  const pending = households.filter(isPending).length;
  const read = total - pending;
  // Hacia abajo, para que 100 % solo aparezca cuando no falta ninguna
  return { total, pending, read, percent: total ? Math.floor((read / total) * 100) : 0 };
}
