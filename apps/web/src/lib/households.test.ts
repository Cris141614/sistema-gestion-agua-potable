import { expect, test } from "vitest";
import { householdSchema, matches } from "./households";

const valid = { holderName: "María-José Ñu", reference: "", sector: "", phone: "", notes: "" };
const messages = (values: object) =>
  householdSchema.safeParse({ ...valid, ...values }).error?.issues.map(({ message }) => message) ?? [];

test.each([
  [{}, []],
  [{ phone: "00000000" }, []],
  [{ holderName: " " }, ["Escribe el nombre del titular."]],
  [{ holderName: "Rivera 2" }, ["El nombre no lleva números. Escribe solo letras."]],
  [{ holderName: "Rivera@" }, ["El nombre solo lleva letras, espacios, puntos, guiones y apóstrofos."]],
  [{ holderName: "A\u0301b" }, ["El nombre es muy corto. Escribe al menos 3 letras."]],
  [{ holderName: "Al" }, ["El nombre es muy corto. Escribe al menos 3 letras."]],
  [{ phone: "5555-000" }, ["El teléfono solo lleva números, sin espacios ni guiones."]],
  [{ phone: "5555" }, ["El teléfono debe tener 8 números."]],
])("valida %o", (values, expected) => {
  expect(messages(values)).toEqual(expected);
});

test("encuentra un numero dentro de la referencia y no confunde una serie con un numero", () => {
  const household = { number: 100, holderName: "Ana", reference: "Casa 10", sector: null, phone: null, notes: null, isActive: true, meter: null };
  expect(matches(household, "10")).toBe(true);
  expect(matches(household, "1E2")).toBe(false);
});

test.each([
  ["102", true],
  ["10", false],
  ["2045", true],
])("la busqueda '%s' en series de solo numeros da %s", (search, expected) => {
  const household = { number: 5, holderName: "Ana", reference: null, sector: null, phone: null, notes: null, isActive: true };
  const rows = ["102", "20458731"].map((serial) => ({ ...household, meter: { serial } }));
  expect(rows.some((row) => matches(row, search))).toBe(expected);
});

test.each([
  ["", true],
  ["12", true],
  ["012", true],
  ["1", false],
  ["lopez", true],
  ["CASA AZUL", true],
  ["rivera", false],
  ["ac-0012", true],
  ["0012", true],
  ["00", false],
])("la busqueda '%s' da %s", (search, expected) => {
  const household = { number: 12, holderName: "Ana López", reference: "Casa azul", sector: null, phone: null, notes: null, isActive: true, meter: { serial: "AC-0012" } };
  expect(matches(household, search)).toBe(expected);
});
