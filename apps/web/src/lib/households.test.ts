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

test.each([
  ["", true],
  ["12", true],
  ["012", true],
  ["1", false],
  ["lopez", true],
  ["CASA AZUL", true],
  ["rivera", false],
])("la busqueda '%s' da %s", (search, expected) => {
  const household = { number: 12, holderName: "Ana López", reference: "Casa azul", sector: null, phone: null, notes: null, isActive: true };
  expect(matches(household, search)).toBe(expected);
});
