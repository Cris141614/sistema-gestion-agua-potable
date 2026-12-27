import { expect, test } from "vitest";
import { nextPending, preview, progressOf, type RoundRow } from "./readings";

const previous = { id: "a", value: 1250, createdAt: "2026-11-30T18:00:00Z" };
const row = (number: number, status: RoundRow["status"]) => ({ number, status }) as RoundRow;

test("muestra la resta y suma los metros del contador anterior", () => {
  expect(preview(1268, previous, null, false)).toEqual({ total: 18, text: "1,268 − 1,250 = 18 m³" });
  expect(preview(1268, previous, { id: "b", consumption: 5 }, false)).toMatchObject({ total: 23 });
});

test("no da un consumo que no se puede calcular", () => {
  expect(preview(1268, null, null, false).total).toBeNull();
  expect(preview(90, previous, null, true).total).toBeNull();
  expect(preview(1268, previous, { id: "b", consumption: null }, false).total).toBeNull();
});

test("la siguiente vivienda sigue el orden y vuelve al inicio", () => {
  const households = [row(1, "pending"), row(2, "read"), row(3, "pending"), row(4, "no-meter")];
  expect(nextPending(households)?.number).toBe(1);
  expect(nextPending(households, 1)?.number).toBe(3);
  expect(nextPending(households, 3)?.number).toBe(1);
  expect(nextPending([row(1, "pending")], 1)).toBeUndefined();
  expect(nextPending([row(1, "missed"), row(2, "pending")])?.number).toBe(2);
  expect(nextPending([row(1, "missed"), row(2, "read")], 2)?.number).toBe(1);
});

test("el avance no cuenta las viviendas sin contador ni redondea a 100 si falta una", () => {
  const households = [...Array.from({ length: 299 }, (_, index) => row(index, "read")), row(300, "missed"), row(301, "no-meter")];
  expect(progressOf(households)).toEqual({ total: 300, pending: 1, read: 299, percent: 99 });
  expect(progressOf([]).percent).toBe(0);
});
