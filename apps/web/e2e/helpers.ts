import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

export const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false },
});

export async function createUser({ encargado }: { encargado: boolean }) {
  const credentials = { email: `${randomUUID()}@example.com`, password: `Aa1$${randomUUID()}` };
  const { data } = await admin.auth.admin.createUser({ ...credentials, email_confirm: true }).then(check);
  const id = data.user!.id;
  if (encargado) {
    await admin.from("profiles").insert({ id, display_name: "Encargado de prueba" }).then(check);
    await admin.from("user_roles").insert({ user_id: id, role: "encargado" }).then(check);
  }
  return { id, ...credentials };
}

export function check<T extends { error: unknown }>(result: T) {
  if (result.error) throw result.error;
  return result;
}

// Borra lo que registro la persona de la prueba
export async function cleanUp(userId: string) {
  const { data } = await admin.from("audit_log").delete().eq("actor_id", userId).select("entity_id").then(check);
  await admin.from("meter_readings").delete().eq("actor_id", userId).then(check);
  const ids = data!.map(({ entity_id }) => entity_id);
  await admin.from("meters").delete().in("household_id", ids).then(check);
  await admin.from("households").delete().in("id", ids).then(check);
}

export async function login(page: Page, { email, password }: { email: string; password: string }) {
  await page.goto("/iniciar-sesion");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

// Abre la pestaña Historial de la ficha
export async function openHistory(page: Page) {
  await page.getByRole("navigation", { name: "Vivienda", exact: true }).getByRole("link", { name: "Historial" }).click();
  await expect(page.getByRole("columnheader", { name: "Qué cambió" })).toBeVisible();
}

export const welcome = (page: Page) => page.getByRole("button", { name: "Opciones de la cuenta" });

let session: { userId: string; cookies: Awaited<ReturnType<ReturnType<Page["context"]>["cookies"]>> } | undefined;

// Reutiliza una sesion entre pruebas: Supabase admite 30 inicios de sesion cada 5 minutos
export async function enter(page: Page) {
  if (session) {
    await page.context().addCookies(session.cookies);
    await page.goto("/");
  } else {
    const user = await createUser({ encargado: true });
    await login(page, user);
    await expect(welcome(page)).toBeVisible();
    session = { userId: user.id, cookies: await page.context().cookies() };
  }
  await expect(welcome(page)).toBeVisible();
  return session.userId;
}

// Se llama cuando una prueba cierra la sesion compartida
export const leave = () => (session = undefined);
