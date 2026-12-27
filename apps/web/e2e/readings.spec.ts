import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { admin, check, enter } from "./helpers";

let userId: string;
let house: Awaited<ReturnType<typeof createHouse>>;

// Primer dia de un mes ya cerrado, siempre anterior al mes abierto
const past = (months: number) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1 - months, 1)).toISOString().slice(0, 10);
};

async function createHouse(...values: number[]) {
  const [id, meterId] = [randomUUID(), randomUUID()];
  const number = 1_000_000 + Math.floor(Math.random() * 1_000_000_000);
  const reference = `Casa ${randomUUID().slice(0, 8)}`;
  await admin.from("households").insert({ id, number, holder_name: "Ana Lopez", reference }).then(check);
  await admin.from("meters").insert({ id: meterId, household_id: id }).then(check);
  const row = { meter_id: meterId, kind: "monthly", actor_id: userId };
  const rows = values.map((value, index) => ({ ...row, id: randomUUID(), value, period: past(values.length - index) }));
  if (rows.length) await admin.from("meter_readings").insert(rows).then(check);
  return { id, meterId, number, reference, path: `/lecturas/${number}` };
}

const readingsOf = async () =>
  (await admin.from("meter_readings").select("value, status, period").eq("meter_id", house.meterId).then(check)).data!;

async function open(page: Page) {
  await page.goto(house.path);
  await expect(page.getByLabel("Lectura actual")).toBeVisible();
}

const save = (page: Page) => page.getByRole("button", { name: "Guardar lectura" }).click();

test.beforeEach(async ({ page }) => {
  userId = await enter(page);
  house = await createHouse(1200, 1250);
});

test.afterEach(async () => {
  await admin.from("audit_log").delete().eq("actor_id", userId).then(check);
  await admin.from("meter_readings").delete().eq("actor_id", userId).then(check);
  await admin.from("meters").delete().eq("household_id", house.id).then(check);
  await admin.from("households").delete().eq("id", house.id).then(check);
});

