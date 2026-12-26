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
