import { randomUUID } from "node:crypto";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { admin, check, cleanUp, createUser, login, openHistory, welcome } from "./helpers";

let userId: string;

test.beforeEach(async ({ page }) => {
  const user = await createUser({ encargado: true });
  userId = user.id;
  await login(page, user);
  await expect(welcome(page)).toBeVisible();
});

test.afterEach(() => cleanUp(userId));

async function create(page: Page, reference: string) {
  await page.goto("/viviendas/nueva");
  await page.getByLabel("Titular").fill("Ana Lopez");
  await page.getByLabel("Nombre o referencia").fill(reference);
  await page.getByRole("button", { name: "Guardar vivienda" }).click();
  await expect(page.getByText(/Vivienda guardada con el número \d+/)).toBeVisible();
}

test("el encargado registra, busca, edita y desactiva una vivienda", async ({ page }) => {
  const reference = `Casa ${randomUUID()}`;
  await page.getByRole("link", { name: "Viviendas", exact: true }).click();
  await page.getByRole("link", { name: "Nueva vivienda" }).click();
  await expect(page).toHaveURL("/viviendas/nueva");
  await create(page, reference);
  const title = await page.getByRole("heading", { level: 1 }).textContent();

  await page.getByLabel("Titular").fill("Luis Solis");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title!);

  await page.getByRole("button", { name: "Desactivar vivienda" }).click();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await page.getByRole("button", { name: "Desactivar vivienda" }).click();
  await page.getByRole("button", { name: "Sí, desactivar" }).click();
  await expect(page.getByText("La vivienda está inactiva.")).toBeVisible();
  await openHistory(page);
  await expect(page.getByRole("button", { name: "Vivienda desactivada" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Titular: antes Ana Lopez, ahora Luis Solis" })).toBeVisible();

  await page.getByRole("link", { name: "Volver a la lista" }).click();
  await page.getByLabel("Buscar vivienda").fill(reference);
  await page.getByLabel("Estado").selectOption("active");
  await expect(page.getByText("Ninguna vivienda coincide.")).toBeVisible();
  await page.getByLabel("Estado").selectOption("inactive");
  await page.getByRole("link", { name: reference }).click();
  await page.getByRole("button", { name: "Activar vivienda" }).click();
  await page.getByRole("button", { name: "Sí, activar" }).click();
  await expect(page.getByText("La vivienda está activa.")).toBeVisible();
});

test("el formulario explica el error debajo del campo y no guarda", async ({ page }) => {
  let sent = false;
  page.on("request", (request) => (sent ||= request.method() === "POST" && request.url().endsWith("/households")));
  await page.goto("/viviendas/nueva");
  await page.getByLabel("Titular").fill("Al");
  await page.getByLabel("Teléfono").fill("5555");
  await page.getByRole("button", { name: "Guardar vivienda" }).click();
  await expect(page.getByLabel("Titular")).toHaveAccessibleDescription(/El nombre es muy corto/);
  await expect(page.getByLabel("Teléfono")).toHaveAccessibleDescription(/El teléfono debe tener 8 números/);
  expect(sent).toBe(false);
});

test("sin conexion avisa y conserva lo escrito", async ({ page }) => {
  await page.goto("/viviendas/nueva");
  await page.getByLabel("Titular").fill("Ana Lopez");
  await page.route("**/households", (route) => route.abort());
  await page.getByRole("button", { name: "Guardar vivienda" }).click();
  await expect(page.getByText("No se pudo confirmar.")).toBeVisible();
  await expect(page.getByLabel("Titular")).toHaveValue("Ana Lopez");

  await page.goto("/viviendas");
  await expect(page.getByText("No se pudo cargar.")).toBeVisible();
  await page.unroute("**/households");
  await page.getByRole("button", { name: "Probar de nuevo" }).click();
  await expect(page.getByLabel("Buscar vivienda")).toBeVisible();
});

test("recargar con F5 mientras guarda no duplica la vivienda", async ({ page }) => {
  const reference = `Casa ${randomUUID()}`;
  const count = async () => {
    const { data } = await admin.from("households").select("id").eq("reference", reference).then(check);
    return data!.length;
  };
  await page.goto("/viviendas/nueva");
  await page.getByLabel("Titular").fill("Ana Lopez");
  await page.getByLabel("Nombre o referencia").fill(reference);
  // La API guarda, pero la respuesta nunca llega a la pagina
  await page.route("**/households", async (route) => {
    if (route.request().method() === "POST") await route.fetch();
    else await route.continue();
  });
  await page.getByRole("button", { name: "Guardar vivienda" }).click();
  await expect.poll(count).toBe(1);
  await page.reload();
  await page.unroute("**/households");
  await expect(page.getByLabel("Titular")).toHaveValue("Ana Lopez");
  await expect(page.getByLabel("Nombre o referencia")).toHaveValue(reference);

  await page.getByLabel("Titular").fill("Luis Solis");
  await page.getByRole("button", { name: "Guardar vivienda" }).click();
  await expect(page.getByText("Esta vivienda ya se había guardado con otros datos.")).toBeVisible();
  await page.getByLabel("Titular").fill("Ana Lopez");
  await page.getByRole("button", { name: "Guardar vivienda" }).click();
  await expect(page.getByText(/Vivienda guardada con el número \d+/)).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Titular")).toHaveValue("Ana Lopez");
  await expect(page.getByText(/Vivienda guardada con el número/)).toBeHidden();
  expect(await count()).toBe(1);
});

test("salir del formulario descarta lo escrito", async ({ page }) => {
  await page.goto("/viviendas/nueva");
  await page.getByLabel("Titular").fill("Ana Lopez");
  await page.getByRole("link", { name: "Cancelar" }).click();
  await page.getByRole("link", { name: "Nueva vivienda" }).click();
  await expect(page.getByLabel("Titular")).toHaveValue("");
});

test("muestra el estado guardado aunque la ficha no se pueda actualizar", async ({ page }) => {
  await create(page, `Casa ${randomUUID()}`);
  await page.route("**/households/*", (route) => (route.request().method() === "GET" ? route.abort() : route.continue()));
  await page.getByRole("button", { name: "Desactivar vivienda" }).click();
  await page.getByRole("button", { name: "Sí, desactivar" }).click();
  await expect(page.getByRole("button", { name: "Activar vivienda", exact: true })).toBeVisible();
  await expect(page.getByText("No se pudo cargar.")).toBeVisible();
  await page.unroute("**/households/*");
  await page.getByRole("button", { name: "Probar de nuevo" }).click();
  await expect(page.getByText("No se pudo cargar.")).toBeHidden();
});

test("el tema elegido se conserva al recargar", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  const html = page.locator("html");
  await expect(html).toHaveCSS("color-scheme", "light dark");
  await page.getByRole("button", { name: "Tema oscuro" }).click();
  await expect(html).toHaveCSS("color-scheme", "dark");
  const response = await page.reload();
  expect(await response!.text()).toContain('data-tema="oscuro"');
  await page.getByRole("button", { name: "Tema claro" }).click();
  await expect(html).toHaveCSS("color-scheme", "light");
});

test("en una computadora pequena las pantallas caben sin desplazarse", async ({ page }) => {
  await create(page, `Casa ${randomUUID()}`);
  await page.setViewportSize({ width: 1366, height: 650 });
  const number = new URL(page.url()).pathname;
  for (const path of ["/", "/viviendas", "/viviendas/nueva", "/viviendas/historial", number, `${number}/historial`, `${number}/contador/nuevo`]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Cargando...")).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBe(0);
  }
});

test("una vivienda que no existe lo dice", async ({ page }) => {
  for (const number of ["2147483647", "abc"]) {
    await page.goto(`/viviendas/${number}`);
    await expect(page.getByText("Esa vivienda no existe.")).toBeVisible();
  }
});

test("en el telefono se llega a Viviendas y se sale desde Mas", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Más" }).click();
  await page.getByRole("link", { name: "Viviendas", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Nuestras viviendas" })).toBeVisible();

  await page.setViewportSize({ width: 844, height: 390 });
  await page.getByRole("button", { name: "Más" }).click();
  await page.getByRole("link", { name: "Viviendas", exact: true }).click();
  await page.evaluate(() => {
    Storage.prototype.clear = () => {
      throw new Error("almacenamiento bloqueado");
    };
  });
  await page.getByRole("button", { name: "Más" }).click();
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL("/iniciar-sesion");
});

test("los textos largos no descuadran la lista ni la ficha", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 650 });
  const reference = `Casa ${randomUUID()} ${"r".repeat(150)}`;
  const overflow = () =>
    page.evaluate(() => {
      const { scrollWidth, clientWidth, scrollHeight, clientHeight } = document.documentElement;
      return [scrollWidth - clientWidth, scrollHeight - clientHeight];
    });
  await create(page, reference);
  await page.getByLabel("Nota nueva").fill("Nota larga de prueba con muchas palabras. ".repeat(6).slice(0, 250));
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  expect(await overflow()).toEqual([0, 0]);

  await page.getByRole("link", { name: "Volver a la lista" }).click();
  await page.getByLabel("Buscar vivienda").fill(reference);
  await expect(page.getByText("Mostrando 1–1 de 1 vivienda")).toBeVisible();
  expect(await overflow()).toEqual([0, 0]);
});