test("el encargado encuentra una vivienda pendiente, anota su lectura y la corrige", async ({ page }) => {
  await page.reload();
  await page.getByRole("link", { name: /^Lecturas \d+ pendientes/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mi ruta de hoy");
  await page.getByLabel("Buscar vivienda").fill(house.reference);
  await expect(page.getByRole("cell", { name: "1,250 m³" })).toBeVisible();
  await page.getByRole("link", { name: house.reference }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Registrar lectura");

  await page.getByLabel("Lectura actual").pressSequentially("12.a68");
  await expect(page.getByLabel("Lectura actual")).toHaveValue("1268");
  await expect(page.getByText("1,268 − 1,250 = 18 m³")).toBeVisible();
  await page.getByLabel("Observación").fill("Contador en buen estado");
  await save(page);
  await expect(page.getByText("Lectura guardada.")).toBeVisible();
  await expect(page.getByText("18 m³ consumidos")).toBeVisible();

  await page.getByRole("link", { name: "Corregir" }).click();
  await page.getByLabel("Lectura correcta").fill("1266");
  await page.getByRole("button", { name: "Guardar corrección" }).click();
  await expect(page.getByLabel("Motivo de la corrección")).toHaveAccessibleDescription(/Escribe el motivo/);
  await page.getByLabel("Motivo de la corrección").fill("Se anoto un numero de mas");
  await page.getByRole("button", { name: "Guardar corrección" }).click();
  await expect(page.getByText("Lectura corregida.")).toBeVisible();
  await expect(page.getByText("16 m³ consumidos")).toBeVisible();

  await page.getByRole("link", { name: "Historial" }).click();
  await expect(page.getByText("Lectura: antes 1,268 m³, ahora 1,266 m³")).toBeVisible();
  await expect(page.getByRole("button", { name: /Lectura de .+ anotada/ })).toBeVisible();
  expect((await readingsOf()).filter(({ value }) => value === 1268)).toMatchObject([{ status: "replaced" }]);
});

test("una lectura menor pide decir que paso", async ({ page }) => {
  await open(page);
  await page.getByLabel("Lectura actual").fill("1190");
  await save(page);
  await expect(page.getByLabel("Lectura actual")).toHaveAccessibleDescription(/Elige qué pasó/);

  await page.getByLabel("Se anotó mal").check();
  await page.getByRole("link", { name: "corrige la lectura anterior" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Corregir lectura");
  await page.getByRole("link", { name: "Cancelar" }).click();
  await page.getByLabel("Lectura actual").fill("1190");
  await page.getByLabel("El contador está dañado").check();
  await save(page);
  await expect(page.getByText("Contador dañado. El consumo no se calcula.")).toBeVisible();
});

test("no se pudo leer deja la vivienda pendiente con su motivo", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "No se pudo leer" }).click();
  await page.getByRole("button", { name: "Guardar motivo" }).click();
  await expect(page.getByRole("textbox", { name: "Motivo" })).toHaveAccessibleDescription(/Escribe el motivo/);
  await page.getByRole("textbox", { name: "Motivo" }).fill("Porton cerrado");
  await page.getByRole("button", { name: "Guardar motivo" }).click();
  await expect(page.getByText("La vivienda sigue pendiente.")).toBeVisible();
  await expect(page.getByText("Porton cerrado", { exact: true })).toBeVisible();

  await page.getByLabel("Lectura actual").fill("1260");
  await save(page);
  await expect(page.getByText("10 m³ consumidos")).toBeVisible();
});

test("recargar con F5 mientras guarda no duplica la lectura", async ({ page }) => {
  await open(page);
  // La API guarda, pero la respuesta nunca llega a la pagina
  await page.route("**/readings", async (route) => {
    if (route.request().method() === "POST") await route.fetch();
    else await route.continue();
  });
  await page.getByLabel("Lectura actual").fill("1268");
  await save(page);
  await expect.poll(async () => (await readingsOf()).length).toBe(3);
  await page.reload();
  await page.unroute("**/readings");
  await expect(page.getByText("18 m³ consumidos")).toBeVisible();
  expect(await readingsOf()).toHaveLength(3);
});

test("recargar conserva lo escrito y dos lecturas distintas se revisan", async ({ page }) => {
  await open(page);
  await page.getByLabel("Lectura actual").fill("1268");
  const response = page.waitForResponse((response) => response.url().endsWith(`/households/${house.number}/readings`));
  await page.reload();
  const { period } = await (await response).json();
  await expect(page.getByLabel("Lectura actual")).toHaveValue("1268");

  // Otra persona anota un numero distinto mientras el formulario sigue abierto
  const row = { id: randomUUID(), meter_id: house.meterId, kind: "monthly", actor_id: userId, period, value: 1270 };
  await admin.from("meter_readings").insert(row).then(check);
  await save(page);
  await expect(page.getByText("Otra persona anotó un número distinto.")).toBeVisible();
  await page.getByRole("listitem").filter({ hasText: "1,270 m³" }).getByRole("button", { name: "Vale esta" }).click();
  await page.getByRole("textbox", { name: "Motivo" }).fill("Se volvio a ver el contador");
  await page.getByRole("button", { name: "Sí, vale esta" }).click();
  await expect(page.getByText("20 m³ consumidos")).toBeVisible();
  expect((await readingsOf()).filter(({ value }) => value === 1268)).toMatchObject([{ status: "discarded" }]);
});

test("en el telefono se escribe con las teclas de la pantalla", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await expect(page.getByLabel("Lectura actual")).toHaveAttribute("inputmode", "none");
  const keys = page.getByRole("group", { name: "Teclas" });
  for (const key of ["1", "2", "6", "9"]) await keys.getByRole("button", { name: key }).click();
  await keys.getByRole("button", { name: "Borrar" }).click();
  await keys.getByRole("button", { name: "8" }).click();
  await expect(page.getByLabel("Lectura actual")).toHaveValue("1268");
  await save(page);
  await expect(page.getByText("18 m³ consumidos")).toBeVisible();
});
