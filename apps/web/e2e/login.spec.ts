import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false },
});

async function createUser({ encargado }: { encargado: boolean }) {
  const credentials = { email: `${randomUUID()}@example.com`, password: `Aa1$${randomUUID()}` };
  const { data } = await admin.auth.admin.createUser({ ...credentials, email_confirm: true }).then(check);
  const id = data.user!.id;
  if (encargado) {
    await admin.from("profiles").insert({ id, display_name: "Encargado de prueba" }).then(check);
    await admin.from("user_roles").insert({ user_id: id, role: "encargado" }).then(check);
  }
  return { id, ...credentials };
}

function check<T extends { error: unknown }>(result: T) {
  if (result.error) throw result.error;
  return result;
}

async function login(page: Page, { email, password }: { email: string; password: string }) {
  await page.goto("/iniciar-sesion");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

const welcome = (page: Page) => page.getByText("Sesión iniciada: Encargado de prueba");

test("sin sesion, cualquier pagina lleva al inicio de sesion", async ({ page }) => {
  for (const path of ["/", "/pagina-que-no-existe"]) {
    await page.goto(path);
    await expect(page).toHaveURL("/iniciar-sesion");
  }
});

test("el encargado entra, recarga y sale", async ({ page }) => {
  const blocked: string[] = [];
  await page.exposeFunction("reportBlocked", (detail: string) => blocked.push(detail));
  await page.addInitScript(() =>
    addEventListener("securitypolicyviolation", ({ violatedDirective, blockedURI }) =>
      (window as unknown as { reportBlocked: (detail: string) => void }).reportBlocked(
        `${violatedDirective} ${blockedURI}`,
      ),
    ),
  );

  await login(page, await createUser({ encargado: true }));
  await expect(welcome(page)).toBeVisible();
  await page.reload();
  await expect(welcome(page)).toBeVisible();
  await page.goto("/iniciar-sesion");
  await expect(page).toHaveURL("/");

  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL("/iniciar-sesion");
  await page.goto("/");
  await expect(page).toHaveURL("/iniciar-sesion");
  expect(blocked).toEqual([]);
});

test("la sesion queda en una cookie segura y no en localStorage", async ({ page, context }) => {
  await login(page, await createUser({ encargado: true }));
  await expect(welcome(page)).toBeVisible();
  const cookies = (await context.cookies()).filter(({ name }) => name.includes("auth-token"));
  expect(cookies.length).toBeGreaterThan(0);
  for (const cookie of cookies) expect(cookie).toMatchObject({ secure: true, sameSite: "Lax" });
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test("un correo que no existe y una contrasena incorrecta dan el mismo mensaje", async ({ page }) => {
  const { email, password } = await createUser({ encargado: true });
  for (const credentials of [
    { email, password: "Incorrecta-123" },
    { email: `${randomUUID()}@example.com`, password },
  ]) {
    await login(page, credentials);
    await expect(page.getByText("El correo o la contraseña no son correctos.")).toBeVisible();
  }
});

test("una cuenta sin rol no entra al sistema", async ({ page }) => {
  await login(page, await createUser({ encargado: false }));
  await expect(page.getByText("Tu cuenta no tiene permiso")).toBeVisible();
  await expect(page.getByText("Sesión iniciada")).toBeHidden();
});

test("una cuenta desactivada pierde el acceso", async ({ page }) => {
  const user = await createUser({ encargado: true });
  await login(page, user);
  await expect(welcome(page)).toBeVisible();
  await admin.from("profiles").update({ is_active: false }).eq("id", user.id).then(check);
  await page.reload();
  await expect(page.getByText("Tu cuenta no tiene permiso")).toBeVisible();
});

test("si la API rechaza la sesion, pide entrar de nuevo", async ({ page }) => {
  await page.route("**/me", (route) =>
    route.fulfill({ status: 401, headers: { "Access-Control-Allow-Origin": "*" } }),
  );
  await login(page, await createUser({ encargado: true }));
  await expect(page.getByText("Tu sesión terminó. Entra de nuevo.")).toBeVisible();
});

test("sin conexion con la API, avisa y deja probar de nuevo", async ({ page }) => {
  await page.route("**/me", (route) => route.abort());
  await login(page, await createUser({ encargado: true }));
  await expect(page.getByText("No se pudo conectar con el sistema")).toBeVisible();
  await page.unroute("**/me");
  await page.getByRole("button", { name: "Probar de nuevo" }).click();
  await expect(welcome(page)).toBeVisible();
});

test("una sesion guardada que ya no sirve avisa que termino", async ({ page, context }) => {
  await login(page, await createUser({ encargado: true }));
  await expect(welcome(page)).toBeVisible();
  const cookies = (await context.cookies()).filter(({ name }) => name.includes("auth-token"));
  await context.addCookies(cookies.map((cookie) => ({ ...cookie, value: "base64-e30" })));
  await page.goto("/");
  await expect(page.getByText("Tu sesión terminó. Entra de nuevo.")).toBeVisible();
});

test("puede salir aunque Supabase no responda", async ({ page }) => {
  await login(page, await createUser({ encargado: true }));
  await expect(welcome(page)).toBeVisible();
  await page.route("**/auth/v1/logout*", () => {});
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL("/iniciar-sesion");
});
