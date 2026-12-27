import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { admin, check, cleanUp, createUser, login, welcome } from "./helpers";

let userId: string;
const reference = `Casa ${randomUUID()}`;

test.beforeEach(async ({ page }) => {
  const user = await createUser({ encargado: true });
  userId = user.id;
  const id = randomUUID();
  const number = 1_000_000 + Math.floor(Math.random() * 1_000_000_000);
  await admin.from("households").insert({ id, number, holder_name: "Ana Lopez", reference }).then(check);
  const row = { actor_id: userId, entity: "household", entity_id: id };
  await admin
    .from("audit_log")
    .insert([
      { ...row, action: "create", changes: {}, created_at: "2025-03-05T12:00:00Z" },
      ...Array.from({ length: 60 }, (_, index) => ({
        ...row,
        action: "update",
        changes: { notes: { from: `Nota ${index}`, to: `Nota ${index + 1}` } },
        created_at: "2025-04-01T12:00:00Z",
      })),
    ])
    .then(check);
  await login(page, user);
  await expect(welcome(page)).toBeVisible();
});

test.afterEach(() => cleanUp(userId));

test("el historial se busca y se filtra, y recargar conserva los filtros", async ({ page }) => {
  await page.goto("/viviendas");
  await page.getByRole("link", { name: "Historial" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Historial de cambios");
  await page.getByLabel("Buscar en el historial").fill(reference);
  await expect(page.getByText("61 cambios")).toBeVisible();
  await expect(page.getByText("Notas: antes Nota 59, ahora Nota 60")).toBeVisible();

  await page.getByRole("button", { name: "Página 2" }).click();
  await expect(page.getByText("Notas: antes Nota 59, ahora Nota 60")).toBeHidden();
  await page.getByLabel("Hasta").fill("2025-03-31");
  await expect(page.getByText("1 cambio", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Buscar en el historial")).toHaveValue(reference);
  await expect(page.getByLabel("Hasta")).toHaveValue("2025-03-31");
  await expect(page.getByText("1 cambio", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Vivienda registrada" }).click();
  await expect(page.getByRole("dialog")).toContainText("Encargado de prueba");
  await page.getByRole("button", { name: "Cerrar" }).click();

  await page.getByLabel("Tipo de cambio").selectOption("meter");
  await expect(page.getByText("Ningún cambio coincide.")).toBeVisible();
  await page.getByRole("button", { name: "Quitar filtros" }).click();
  await expect(page.getByLabel("Buscar en el historial")).toHaveValue("");
  await expect(page.getByLabel("Hecho por")).toHaveValue("");
  await expect(page).toHaveURL("/viviendas/historial");

  // Lo escrito que aun no se buscaba tambien se quita
  await page.getByLabel("Tipo de cambio").selectOption("meter");
  await page.getByLabel("Buscar en el historial").fill("texto sin aplicar");
  await page.getByRole("button", { name: "Quitar filtros" }).click();
  await expect(page.getByLabel("Buscar en el historial")).toHaveValue("");
  await expect(page).toHaveURL("/viviendas/historial");
});

test("sin conexion el historial avisa y deja probar de nuevo", async ({ page }) => {
  await page.route("**/history?*", (route) => route.abort());
  await page.goto("/viviendas/historial");
  await expect(page.getByText("No se pudo cargar.")).toBeVisible();
  await page.unroute("**/history?*");
  await page.getByRole("button", { name: "Probar de nuevo" }).click();
  await expect(page.getByRole("button", { name: "Datos de la vivienda corregidos" }).first()).toBeVisible();
});
