import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { Database } from "../src/db/database.js";
import { auditLog, households, meterReadings, meters } from "../src/db/schema.js";
import { createEncargado, createUser, startApp, type TestUser } from "./helpers.js";

let app: INestApplication;
let database: Database;
let encargado: TestUser;

async function api(method: string, path: string, body?: unknown, token = encargado.token) {
  const response = await fetch(`${await app.getUrl()}/households${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

async function historyOf(number: number) {
  const response = await fetch(`${await app.getUrl()}/history?household=${number}`, {
    headers: { Authorization: `Bearer ${encargado.token}` },
  });
  return (await response.json()).entries;
}

async function createHousehold(): Promise<number> {
  const { status, body } = await api("POST", "", { id: randomUUID(), holderName: "Familia Rivera" });
  expect(status).toBe(201);
  return body.number;
}

const install = (number: number, body: object = {}) =>
  api("POST", `/${number}/meters`, { id: randomUUID(), replacesId: null, ...body });

// Un cambio siempre lleva la lectura final del anterior y la inicial del nuevo
const replace = (number: number, body: object) => install(number, { finalReading: 20, initialReading: 0, ...body });

const newSerial = () => `AC-${randomUUID().slice(0, 8)}`.toUpperCase();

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
  const ids = created.map(({ id }) => id);
  await database.orm.delete(meterReadings).where(eq(meterReadings.actorId, encargado.id));
  await database.orm.delete(meters).where(inArray(meters.id, ids));
  await database.orm.delete(households).where(inArray(households.id, ids));
  await app.close();
});

test("registra un contador con o sin serie y lo muestra en la lista y en la ficha", async () => {
  const serial = newSerial();
  const [withSerial, without, empty] = [await createHousehold(), await createHousehold(), await createHousehold()];
  const { status, body } = await install(withSerial, { serial: ` ${serial.toLowerCase()} `, model: "Modelo A" });
  expect(status).toBe(201);
  expect(body).toMatchObject({ serial, model: "Modelo A", installedOn: null, notes: null, isActive: true });
  expect((await install(without, { serial: "" })).body).toMatchObject({ serial: null });

  const list = (await api("GET", "")).body;
  const meterOf = (number: number) => list.find((household: { number: number }) => household.number === number).meter;
  expect(meterOf(withSerial)).toEqual({ id: body.id, serial });
  expect(meterOf(without)).toMatchObject({ serial: null });
  expect(meterOf(empty)).toBeNull();

  const detail = (await api("GET", `/${withSerial}`)).body;
  expect(detail.meters).toEqual([body]);
  expect((await historyOf(withSerial))[0]).toMatchObject({ action: "create", entity: "meter", serial });
});

test("al cambiar el contador, el anterior queda en el historial", async () => {
  const number = await createHousehold();
  const first = (await install(number, { serial: newSerial(), installedOn: "2025-01-10" })).body;
  for (const installedOn of [undefined, "2025-01-09"]) {
    expect((await replace(number, { replacesId: first.id, installedOn })).status).toBe(400);
  }
  const second = await replace(number, { replacesId: first.id, installedOn: "2026-03-05" });
  expect(second.status).toBe(201);

  const { meters: installed } = (await api("GET", `/${number}`)).body;
  const history = await historyOf(number);
  expect(installed).toEqual([second.body, { ...first, isActive: false, updatedAt: expect.any(String) }]);
  expect(history.slice(0, 4)).toMatchObject([
    { action: "create", entity: "reading", reading: { kind: "install" }, changes: { value: { to: 0 } } },
    { action: "create", entity: "meter" },
    { action: "update", serial: first.serial, changes: { isActive: { from: true, to: false } } },
    { action: "create", entity: "reading", reading: { kind: "removal" }, changes: { value: { to: 20 } } },
  ]);

  // La serie de un contador retirado se puede volver a usar
  expect((await install(await createHousehold(), { serial: first.serial })).status).toBe(201);
});

test("una serie en uso se rechaza y dice en que vivienda esta, aunque se guarde a la vez", async () => {
  const serial = newSerial();
  const numbers = [await createHousehold(), await createHousehold()];
  const results = await Promise.all(numbers.map((number) => install(number, { serial })));
  expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
  const owner = numbers[results.findIndex(({ status }) => status === 201)]!;
  expect(results.find(({ status }) => status === 409)!.body).toEqual({ reason: "serial", number: owner });

  const other = await createHousehold();
  const { id } = (await install(other)).body;
  const update = await api("PATCH", `/${other}/meters/${id}`, { serial });
  expect(update).toEqual({ status: 409, body: { reason: "serial", number: owner } });
});

test("dos cambios a la vez dejan un solo contador en uso", async () => {
  const number = await createHousehold();
  const results = await Promise.all([install(number), install(number)]);
  expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
  expect(results.find(({ status }) => status === 409)!.body).toEqual({ reason: "changed" });
});

test("repetir el mismo guardado deja un solo contador", async () => {
  const number = await createHousehold();
  const { id: replacesId } = (await install(number)).body;
  const body = { id: randomUUID(), replacesId, finalReading: 20, initialReading: 0, serial: newSerial(), installedOn: "2026-03-05" };
  const [first, ...others] = await Promise.all([install(number, body), install(number, body), install(number, body)]);
  expect(first!.status).toBe(201);
  expect(others).toEqual([first, first]);
  expect((await api("GET", `/${number}`)).body.meters).toHaveLength(2);

  const saved = { status: 409, body: { reason: "saved" } };
  expect(await install(number, { ...body, model: "Modelo B" })).toEqual(saved);
  expect(await install(number, { ...body, finalReading: 21 })).toEqual(saved);
  expect(await install(number, { ...body, replacesId: null, finalReading: 21 })).toEqual(saved);
  expect(await install(await createHousehold(), body)).toEqual(saved);
});

test("corregir el contador lo anota, y los anteriores no se editan", async () => {
  const number = await createHousehold();
  const first = (await install(number, { installedOn: "2025-01-10" })).body;
  const serial = newSerial();
  const update = await api("PATCH", `/${number}/meters/${first.id}`, { serial, installedOn: "2025-02-10" });
  expect(update.body).toMatchObject({ serial, installedOn: "2025-02-10" });
  expect((await historyOf(number))[0].changes).toEqual({
    serial: { from: null, to: serial },
    installedOn: { from: "2025-01-10", to: "2025-02-10" },
  });

  const second = (await replace(number, { replacesId: first.id, installedOn: "2026-03-05" })).body;
  expect((await api("PATCH", `/${number}/meters/${first.id}`, { model: "Modelo A" })).status).toBe(404);
  for (const installedOn of ["", "2025-02-09"]) {
    expect((await api("PATCH", `/${number}/meters/${second.id}`, { installedOn })).status).toBe(400);
  }
});

test.each([
  ["serie con simbolos", { serial: "AC_069" }],
  ["serie muy larga", { serial: "A".repeat(41) }],
  ["fecha que no existe", { installedOn: "2026-02-30" }],
  ["fecha futura", { installedOn: "2999-01-01" }],
  ["id que no es un UUID", { id: "1" }],
  ["sin decir que contador reemplaza", { replacesId: undefined }],
  ["campo desconocido", { isActive: false }],
])("rechaza %s", async (_, body) => {
  expect((await install(await createHousehold(), body)).status).toBe(400);
});

test("sin sesion, sin rol o sin vivienda no se registra nada", async () => {
  const body = { id: randomUUID(), replacesId: null };
  expect((await api("POST", "/1/meters", body, "")).status).toBe(401);
  expect((await api("POST", "/1/meters", body, (await createUser()).token)).status).toBe(403);
  expect((await api("PATCH", `/1/meters/${body.id}`, {}, "")).status).toBe(401);
  expect((await api("POST", "/2147483647/meters", body)).status).toBe(404);
});
