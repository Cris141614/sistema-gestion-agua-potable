import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { Database } from "../src/db/database.js";
import { auditLog, households, meterReadings, meters } from "../src/db/schema.js";
import { openPeriod } from "../src/readings/readings.rules.js";
import { createEncargado, createUser, startApp, type TestUser } from "./helpers.js";

let app: INestApplication;
let database: Database;
let encargado: TestUser;
const period = openPeriod();
const monthsAgo = (months: number) => {
  const date = new Date(period);
  date.setUTCMonth(date.getUTCMonth() - months);
  return date.toISOString().slice(0, 10);
};
const ids: string[] = [];

async function api(method: string, path: string, body?: unknown, token = encargado.token) {
  const response = await fetch(`${await app.getUrl()}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

// Una vivienda con contador y, si se pide, una lectura de cada mes anterior, de la mas antigua a la mas nueva
async function createHouse(...values: (number | null)[]) {
  const [id, meterId] = [randomUUID(), randomUUID()];
  ids.push(id);
  const number = 1_000_000 + Math.floor(Math.random() * 1_000_000_000);
  await database.orm.insert(households).values({ id, number, holderName: "Ana Lopez" });
  await database.orm.insert(meters).values({ id: meterId, householdId: id });
  if (values.length) {
    await database.orm.insert(meterReadings).values(
      values.map((value, index) => ({
        id: randomUUID(),
        meterId,
        kind: "monthly" as const,
        period: monthsAgo(values.length - index),
        value,
        reason: value === null ? "No habia nadie" : null,
        actorId: encargado.id,
      })),
    );
  }
  const path = `/households/${number}/readings`;
  return {
    id,
    number,
    meterId,
    path,
    read: (value: number | null, body: object = {}) =>
      api("POST", path, { id: randomUUID(), meterId, period, value, ...body }),
    row: async () =>
      (await api("GET", "/readings")).body.households.find((home: { number: number }) => home.number === number),
  };
}

const conflict = (body: object) => ({ status: 409, body });

beforeAll(async () => {
  app = await startApp();
  database = app.get(Database);
  encargado = await createEncargado(database);
});

afterAll(async () => {
  await database.orm.delete(auditLog).where(eq(auditLog.actorId, encargado.id));
  await database.orm.delete(meterReadings).where(eq(meterReadings.actorId, encargado.id));
  await database.orm.delete(meters).where(inArray(meters.householdId, ids));
  await database.orm.delete(households).where(inArray(households.id, ids));
  await app.close();
});

test("la primera lectura es la inicial y las demas calculan el consumo", async () => {
  const initial = await createHouse();
  expect(await initial.row()).toMatchObject({ status: "pending", previous: null });
  const { status, body } = await initial.read(1250, { note: "Contador en buen estado" });
  expect(status).toBe(201);
  expect(body.reading).toMatchObject({ value: 1250, isInitial: true, consumption: null, actor: "Encargado de prueba" });
  expect(await initial.row()).toMatchObject({ status: "read", value: 1250, isInitial: true, consumption: null });

  const house = await createHouse(1200, 1250);
  expect(await house.row()).toMatchObject({ status: "pending", previous: 1250 });
  expect((await house.read(1268)).body.reading).toMatchObject({ consumption: 18, previous: { value: 1250 } });
  expect(await house.row()).toMatchObject({ status: "read", previous: 1250, value: 1268, consumption: 18 });
  const list = (await api("GET", "/households")).body;
  expect(list.find((home: { number: number }) => home.number === house.number).lastReading.value).toBe(1268);
});

test("un mes sin leer sigue pendiente y sus metros pasan al siguiente", async () => {
  const house = await createHouse(100, null);
  expect(await house.row()).toMatchObject({ status: "pending", previous: 100 });
  expect((await house.read(null)).status).toBe(400);
  expect((await house.read(null, { reason: "Porton cerrado" })).status).toBe(201);
  expect((await house.read(null, { reason: "Porton cerrado" })).status).toBe(201);
  expect((await api("GET", `/history?household=${house.number}`)).body.entries).toHaveLength(1);
  expect(await house.row()).toMatchObject({ status: "missed", reason: "Porton cerrado", previous: 100 });

  expect((await house.read(108)).body.reading).toMatchObject({ value: 108, consumption: 8 });
  expect(await house.read(null, { reason: "Porton cerrado" })).toEqual(conflict({ reason: "read" }));
});

test("una lectura menor solo se guarda si el contador esta danado", async () => {
  const house = await createHouse(100);
  expect(await house.read(90)).toEqual(conflict({ reason: "lower", value: 100 }));
  expect(await house.read(110, { isDamaged: true })).toEqual(conflict({ reason: "not-lower" }));
  expect((await house.read(90, { isDamaged: true })).body.reading).toMatchObject({ isDamaged: true, consumption: null });
});

test("repetir el mismo guardado deja una sola lectura", async () => {
  const house = await createHouse(100);
  const id = randomUUID();
  const results = await Promise.all([house.read(110, { id }), house.read(110, { id }), house.read(110, { id })]);
  expect(results.map(({ status }) => status)).toEqual([201, 201, 201]);
  expect(results[0]!.body.readings).toHaveLength(2);
  expect(await house.read(111, { id })).toEqual(conflict({ reason: "saved" }));
  const { body } = await api("GET", `/history?household=${house.number}`);
  expect(body.entries).toHaveLength(1);
  expect(body.entries[0]).toMatchObject({
    action: "create",
    entity: "reading",
    reading: { kind: "monthly", period },
    changes: { value: { from: null, to: 110 } },
  });
});

test("dos lecturas distintas se conservan hasta decidir cual vale", async () => {
  const house = await createHouse(100);
  const results = await Promise.all([house.read(110), house.read(120)]);
  expect(results.map(({ status }) => status)).toEqual([201, 201]);
  expect(await house.row()).toMatchObject({ status: "review", value: null });
  const { candidates } = (await api("GET", house.path)).body;
  expect(candidates.map(({ value, consumption }: { value: number; consumption: number }) => [value, consumption]).sort()).toEqual([
    [110, 10],
    [120, 20],
  ]);
  // Anotar otra vez un numero que ya esta no agrega nada
  expect((await house.read(110)).body.candidates).toHaveLength(2);
  const change = { id: randomUUID(), replacesId: house.meterId, installedOn: "2026-01-01", finalReading: 130, initialReading: 0 };
  expect(await api("POST", `/households/${house.number}/meters`, change)).toEqual(conflict({ reason: "review" }));

  const chosen = candidates.find(({ value }: { value: number }) => value === 120);
  const choose = () => api("POST", `${house.path}/${chosen.id}/choice`, { reason: "Se volvio a ver el contador" });
  expect((await choose()).body).toMatchObject({ reading: { value: 120, consumption: 20 }, candidates: [] });
  expect((await choose()).status).toBe(201);
  const other = candidates.find(({ value }: { value: number }) => value === 110);
  expect(await api("POST", `${house.path}/${other.id}/choice`, { reason: "Era la otra" })).toEqual(conflict({ reason: "changed" }));
  const kept = await database.orm.select().from(meterReadings).where(eq(meterReadings.id, other.id));
  expect(kept[0]).toMatchObject({ status: "discarded", value: 110 });
});

test("un reintento tardio no abre otra revision despues de corregir", async () => {
  const house = await createHouse(100);
  const { reading } = (await house.read(110)).body;
  const second = { id: randomUUID() };
  expect((await house.read(110, second)).status).toBe(201);
  const correction = { id: randomUUID(), value: 120, reason: "Se anoto mal" };
  expect((await api("POST", `${house.path}/${reading.id}/correction`, correction)).status).toBe(201);
  expect((await house.read(110, second)).body).toMatchObject({ reading: { value: 120 }, candidates: [] });
});

test("una lectura menor tampoco pasa a revision sin decir que el contador esta danado", async () => {
  const house = await createHouse(100);
  await house.read(110);
  expect(await house.read(90)).toEqual(conflict({ reason: "lower", value: 100 }));
  expect(await house.row()).toMatchObject({ status: "read", value: 110 });
});

test("si el contador se cambia despues de leerlo, los metros que faltan pasan al mes siguiente", async () => {
  const house = await createHouse(100);
  await house.read(110);
  const change = { id: randomUUID(), replacesId: house.meterId, installedOn: "2026-01-01", finalReading: 112, initialReading: 0 };
  const meter = (await api("POST", `/households/${house.number}/meters`, change)).body;
  expect(await house.read(110, { meterId: meter.id })).toEqual(conflict({ reason: "read" }));
  expect((await api("GET", house.path)).body).toMatchObject({ reading: { value: 110, consumption: 10 }, carried: { consumption: 2 } });
});

test("corregir pide un motivo, conserva la original y respeta la anterior y la siguiente", async () => {
  const house = await createHouse(100, 150);
  const [, last] = (await api("GET", house.path)).body.readings;
  await house.read(160);
  const correct = (id: string, body: object) => api("POST", `${house.path}/${id}/correction`, { id: randomUUID(), ...body });
  expect((await correct(last.id, { value: 140 })).status).toBe(400);
  expect(await correct(last.id, { value: 161, reason: "Se anoto mal" })).toEqual(conflict({ reason: "higher", value: 160 }));
  expect(await correct(last.id, { value: 99, reason: "Se anoto mal" })).toEqual(conflict({ reason: "lower", value: 100 }));

  const body = { id: randomUUID(), value: 140, reason: "Se anoto mal" };
  const [first, again] = await Promise.all([correct(last.id, body), correct(last.id, body)]);
  expect(first.body.readings.map(({ consumption }: { consumption: number }) => consumption)).toEqual([null, 40, 20]);
  expect(again).toEqual(first);
  expect(await correct(last.id, { value: 141, reason: "Se anoto mal" })).toEqual(conflict({ reason: "changed" }));
  const [original] = await database.orm.select().from(meterReadings).where(eq(meterReadings.id, last.id));
  expect(original).toMatchObject({ status: "replaced", value: 150 });
  const { entries } = (await api("GET", `/history?household=${house.number}&kind=reading`)).body;
  expect(entries[0].changes).toEqual({ value: { from: 150, to: 140 }, reason: { from: null, to: "Se anoto mal" } });
});

test("al cambiar el contador se suman los metros del anterior y los del nuevo", async () => {
  const house = await createHouse(100);
  const change = (body: object) =>
    api("POST", `/households/${house.number}/meters`, {
      id: randomUUID(),
      replacesId: house.meterId,
      installedOn: "2026-01-01",
      ...body,
    });
  expect((await change({})).status).toBe(400);
  expect((await change({ initialReading: 0 })).status).toBe(400);
  expect(await change({ finalReading: 99, initialReading: 0 })).toEqual(conflict({ reason: "lower", value: 100 }));
  const meter = (await change({ finalReading: 112, initialReading: 5 })).body;

  expect(await house.read(113)).toEqual(conflict({ reason: "changed" }));
  expect((await api("GET", house.path)).body).toMatchObject({ previous: { value: 5 }, carried: { consumption: 12 } });
  expect((await house.read(8, { meterId: meter.id })).body.reading.consumption).toBe(15);
});

test("solo se lee el mes abierto y en viviendas activas", async () => {
  const house = await createHouse(100);
  expect(await house.read(110, { period: monthsAgo(1) })).toEqual(conflict({ reason: "period" }));
  await database.orm.update(households).set({ isActive: false }).where(eq(households.id, house.id));
  expect(await house.read(110)).toEqual(conflict({ reason: "changed" }));
  expect(await house.row()).toBeUndefined();
});

test.each([
  ["decimales", { value: 1.5 }],
  ["un negativo", { value: -1 }],
  ["texto", { value: "110" }],
  ["un numero demasiado largo", { value: 10_000_000 }],
  ["un motivo en una lectura normal", { reason: "Porton cerrado" }],
  ["un campo desconocido", { status: "valid" }],
])("rechaza %s", async (_, body) => {
  expect((await (await createHouse()).read(110, body)).status).toBe(400);
});

test("sin sesion, sin rol o sin vivienda no se lee nada", async () => {
  const house = await createHouse();
  const body = { id: randomUUID(), meterId: house.meterId, period, value: 1 };
  const { token } = await createUser();
  for (const path of ["/readings", house.path]) {
    expect((await api("GET", path, undefined, "")).status).toBe(401);
    expect((await api("GET", path, undefined, token)).status).toBe(403);
  }
  expect((await api("POST", house.path, body, "")).status).toBe(401);
  expect((await api("POST", house.path, body, token)).status).toBe(403);
  expect((await api("POST", "/households/2147483647/readings", body)).status).toBe(404);
  const saved = await database.orm.select().from(meterReadings).where(and(eq(meterReadings.meterId, house.meterId)));
  expect(saved).toHaveLength(0);
});
