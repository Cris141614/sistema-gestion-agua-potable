import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { decodeJwt, decodeProtectedHeader, generateKeyPair, SignJWT, UnsecuredJWT } from "jose";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { profiles } from "../src/db/schema.js";
import {
  createEncargado,
  createUser,
  database,
  newPassword,
  publishableKey,
  secretKey,
  startApp,
  supabase,
  supabaseUrl,
  type TestUser,
} from "./helpers.js";

let app: INestApplication;
let encargado: TestUser;

async function getMe(token?: string) {
  return fetch(`${await app.getUrl()}/me`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

beforeAll(async () => {
  app = await startApp();
  encargado = await createEncargado();
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(() => app.close());

test("el encargado con sesion valida entra", async () => {
  const response = await getMe(encargado.token);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    id: encargado.id,
    displayName: "Encargado de prueba",
    roles: ["encargado"],
  });
});

test("sin token responde 401", async () => {
  expect((await getMe()).status).toBe(401);
});

test("con un token vencido responde 401", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 2 * 60 * 60 * 1000 });
  expect((await getMe(encargado.token)).status).toBe(401);
});

test("con un token firmado por otra llave responde 401", async () => {
  const { privateKey } = await generateKeyPair("ES256");
  const { kid } = decodeProtectedHeader(encargado.token);
  const forged = await new SignJWT(decodeJwt(encargado.token))
    .setProtectedHeader({ alg: "ES256", kid })
    .sign(privateKey);
  expect((await getMe(forged)).status).toBe(401);
});

test("con un token sin firma responde 401", async () => {
  const unsigned = new UnsecuredJWT(decodeJwt(encargado.token)).encode();
  expect((await getMe(unsigned)).status).toBe(401);
});

test("con el contenido del token alterado responde 401", async () => {
  const [header, , signature] = encargado.token.split(".");
  const payload = { ...decodeJwt(encargado.token), sub: randomUUID() };
  const altered = Buffer.from(JSON.stringify(payload)).toString("base64url");
  expect((await getMe(`${header}.${altered}.${signature}`)).status).toBe(401);
});

test("con las claves de Supabase en lugar de una sesion responde 401", async () => {
  expect((await getMe(publishableKey)).status).toBe(401);
  expect((await getMe(secretKey)).status).toBe(401);
});

test("un usuario sin perfil ni rol responde 403", async () => {
  const user = await createUser();
  expect((await getMe(user.token)).status).toBe(403);
  await database.orm.insert(profiles).values({ id: user.id, displayName: "Sin rol" });
  expect((await getMe(user.token)).status).toBe(403);
});

test("un usuario desactivado pierde el acceso de inmediato", async () => {
  const user = await createEncargado();
  expect((await getMe(user.token)).status).toBe(200);
  await database.orm.update(profiles).set({ isActive: false }).where(eq(profiles.id, user.id));
  expect((await getMe(user.token)).status).toBe(403);
});

test("un token de una sesion cerrada responde 401", async () => {
  const user = await createEncargado();
  expect((await getMe(user.token)).status).toBe(200);
  await supabase("/auth/v1/logout", publishableKey, {}, user.token);
  expect((await getMe(user.token)).status).toBe(401);
});

test("con una sesion robada no se cambia la contrasena sin saber la actual", async () => {
  const user = await createUser();
  const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: "PUT",
    headers: { apikey: publishableKey, Authorization: `Bearer ${user.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ password: newPassword() }),
  });
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ error_code: "current_password_required" });
});

test.each(["profiles", "user_roles", "households", "audit_log"])("el navegador no puede leer ni escribir %s", async (table) => {
  for (const token of [undefined, encargado.token]) {
    const read = await supabase(`/rest/v1/${table}`, publishableKey, undefined, token);
    expect([401, 403]).toContain(read.status);
    const write = await supabase(`/rest/v1/${table}`, publishableKey, {}, token);
    expect([401, 403]).toContain(write.status);
  }
});

test("el navegador no puede preguntar si una sesion sigue abierta", async () => {
  const body = { session_id: randomUUID() };
  const response = await supabase("/rest/v1/rpc/is_session_open", publishableKey, body, encargado.token);
  expect([401, 403]).toContain(response.status);
});

test("nadie puede registrarse solo", async () => {
  const response = await supabase("/auth/v1/signup", publishableKey, {
    email: `${randomUUID()}@example.com`,
    password: newPassword(),
  });
  expect(response.status).toBe(422);
});

test.each([
  ["corta", "Aa1$corta"],
  ["sin mayuscula", "aa1$larga-de-prueba"],
  ["sin minuscula", "AA1$LARGA-DE-PRUEBA"],
  ["sin numero", "Aaa$larga-de-prueba"],
  ["sin signo especial", "Aa1largadeprueba"],
])("rechaza una contrasena %s", async (_, password) => {
  const response = await supabase("/auth/v1/admin/users", secretKey, {
    email: `${randomUUID()}@example.com`,
    password,
  });
  expect(response.status).toBe(422);
  expect(await response.json()).toMatchObject({ error_code: "weak_password" });
});

test("solo el frontend recibe permiso de CORS", async () => {
  const response = await fetch(`${await app.getUrl()}/health`, {
    headers: { Origin: "https://otro.example.com" },
  });
  expect(response.headers.get("access-control-allow-origin")).toBe("http://localhost:3000");
});
