import { expect, test } from "@playwright/test";
import { cleanUp, createUser, login, welcome } from "./helpers";

let userId: string;

test.beforeEach(async ({ page }) => {
  const user = await createUser({ encargado: true });
  userId = user.id;
  // 11 de la noche del 31 de diciembre en Guatemala, que en UTC ya es 2027
  await page.clock.setFixedTime("2027-01-01T05:00:00Z");
  await login(page, user);
  await expect(welcome(page)).toBeVisible();
});

test.afterEach(() => cleanUp(userId));

test("la fecha abre un calendario con los dias del agua", async ({ page }) => {
  await page.getByRole("button", { name: "Calendario, hoy es 31 dic 2026" }).press("Enter");
  const calendar = page.getByRole("dialog", { name: "diciembre de 2026" });
  await expect(calendar.locator("[aria-current=date]")).toContainText("31");
  await expect(calendar.getByRole("listitem")).toHaveCount(5);
  await expect(calendar.getByRole("link", { name: "Lectura y cobro de diciembre, día 31" })).toHaveAttribute(
    "href",
    /^https:\/\/calendar\.google\.com\/.*dates=20261231%2F20270101$/,
  );

  await page.getByRole("button", { name: "Mes siguiente" }).press("Enter");
  await expect(page.getByRole("dialog", { name: "enero de 2027" })).toContainText("Último día para pagar diciembre");
  await page.getByRole("button", { name: "Mes siguiente" }).press("Enter");
  await expect(page.getByRole("dialog", { name: "febrero de 2027" }).getByRole("listitem")).toHaveCount(5);
  await page.getByRole("button", { name: "Hoy", exact: true }).click();
  await expect(calendar).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(calendar).toBeHidden();
});

test("la fecha cambia sola a medianoche", async ({ page }) => {
  await page.clock.install({ time: "2027-01-01T05:59:30Z" });
  await page.reload();
  await expect(page.getByRole("button", { name: "Calendario, hoy es 31 dic 2026" })).toBeVisible();
  await page.clock.runFor(61_000);
  await expect(page.getByRole("button", { name: "Calendario, hoy es 1 ene 2027" })).toBeVisible();
});

test("la letra elegida cambia toda la aplicacion y se conserva al recargar", async ({ page }) => {
  const font = () => page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(await font()).toContain("Caveat");
  await page.getByRole("button", { name: "Letra" }).click();
  await expect(page.getByRole("radio", { name: "Cursiva" })).toBeChecked();
  await page.getByRole("radio", { name: "Arial" }).check();
  expect(await font()).toContain("Arial");
  await page.getByRole("button", { name: "Cerrar" }).click();

  await page.reload();
  await expect(welcome(page)).toBeVisible();
  expect(await font()).toContain("Arial");
  await page.getByRole("button", { name: "Letra" }).click();
  await expect(page.getByRole("radio", { name: "Arial" })).toBeChecked();
});

test("con cualquier letra las pantallas caben sin desplazarse", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 650 });
  for (const path of ["/", "/viviendas", "/viviendas/historial", "/viviendas/nueva"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/Cargando|Sin datos por ahora/)).toHaveCount(0);
    for (const letra of ["cursiva", "clara", "apuntes", "arial", "times"]) {
      const overflow = await page.evaluate(async (value) => {
        document.documentElement.dataset.letra = value;
        await document.fonts.ready;
        const { scrollHeight, scrollWidth, clientHeight, clientWidth } = document.documentElement;
        return [scrollHeight - clientHeight, scrollWidth - clientWidth];
      }, letra);
      expect(overflow, `${path} ${letra}`).toEqual([0, 0]);
    }
  }
});
