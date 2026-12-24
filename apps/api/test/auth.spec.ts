import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { eq } from "drizzle-orm";
import { decodeJwt, decodeProtectedHeader, generateKeyPair, SignJWT, UnsecuredJWT } from "jose";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/configure-app.js";
import { Database } from "../src/db/database.js";
import { profiles, userRoles } from "../src/db/schema.js";

const supabaseUrl = process.env.SUPABASE_URL!;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY!;
const secretKey = process.env.SUPABASE_SECRET_KEY!;

let app: INestApplication;
let database: Database;
let encargado: TestUser;

interface TestUser {
  id: string;
  token: string;
}

async function supabase(path: string, key: string, body?: object, token?: string) {
  return fetch(`${supabaseUrl}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
}

const newPassword = () => `Aa1$${randomUUID()}`;

async function createUser(): Promise<TestUser> {
  const credentials = { email: `${randomUUID()}@example.com`, password: newPassword() };
  const created = await supabase("/auth/v1/admin/users", secretKey, {
    ...credentials,
    email_confirm: true,
  });
  expect(created.status).toBe(200);
  const session = await supabase("/auth/v1/token?grant_type=password", publishableKey, credentials);
  expect(session.status).toBe(200);
  const { access_token: token, user } = await session.json();
  return { id: user.id, token };
}

async function createEncargado() {
  const user = await createUser();
  await database.orm.insert(profiles).values({ id: user.id, displayName: "Encargado de prueba" });
  await database.orm.insert(userRoles).values({ userId: user.id, role: "encargado" });
  return user;
}

async function getMe(token?: string) {
  return fetch(`${await app.getUrl()}/me`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication();
  configureApp(app);
  await app.listen(0, "127.0.0.1");
  database = app.get(Database);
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

test.each(["profiles", "user_roles"])("el navegador no puede leer ni escribir %s", async (table) => {
  for (const token of [undefined, encargado.token]) {
    const read = await supabase(`/rest/v1/${table}`, publishableKey, undefined, token);
    expect([401, 403]).toContain(read.status);
    const write = await supabase(`/rest/v1/${table}`, publishableKey, {}, token);
    expect([401, 403]).toContain(write.status);
  }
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
