import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { AppModule } from "./app.module.js";
import { configureApp } from "./configure-app.js";

let app: NestExpressApplication;
let url: string;

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication<NestExpressApplication>({ logger: false });
  configureApp(app);
  await app.listen(0, "127.0.0.1");
  url = await app.getUrl();
});

afterAll(() => app.close());

test("GET /health responde ok sin sesion", async () => {
  const response = await fetch(`${url}/health`);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});

test("si Supabase no responde, /me da un error 500 sin detalles", async () => {
  const { privateKey } = await generateKeyPair("ES256");
  const token = await new SignJWT().setProtectedHeader({ alg: "ES256" }).sign(privateKey);
  const response = await fetch(`${url}/me`, { headers: { Authorization: `Bearer ${token}` } });
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ statusCode: 500, message: "Internal server error" });
});

test("un token sin kid responde 401 cuando Supabase publica dos llaves", async () => {
  const [first, second] = await Promise.all([generateKeyPair("ES256"), generateKeyPair("ES256")]);
  const keys = await Promise.all(
    [first, second].map(async ({ publicKey }, index) => ({
      ...(await exportJWK(publicKey)),
      kid: `${index}`,
    })),
  );
  const token = await new SignJWT().setProtectedHeader({ alg: "ES256" }).sign(first.privateKey);

  const realFetch = fetch;
  const fetchMock = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (input, init) =>
      String(input).endsWith("/jwks.json") ? Response.json({ keys }) : realFetch(input, init),
    );
  const response = await fetch(`${url}/me`, { headers: { Authorization: `Bearer ${token}` } });
  fetchMock.mockRestore();

  expect(response.status).toBe(401);
});

test("mas de 100 peticiones por minuto responden 429 solo a esa conexion", async () => {
  // El ultimo dato lo pone el proxy de confianza; lo anterior lo puede inventar quien hace la peticion
  const from = (ip: string, invented = "198.51.100.1") =>
    fetch(`${url}/health`, { headers: { "X-Forwarded-For": `${invented}, ${ip}` } });
  const responses = await Promise.all(Array.from({ length: 101 }, (_, index) => from("203.0.113.1", `198.51.100.${index}`)));
  expect(responses.some((response) => response.status === 429)).toBe(true);
  expect((await from("203.0.113.2")).status).toBe(200);
});
