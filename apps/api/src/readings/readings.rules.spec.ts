import { expect, test } from "vitest";
import { measure, openPeriod, problemWith, type Reading } from "./readings.rules.js";

const reading = (meterId: string, kind: Reading["kind"], value: number | null, month = 0, isDamaged = false): Reading => ({
  id: `${meterId}-${kind}-${month}`,
  meterId,
  kind,
  period: month ? `2026-${String(month).padStart(2, "0")}-01` : null,
  value,
  isDamaged,
  createdAt: new Date(0),
});
const month = (number: number, value: number | null, isDamaged = false) => reading("a", "monthly", value, number, isDamaged);
const consumptions = (readings: Reading[]) => measure(readings).entries.map(({ consumption }) => consumption);

test.each([
  ["2026-12-30T18:00:00Z", "2026-12-01"],
  ["2026-12-31T18:00:00Z", "2026-12-01"],
  // En Guatemala todavia es 31 de diciembre
  ["2027-01-01T05:59:59Z", "2026-12-01"],
  ["2027-01-01T18:00:00Z", "2026-12-01"],
  ["2027-01-04T05:59:59Z", "2026-12-01"],
  ["2027-01-04T06:00:00Z", "2027-01-01"],
  ["2027-02-27T18:00:00Z", "2027-02-01"],
  ["2028-02-29T18:00:00Z", "2028-02-01"],
  ["2027-03-01T18:00:00Z", "2027-02-01"],
])("el %s se lee el mes %s", (now, period) => {
  expect(openPeriod(new Date(now))).toBe(period);
});

test("la primera lectura no genera consumo y un mes sin leer se suma al siguiente", () => {
  const { entries } = measure([month(1, null), month(2, 100), month(3, null), month(4, 118), month(5, 118)]);
  expect(entries.map(({ consumption }) => consumption)).toEqual([null, null, null, 18, 0]);
  expect(entries.map(({ isInitial }) => isInitial)).toEqual([false, true, false, false, false]);
});

test("al cambiar el contador se suman los metros del anterior y los del nuevo", () => {
  const change = [reading("a", "removal", 112), reading("b", "install", 5)];
  const { entries, next } = measure([month(1, 100), ...change]);
  expect(entries.at(-1)!.consumption).toBeNull();
  expect(next("b")).toMatchObject({ previous: { value: 5 }, carried: { consumption: 12 } });
  expect(next("b").consumptionOf({ value: 8, isDamaged: false })).toBe(15);
  const after = [reading("b", "monthly", 8, 2), reading("b", "monthly", 10, 3)];
  expect(consumptions([month(1, 100), ...change, ...after])).toEqual([null, null, null, 15, 2]);
});

test("sin lectura final o con el contador danado no se inventa el consumo", () => {
  const change = [reading("a", "removal", null), reading("b", "install", 0), reading("b", "monthly", 8, 2)];
  expect(consumptions([month(1, 100), ...change]).at(-1)).toBeNull();
  expect(consumptions([month(1, 100), month(2, 90, true), month(3, 95)])).toEqual([null, null, 5]);
});

test("una lectura no puede ser menor que la anterior ni mayor que la siguiente", () => {
  const others = [month(3, 120), month(1, 100)];
  expect(problemWith(month(2, 110), others)).toBeUndefined();
  expect(problemWith(month(2, 100), others)).toBeUndefined();
  expect(problemWith(month(2, 99), others)).toEqual({ reason: "lower", value: 100 });
  expect(problemWith(month(2, 99, true), others)).toBeUndefined();
  expect(problemWith(month(2, 110, true), others)).toEqual({ reason: "not-lower" });
  expect(problemWith(month(2, 121), others)).toEqual({ reason: "higher", value: 120 });
  expect(problemWith(month(2, 121), [month(3, 5, true)])).toBeUndefined();
  expect(problemWith(month(2, null), others)).toBeUndefined();
});
