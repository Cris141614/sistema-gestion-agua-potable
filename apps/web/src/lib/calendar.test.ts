import { expect, test } from "vitest";
import { googleCalendarUrl, waterDays } from "./calendar";

const days = (year: number, month: number) => waterDays(year, month).map(({ day }) => day);

test("marca los dias de lectura, pago y cierre que existen en cada mes", () => {
  expect(days(2026, 11)).toEqual([1, 2, 3, 30, 31]);
  expect(days(2026, 10)).toEqual([1, 2, 3, 30]);
  expect(days(2027, 1)).toEqual([1, 2, 3, 27, 28]);
  expect(days(2028, 1)).toEqual([1, 2, 3, 28, 29]);
});

test("los primeros dias son del agua del mes anterior, tambien al cambiar de anio", () => {
  expect(waterDays(2027, 0).map(({ title }) => title)).toEqual([
    "Lectura y cobro de diciembre",
    "Último día para pagar diciembre",
    "Cierre de diciembre e inicio de la multa",
    "Lectura y cobro de enero",
    "Lectura y cobro de enero",
  ]);
});

test("el evento de Google dura un dia y solo lleva titulo y fecha", () => {
  const url = new URL(googleCalendarUrl(2026, 11, waterDays(2026, 11)[4]!));
  expect(url.origin).toBe("https://calendar.google.com");
  expect(Object.fromEntries(url.searchParams)).toEqual({
    action: "TEMPLATE",
    text: "Lectura y cobro de diciembre",
    dates: "20261231/20270101",
  });
});