test("la nota se pega al guardar, y se puede reemplazar, editar y quitar", async ({ page }) => {
  await create(page, `Casa ${randomUUID()}`);
  const field = page.getByLabel("Nota nueva");
  const save = async () => {
    const saved = page.waitForResponse((response) => response.request().method() === "PATCH" && response.ok());
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await saved;
    await expect(field).toHaveValue("");
  };
  await field.fill("Tiene dos perros");
  await save();
  await expect(page.getByText("Tiene dos perros")).toBeVisible();

  // Mientras guarda no se puede escribir, para no perder nada
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/households/*", async (route) => {
    if (route.request().method() === "PATCH") await held;
    await route.continue();
  });
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(field).toBeDisabled();
  release();
  await expect(field).toBeEnabled();
  await page.unroute("**/households/*");

  // Guardar otro dato con el campo vacio conserva la nota
  await page.getByLabel("Titular").fill("Luis Solis");
  await save();
  await page.reload();
  await expect(page.getByLabel("Titular")).toHaveValue("Luis Solis");
  await expect(page.getByText("Tiene dos perros")).toBeVisible();

  await field.fill("Llegar por la tarde");
  await save();
  await expect(page.getByText("Tiene dos perros")).toBeHidden();

  await page.getByLabel("Titular").fill("Ana Lopez");
  await page.getByRole("button", { name: "Editar nota" }).click();
  await expect(field).toHaveValue("Llegar por la tarde");
  await expect(page.getByLabel("Titular")).toHaveValue("Ana Lopez");
  await field.fill("Llegar por la noche");
  await save();

  await page.getByRole("button", { name: "Quitar nota" }).click();
  await expect(page.getByText("Nota quitada. Queda en el historial.")).toBeVisible();
  await expect(page.getByText("Llegar por la noche")).toBeHidden();
  await openHistory(page);
  await expect(page.getByText("Notas: antes Llegar por la noche, ahora vacío")).toBeVisible();
});

test("los campos se topan en su limite y no admiten lo que no se espera", async ({ page, context }) => {
  await page.goto("/viviendas/nueva");
  const holder = page.getByLabel("Titular");
  await holder.pressSequentially("Ana 2Lopez");
  await expect(holder).toHaveValue("Ana Lopez");
  await holder.press("Home");
  await holder.pressSequentially("7San ");
  await expect(holder).toHaveValue("San Ana Lopez");

  const phone = page.getByLabel("Teléfono");
  await phone.pressSequentially("5a");
  await expect(phone).toHaveAccessibleDescription(/El teléfono solo lleva números/);
  await phone.pressSequentially("5550000999");
  await expect(phone).toHaveValue("55550000");
  // Una cifra de mas no borra las que ya estaban
  await phone.press("Home");
  await phone.pressSequentially("9");
  await expect(phone).toHaveValue("55550000");

  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const paste = async (field: Locator, text: string) => {
    await page.evaluate((value) => navigator.clipboard.writeText(value), text);
    await field.press("ControlOrMeta+a");
    await field.press("ControlOrMeta+v");
  };
  await paste(phone, "4444-0000");
  await expect(phone).toHaveValue("44440000");
  await expect(phone).toHaveAccessibleDescription(/solo lleva números/);
  await expect(phone).not.toHaveAccessibleDescription(/se recortó/);
  await paste(phone, "3333-0000-999");
  await expect(phone).toHaveValue("33330000");
  await expect(phone).toHaveAccessibleDescription(/solo lleva números.*se recortó/);
  // Con la tilde aparte son 101 caracteres, pero el nombre tiene 100
  await paste(holder, `Jose\u0301 ${"a".repeat(95)}`);
  await expect(holder).toHaveValue(`José ${"a".repeat(95)}`);

  const sector = page.getByLabel("Sector");
  await sector.fill("a".repeat(59));
  await sector.pressSequentially("bcd");
  await expect(sector).toHaveValue(`${"a".repeat(59)}b`);
  await expect(sector).toHaveAccessibleDescription(/Llegaste al máximo de 60 letras/);

  const notes = page.getByLabel("Notas");
  await expect(notes).toHaveAccessibleDescription(/0 de 250 letras/);
  await paste(notes, "x".repeat(300));
  await expect(notes).toHaveValue("x".repeat(250));
  await expect(notes).toHaveAccessibleDescription(/Lo que pegaste se recortó/);
  await notes.press("Backspace");
  await expect(notes).toHaveAccessibleDescription(/249 de 250 letras/);
});

test("una nota anterior mas larga que el limite se puede abrir y acortar", async ({ page }) => {
  const reference = `Casa ${randomUUID()}`;
  await create(page, reference);
  await admin.from("households").update({ notes: "y".repeat(300) }).eq("reference", reference).then(check);
  await page.reload();
  await page.getByRole("button", { name: "Editar nota" }).click();
  const field = page.getByLabel("Nota nueva");
  await expect(field).toHaveValue("y".repeat(300));
  await field.press("End");
  await field.press("Backspace");
  await expect(field).toHaveValue("y".repeat(299));
  await field.fill("Nota corta");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Nota corta")).toBeVisible();
});
