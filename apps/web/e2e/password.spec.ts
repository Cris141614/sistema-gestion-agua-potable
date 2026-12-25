import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { createUser, login, welcome } from "./helpers";

const sentMessage = "Si ese correo tiene una cuenta, te llegará un enlace";

async function requestLink(page: Page, email: string) {
  await page.goto("/iniciar-sesion");
  await page.getByRole("link", { name: "Olvidé mi contraseña" }).click();
  await expect(page).toHaveURL("/olvide-contrasena");
  await page.getByLabel("Correo").fill(email);
  await page.getByRole("button", { name: "Enviar enlace" }).click();
  await expect(page.getByText(sentMessage)).toBeVisible();
}

async function mailpit(path: string) {
  return (await fetch(`${process.env.MAILPIT_URL}/api/v1/${path}`)).json();
}

async function findMessages(email: string) {
  return (await mailpit(`search?query=${encodeURIComponent(`to:${email}`)}`)).messages as { ID: string }[];
}

async function openLink(page: Page, email: string) {
  await expect.poll(async () => (await findMessages(email)).length).toBe(1);
  const { HTML } = await mailpit(`message/${(await findMessages(email))[0].ID}`);
  const link = new URL(HTML.match(/href="([^"]+)"/)[1]);
  await page.goto(`${link.pathname}${link.hash}`);
}

async function savePassword(page: Page, password: string, repeated = password) {
  await page.getByLabel("Contraseña nueva", { exact: true }).fill(password);
  await page.getByLabel("Repite la contraseña").fill(repeated);
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
}

test("el encargado cambia su contrasena y se cierran las demas sesiones", async ({ page, browser }) => {
  const user = await createUser({ encargado: true });
  const password = `Bb2#${randomUUID()}`;
  const otherDevice = await browser.newPage();
  await login(otherDevice, user);
  await expect(welcome(otherDevice)).toBeVisible();

  await requestLink(page, user.email);
  const phone = await browser.newPage();
  await openLink(phone, user.email);
  await savePassword(phone, password);
  await expect(phone.getByText("Tu contraseña cambió. Entra con la nueva.")).toBeVisible();

  await otherDevice.reload();
  await expect(otherDevice.getByText("Tu sesión terminó. Entra de nuevo.")).toBeVisible();

  await login(page, user);
  await expect(page.getByText("El correo o la contraseña no son correctos.")).toBeVisible();
  await login(page, { ...user, password });
  await expect(welcome(page)).toBeVisible();

  await openLink(phone, user.email);
  await savePassword(phone, `Cc3#${randomUUID()}`);
  await expect(phone.getByText("El enlace venció o ya se usó. Pide otro.")).toBeVisible();
});

test("no guarda una contrasena debil, distinta en los dos campos o igual a la actual", async ({ page }) => {
  const user = await createUser({ encargado: true });
  await requestLink(page, user.email);
  await openLink(page, user.email);

  await page.getByLabel("Contraseña nueva", { exact: true }).fill("Agua$1");
  await expect(page.getByRole("button", { name: "Guardar contraseña" })).toBeDisabled();
  await savePassword(page, "Agua$Ejemplo12", "Agua$Ejemplo13");
  await expect(page.getByText("Las contraseñas no son iguales.")).toBeVisible();
  await savePassword(page, user.password);
  await expect(page.getByText("Esa es tu contraseña actual. Escribe una distinta.")).toBeVisible();
  await savePassword(page, "Agua$Ejemplo12");
  await expect(page.getByText("Tu contraseña cambió. Entra con la nueva.")).toBeVisible();
});

test("un correo sin cuenta ve el mismo mensaje y no recibe nada", async ({ page }) => {
  const email = `${randomUUID()}@example.com`;
  await requestLink(page, email);
  expect(await findMessages(email)).toHaveLength(0);
});

test("si falla el envio no revela que la cuenta existe, y sin conexion avisa", async ({ page }) => {
  await page.route("**/auth/v1/recover*", (route) =>
    route.fulfill({ status: 500, json: { error_code: "unexpected_failure", msg: "Error sending recovery email" } }),
  );
  await requestLink(page, "encargado@example.com");

  await page.unroute("**/auth/v1/recover*");
  await page.route("**/auth/v1/recover*", (route) => route.abort());
  await page.goto("/olvide-contrasena");
  await page.getByLabel("Correo").fill("encargado@example.com");
  await page.getByRole("button", { name: "Enviar enlace" }).click();
  await expect(page.getByText("No hay conexión. Revisa tu Internet y prueba de nuevo.")).toBeVisible();
});
