import { expect, test } from "@playwright/test";
import { enter, welcome } from "./helpers";

test("la aplicacion se puede instalar sin haber iniciado sesion", async ({ page, request }) => {
  await page.goto("/iniciar-sesion");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const response = await request.get(href!, { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  const { icons } = await response.json();
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
  for (const src of [...icons.map((icon: { src: string }) => icon.src), apple]) {
    const icon = await request.get(src, { maxRedirects: 0 });
    expect(icon.headers()["content-type"], src).toBe("image/png");
  }
});

test("el aviso de version de prueba se ve antes y despues de entrar", async ({ page }) => {
  await page.goto("/iniciar-sesion");
  await expect(page.getByText("Versión de prueba: usa solo datos inventados")).toBeVisible();
  await enter(page);
  await expect(page.getByText("Versión de prueba").filter({ visible: true })).toBeVisible();
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(page.getByText("Versión de prueba").filter({ visible: true })).toBeVisible();
});

test("si el servidor tarda en despertar, la pantalla lo explica y despues entra", async ({ page }) => {
  await enter(page);
  await page.clock.install();
  let wakeUp = () => {};
  const awake = new Promise<void>((resolve) => (wakeUp = resolve));
  await page.route("**/me", async (route) => {
    await awake;
    await route.continue();
  });
  await page.reload();
  await expect(page.getByText("Cargando...")).toBeVisible();
  await page.clock.fastForward(5000);
  await expect(page.getByText("El sistema está despertando. Puede tardar un minuto.")).toBeVisible();
  wakeUp();
  await expect(welcome(page)).toBeVisible();
});
