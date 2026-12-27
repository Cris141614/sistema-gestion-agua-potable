import type { meterReadings } from "../db/schema.js";

type Row = typeof meterReadings.$inferSelect;
export type Reading = Pick<Row, "id" | "meterId" | "kind" | "period" | "value" | "isDamaged" | "createdAt">;

const guatemala = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Guatemala" });

// Los dias 1, 2 y 3 todavia son del agua del mes anterior, que cierra el dia 3
export function openPeriod(now = new Date()) {
  const [year, month, day] = guatemala.format(now).split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - (day <= 3 ? 2 : 1))).toISOString().slice(0, 10);
}

const order = { install: 0, monthly: 1, removal: 2 };

// Orden de las lecturas de un mismo contador
export const compare = (a: Reading, b: Reading) =>
  order[a.kind] - order[b.kind] || (a.period ?? "").localeCompare(b.period ?? "");

// Metros entre la lectura anterior del mismo contador y esta; null si no se pueden calcular
function meters(reading: Pick<Reading, "value" | "isDamaged">, previous?: Reading) {
  if (reading.value === null || reading.isDamaged) return null;
  return previous ? reading.value - previous.value! : 0;
}

const add = (a: number | null, b: number | null) => (a === null || b === null ? null : a + b);

// Recorre las lecturas validas de una vivienda, de la mas antigua a la mas nueva.
// carried son los metros del contador anterior que se suman a la siguiente lectura del mes
export function measure<T extends Reading>(readings: T[]) {
  let previous: T | undefined;
  let removal: T | undefined;
  let carried: number | null = 0;

  const entries = readings.map((reading) => {
    if (previous?.meterId !== reading.meterId) previous = undefined;
    const before = previous;
    const own = meters(reading, before);
    const entry = {
      ...reading,
      previous: before ? { id: before.id, value: before.value!, createdAt: before.createdAt } : null,
      carried: removal ? { id: removal.id, consumption: carried } : null,
      isInitial: reading.kind === "monthly" && reading.value !== null && !before,
      consumption: null as number | null,
    };
    if (reading.kind === "removal") {
      carried = add(carried, own);
      removal = reading;
    } else if (reading.kind === "monthly" && reading.value !== null) {
      if (!entry.isInitial) entry.consumption = add(carried, own);
      carried = 0;
      removal = undefined;
    }
    if (reading.value !== null) previous = reading;
    return entry;
  });

  // Lo que hace falta para la siguiente lectura del contador en uso
  const next = (meterId?: string) => {
    const last = previous?.meterId === meterId ? previous : undefined;
    return {
      previous: last ? { id: last.id, value: last.value!, createdAt: last.createdAt } : null,
      carried: removal ? { id: removal.id, consumption: carried } : null,
      consumptionOf: (reading: Pick<Reading, "value" | "isDamaged">) =>
        last ? add(carried, meters(reading, last)) : null,
    };
  };
  return { entries, next };
}

// Revisa una lectura contra la anterior y la siguiente del mismo contador
export function problemWith(reading: Reading, others: Reading[]) {
  if (reading.value === null) return;
  const sorted = others.filter(({ value }) => value !== null).sort(compare);
  const previous = sorted.findLast((other) => compare(other, reading) < 0);
  const next = sorted.find((other) => compare(other, reading) > 0);
  const isLower = Boolean(previous && reading.value < previous.value!);
  if (isLower && !reading.isDamaged) return { reason: "lower", value: previous!.value };
  if (!isLower && reading.isDamaged) return { reason: "not-lower" };
  if (next && !next.isDamaged && next.value! < reading.value) return { reason: "higher", value: next.value };
}
