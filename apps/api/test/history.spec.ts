import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { Database } from "../src/db/database.js";
import { auditLog, households, meters } from "../src/db/schema.js";
import { createEncargado, createUser, startApp, type TestUser } from "./helpers.js";

let app: INestApplication;
let database: Database;
let encargado: TestUser;
const code = randomUUID().slice(0, 8);
const [house, other] = [randomUUID(), randomUUID()];
const meter = randomUUID();
let number: number;

async function history(params: Record<string, string | number> = {}, token = encargado.token) {
  const query = new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)]));
  const response = await fetch(`${await app.getUrl()}/history?${query}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return { status: response.status, body: await response.json() };
}

const mine = (params: Record<string, string | number> = {}) => history({ actor: encargado.id, ...params });

beforeAll(async () => {
  app = await startApp();
  database = app.get(Database);
  encargado = await createEncargado(database);
  // Numeros altos para no chocar con las viviendas de otras pruebas
  number = 1_000_000 + Math.floor(Math.random() * 1_000_000_000);
  await database.orm.insert(households).values([
    { id: house, number, holderName: "Ana López", reference: `Casa ${code}` },
    { id: other, number: number + 1, holderName: "Familia Solis" },
  ]);
  await database.orm.insert(meters).values({ id: meter, householdId: house, serial: `S-${code}`.toUpperCase() });
  const row = { actorId: encargado.id, action: "update", entity: "household", entityId: house } as const;
  await database.orm.insert(auditLog).values([
    { ...row, action: "create", changes: {}, createdAt: new Date("2025-03-05T05:59:59Z") },
    { ...row, action: "create", entityId: other, changes: {}, createdAt: new Date("2025-03-05T06:00:00Z") },
    { ...row, changes: { isActive: { from: true, to: false } }, createdAt: new Date("2025-03-06T05:59:59Z") },
    { ...row, action: "create", entity: "meter", entityId: meter, changes: {}, createdAt: new Date("2025-03-06T06:00:00Z") },
    ...Array.from({ length: 1000 }, (_, index) => ({
      ...row,
      changes: { notes: { from: `Nota ${index}`, to: `Nota ${index + 1}` } },
      createdAt: new Date("2025-04-01T12:00:00Z"),
    })),
  ]);
});

afterAll(async () => {
  await database.orm.delete(auditLog).where(eq(auditLog.actorId, encargado.id));
  await database.orm.delete(meters).where(eq(meters.id, meter));
  await database.orm.delete(households).where(inArray(households.id, [house, other]));
  await app.close();
});

test("con 1000 movimientos entrega una pagina, con el mas reciente primero", async () => {
  const { body } = await mine({ size: 5 });
  expect(body).toMatchObject({ total: 1004, page: 1 });
  expect(body.entries).toHaveLength(5);
  expect(body.entries[0]).toMatchObject({
    actor: "Encargado de prueba",
    changes: { notes: { to: "Nota 1000" } },
    household: { number, holderName: "Ana López" },
  });
  expect(body.actors).toContainEqual({ id: encargado.id, name: "Encargado de prueba" });

  const last = (await mine({ size: 5, page: 999 })).body;
  expect(last.page).toBe(201);
  expect(last.entries).toHaveLength(4);
  expect(last.entries.at(-1)).toMatchObject({ action: "create", household: { number } });
});

test("el tipo de cambio y la vivienda se pueden combinar", async () => {
  const totals = async (params: object) => (await mine({ ...params })).body.total;
  expect(await totals({ kind: "created" })).toBe(2);
  expect(await totals({ kind: "created", household: number })).toBe(1);
  expect(await totals({ kind: "data" })).toBe(1000);
  expect(await totals({ kind: "status" })).toBe(1);
  expect(await totals({ kind: "meter" })).toBe(1);
  expect(await totals({ household: number })).toBe(1003);
});

test("los dias empiezan y terminan con la hora de Guatemala", async () => {
  const { body } = await mine({ from: "2025-03-05", to: "2025-03-05" });
  expect(body.entries).toMatchObject([
    { changes: { isActive: { to: false } } },
    { action: "create", household: { number: number + 1 } },
  ]);
});

test.each([
  ["titular sin tilde", () => "ana lopez", 1003],
  ["referencia", () => `casa ${code}`, 1003],
  ["numero de vivienda", () => String(number + 1), 1],
  ["serie", () => `s-${code}`, 1],
  ["comodines como texto", () => "%", 0],
])("busca por %s", async (_, search, total) => {
  expect((await mine({ search: search() })).body.total).toBe(total);
});

test.each([
  ["fecha que no existe", { from: "2025-02-30" }],
  ["tipo desconocido", { kind: "otro" }],
  ["pagina cero", { page: 0 }],
  ["pagina enorme", { size: 51 }],
  ["filtro desconocido", { orden: "id" }],
])("rechaza %s", async (_, params) => {
  expect((await history(params as Record<string, string>)).status).toBe(400);
});

test("sin sesion o sin rol no se ve el historial", async () => {
  expect((await history({}, "")).status).toBe(401);
  expect((await history({}, (await createUser()).token)).status).toBe(403);
});
