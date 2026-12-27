import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { admin, check, cleanUp, enter, openHistory } from "./helpers";

let userId: string;
let reference: string;

const newSerial = () => `AC-${randomUUID().slice(0, 8)}`.toUpperCase();

test.beforeEach(async ({ page }) => {
  userId = await enter(page);
  reference = await createHousehold(page);
});

test.afterEach(() => cleanUp(userId));

async function createHousehold(page: Page) {
  const name = `Casa ${randomUUID()}`;
  await page.goto("/viviendas/nueva");
  await page.getByLabel("Titular").fill("Ana Lopez");
  await page.getByLabel("Nombre o referencia").fill(name);
  await page.getByRole("button", { name: "Guardar vivienda" }).click();
  await expect(page.getByText(/Vivienda guardada con el número \d+/)).toBeVisible();
  return name;
}

async function register(page: Page, serial: string) {
  await page.getByRole("link", { name: "Registrar contador" }).click();
  await page.getByLabel("Número de serie").fill(serial);
  await page.getByRole("button", { name: "Guardar contador" }).click();
}

test("el encargado registra, corrige y cambia el contador de una vivienda", async ({ page }) => {
  const [first, second] = [newSerial(), newSerial()];
  await register(page, first.toLowerCase());
  await expect(page.getByText("Contador guardado.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Contador ${first}`);
  await page.reload();
  await expect(page.getByText("Todavía no se ha cambiado.")).toBeVisible();
  await expect(page.getByText("Contador guardado.")).toBeHidden();

  await page.getByLabel("Fecha de instalación").fill("2025-01-10");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();

  await page.getByRole("link", { name: "Cambiar por otro" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cambiar contador");
  await page.getByLabel("Número de serie").fill(second);
  await page.getByRole("button", { name: "Guardar cambio", exact: true }).click();
  await expect(page.getByLabel("Fecha del cambio")).toHaveAccessibleDescription(/Escribe la fecha del cambio/);
  await page.getByLabel("Fecha del cambio").fill("2025-01-09");
  await expect(page.getByLabel("Fecha del cambio")).toHaveAccessibleDescription(/se instaló el 10 de enero de 2025/);
  await page.getByLabel("Fecha del cambio").fill("2026-03-05");
  await expect(page.getByLabel("Lectura final del anterior")).toHaveAccessibleDescription(/marca que no se puede leer/);
  await page.getByLabel("No se puede leer").check();
  await page.getByLabel("Lectura inicial del nuevo").fill("0");
  await page.getByRole("button", { name: "Guardar cambio", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Contador ${second}`);
  await expect(page.getByText("Del 10 de enero de 2025 al 5 de marzo de 2026")).toBeVisible();

  await page.getByRole("link", { name: "Volver a la vivienda" }).click();
  await openHistory(page);
  await expect(page.getByText(`Contador ${first} retirado`)).toBeVisible();
  await expect(page.getByText(`Contador ${second} registrado`)).toBeVisible();
  await page.getByRole("link", { name: "Volver a la lista" }).click();
  await page.getByLabel("Buscar vivienda").fill(second.toLowerCase());
  await expect(page.getByRole("link", { name: reference })).toBeVisible();
  await expect(page.getByRole("cell", { name: second })).toBeVisible();
});

test("una serie en uso se explica debajo del campo", async ({ page }) => {
  const serial = newSerial();
  await register(page, serial);
  await expect(page.getByText("Contador guardado.")).toBeVisible();
  await createHousehold(page);
  await register(page, serial);
  await expect(page.getByLabel("Número de serie")).toHaveAccessibleDescription(
    /La vivienda \d+ ya tiene un contador con esa serie/,
  );
  await page.getByLabel("Número de serie").fill("-AC1");
  await page.getByRole("button", { name: "Guardar contador" }).click();
  await expect(page.getByLabel("Número de serie")).toHaveAccessibleDescription(/La serie solo lleva letras/);
});

test("recargar con F5 mientras guarda no duplica el contador", async ({ page }) => {
  const serial = newSerial();
  const count = async () => {
    const { data } = await admin.from("meters").select("id").eq("serial", serial).then(check);
    return data!.length;
  };
  // La API guarda, pero la respuesta nunca llega a la pagina
  await page.route("**/meters", async (route) => {
    if (route.request().method() === "POST") await route.fetch();
    else await route.continue();
  });
  await register(page, serial);
  await expect.poll(count).toBe(1);
  await page.reload();
  await page.unroute("**/meters");
  await expect(page.getByLabel("Número de serie")).toHaveValue(serial);
  await page.getByRole("button", { name: "Guardar contador" }).click();
  await expect(page.getByText("Contador guardado.")).toBeVisible();
  await expect(page.getByText("Todavía no se ha cambiado.")).toBeVisible();
  expect(await count()).toBe(1);
});

test("recargar no cambia el contador que se iba a reemplazar", async ({ page }) => {
  await register(page, newSerial());
  await expect(page.getByText("Contador guardado.")).toBeVisible();
  await page.getByRole("link", { name: "Cambiar por otro" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cambiar contador");
  await page.getByLabel("Fecha del cambio").fill("2026-03-05");
  await page.getByLabel("Lectura final del anterior").fill("120");
  await page.getByLabel("Lectura inicial del nuevo").fill("0");

  // Otra persona cambia el contador mientras el formulario sigue abierto
  const { data } = await admin.from("households").select("id").eq("reference", reference).single().then(check);
  await admin.from("meters").update({ is_active: false }).eq("household_id", data!.id).then(check);
  await admin
    .from("meters")
    .insert({ id: randomUUID(), household_id: data!.id, installed_on: "2026-03-01" })
    .then(check);
  await page.reload();
  await expect(page.getByLabel("Lectura final del anterior")).toHaveValue("120");
  await page.getByRole("button", { name: "Guardar cambio", exact: true }).click();
  await expect(page.getByText("Otra persona cambió el contador de esta vivienda.")).toBeVisible();
});

test("una nota con forma de fecha se muestra tal cual en el historial", async ({ page }) => {
  await page.getByLabel("Nota nueva").fill("2026-99-99");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  await openHistory(page);
  await expect(page.getByText("Notas: antes vacío, ahora 2026-99-99")).toBeVisible();
});
