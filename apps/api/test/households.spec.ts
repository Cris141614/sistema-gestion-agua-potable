import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { Database } from "../src/db/database.js";
import { auditLog, households } from "../src/db/schema.js";
import { createEncargado, createUser, startApp, type TestUser } from "./helpers.js";

let app: INestApplication;
let database: Database;
let encargado: TestUser;
const holderName = "Familia Rivera";

async function api(method: string, path: string, body?: unknown, token: string | undefined = encargado.token) {
  return fetch(`${await app.getUrl()}/households${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function historyOf(number: number) {
  const response = await fetch(`${await app.getUrl()}/history?household=${number}`, {
    headers: { Authorization: `Bearer ${encargado.token}` },
  });
  return (await response.json()).entries;
}

async function create(body: object = { holderName }) {
  const response = await api("POST", "", { id: randomUUID(), ...body });
  expect(response.status).toBe(201);
  return response.json();
}

beforeAll(async () => {
  app = await startApp();
  database = app.get(Database);
  encargado = await createEncargado(database);
});

afterAll(async () => {
  const created = await database.orm
    .delete(auditLog)
    .where(eq(auditLog.actorId, encargado.id))
    .returning({ id: auditLog.entityId });
  if (created.length) {
    await database.orm.delete(households).where(inArray(households.id, created.map(({ id }) => id)));
  }
  await app.close();
});

test("cada vivienda nueva recibe el siguiente numero, aunque se creen a la vez", async () => {
  const { number } = await create();
  const created = await Promise.all([create(), create(), create()]);
  expect(created.map((household) => household.number).sort((a, b) => a - b)).toEqual([
    number + 1,
    number + 2,
    number + 3,
  ]);
});

test("repetir el mismo guardado deja una sola vivienda", async () => {
  const body = { id: randomUUID(), holderName, reference: "Casa azul", phone: "" };
  const [first, ...others] = await Promise.all([create(body), create(body), create(body)]);
  expect(others).toEqual([first, first]);
  const history = await historyOf(first.number);
  expect(history).toHaveLength(1);

  const different = await api("POST", "", { ...body, holderName: "Familia Solis" });
  expect(different.status).toBe(409);
  expect(await different.json()).toEqual({ number: first.number });
  expect(await (await api("GET", `/${first.number}`)).json()).toMatchObject(first);
});

test("guarda los datos limpios y los opcionales vacios como nulos", async () => {
  const created = await create({ holderName: "  Ana   Lopez ", reference: " Casa azul ", sector: " Sector Norte ", phone: "", notes: " " });
  expect(created).toMatchObject({
    holderName: "Ana Lopez",
    reference: "Casa azul",
    sector: "Sector Norte",
    phone: null,
    notes: null,
    isActive: true,
  });
  const list = await (await api("GET", "")).json();
  expect(list).toContainEqual({ ...created, meter: null, lastReading: null });
});

test("al cambiar el responsable conserva el numero y lo anota en el historial", async () => {
  const { number, id } = await create();
  const response = await api("PATCH", `/${number}`, { holderName: "Familia Solis", phone: "00000000" });
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ id, number, holderName: "Familia Solis" });

  const history = await historyOf(number);
  expect(history).toMatchObject([
    {
      action: "update",
      actor: "Encargado de prueba",
      changes: {
        holderName: { from: holderName, to: "Familia Solis" },
        phone: { from: null, to: "00000000" },
      },
    },
    { action: "create", actor: "Encargado de prueba", changes: {} },
  ]);
});

test("guardar sin cambios no agrega nada al historial", async () => {
  const { number } = await create();
  expect((await api("PATCH", `/${number}`, { holderName })).status).toBe(200);
  const history = await historyOf(number);
  expect(history).toHaveLength(1);
});

test("se desactiva y se vuelve a activar sin perder datos", async () => {
  const { number } = await create();
  for (const isActive of [false, true]) {
    const response = await api("PATCH", `/${number}`, { isActive });
    expect(await response.json()).toMatchObject({ number, holderName, isActive });
  }
  expect((await api("DELETE", `/${number}`)).status).toBe(404);
});

test.each([
  ["sin responsable", {}],
  ["responsable con numeros", { holderName: "Rivera 2" }],
  ["responsable muy corto", { holderName: "R" }],
  ["responsable vacio", { holderName: "   " }],
  ["telefono con letras", { holderName, phone: "5555abcd" }],
  ["telefono incompleto", { holderName, phone: "5555" }],
  ["referencia muy larga", { holderName, reference: "a".repeat(201) }],
  ["nota que no cabe en la pegatina", { holderName, notes: "a".repeat(251) }],
  ["numero elegido a mano", { holderName, number: 7 }],
  ["id que no es un UUID", { holderName, id: "1" }],
  ["sin id", { holderName, id: undefined }],
])("rechaza %s", async (_, body) => {
  expect((await api("POST", "", { id: randomUUID(), ...body })).status).toBe(400);
});

test("nadie puede cambiar el numero", async () => {
  const { number } = await create();
  expect((await api("PATCH", `/${number}`, { number: number + 100 })).status).toBe(400);
});

test("una vivienda que no existe responde 404 y un numero no valido 400", async () => {
  expect((await api("GET", "/2147483647")).status).toBe(404);
  expect((await api("PATCH", "/2147483647", { holderName })).status).toBe(404);
  for (const number of ["abc", "0", "1.5", "2147483648"]) {
    expect((await api("GET", `/${number}`)).status).toBe(400);
  }
});

test("sin sesion o sin rol no se ve ni se cambia nada", async () => {
  const withoutRole = await createUser();
  for (const [token, status] of [["", 401], [withoutRole.token, 403]] as const) {
    expect((await api("GET", "", undefined, token)).status).toBe(status);
    expect((await api("GET", "/1", undefined, token)).status).toBe(status);
    expect((await api("POST", "", { holderName }, token)).status).toBe(status);
    expect((await api("PATCH", "/1", { holderName }, token)).status).toBe(status);
  }
});
