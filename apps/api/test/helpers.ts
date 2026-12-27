import { randomUUID } from "node:crypto";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { drizzle } from "drizzle-orm/postgres-js";
import { expect } from "vitest";
import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/configure-app.js";
import { profiles, userRoles } from "../src/db/schema.js";

export const supabaseUrl = process.env.SUPABASE_URL!;
export const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY!;
export const secretKey = process.env.SUPABASE_SECRET_KEY!;

// Prepara y borra datos con permisos que la API no tiene
export const database = { orm: drizzle(process.env.ADMIN_DATABASE_URL!) };

export interface TestUser {
  id: string;
  token: string;
}

export async function startApp() {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.listen(0, "127.0.0.1");
  return app;
}

export async function supabase(path: string, key: string, body?: object, token?: string) {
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

export const newPassword = () => `Aa1$${randomUUID()}`;

export async function createUser(): Promise<TestUser> {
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

export async function createEncargado() {
  const user = await createUser();
  await database.orm.insert(profiles).values({ id: user.id, displayName: "Encargado de prueba" });
  await database.orm.insert(userRoles).values({ userId: user.id, role: "encargado" });
  return user;
}
