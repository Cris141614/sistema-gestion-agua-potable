import { AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { LoginForm } from "./login-form";

const { signInWithPassword, replace } = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  replace: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/lib/supabase", () => ({ createClient: () => ({ auth: { signInWithPassword } }) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function submit(email = "encargado@example.com", password = "corta") {
  render(<LoginForm expired={false} />);
  fireEvent.change(screen.getByLabelText("Correo"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: password } });
  fireEvent.submit(screen.getByRole("button", { name: "Entrar" }));
}

test.each([
  [new AuthApiError("", 400, "invalid_credentials"), "El correo o la contraseña no son correctos."],
  [new AuthApiError("", 429, "over_request_rate_limit"), /demasiados intentos/],
  [new AuthRetryableFetchError("", 0), /No hay conexión/],
  [new AuthApiError("", 500, "unexpected_failure"), "No se pudo iniciar sesión. Prueba de nuevo."],
])("explica el error %#", async (error, message) => {
  signInWithPassword.mockResolvedValue({ error });
  submit();
  expect(await screen.findByText(message)).toBeDefined();
  expect(replace).not.toHaveBeenCalled();
});

test("avisa cuando la sesion vencio", () => {
  render(<LoginForm expired />);
  expect(screen.getByRole("alert").textContent).toBe("Tu sesión terminó. Entra de nuevo.");
});

test.each([
  ["", "Escribe tu correo."],
  ["encargado", "Al correo le falta la arroba (@)."],
  ["encargado@example", "El correo está incompleto. Debe ser como nombre@gmail.com."],
])("explica que le falta al correo '%s'", async (email, message) => {
  submit(email);
  expect(await screen.findByText(message)).toBeDefined();
  expect(signInWithPassword).not.toHaveBeenCalled();
});

test("pide la contrasena si esta vacia", async () => {
  submit(undefined, "");
  expect(await screen.findByText("Escribe tu contraseña.")).toBeDefined();
  expect(signInWithPassword).not.toHaveBeenCalled();
});

test("el ojo muestra y oculta la contrasena", () => {
  render(<LoginForm expired={false} />);
  const password = screen.getByLabelText<HTMLInputElement>("Contraseña");
  fireEvent.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
  expect(password.type).toBe("text");
  fireEvent.click(screen.getByRole("button", { name: "Ocultar contraseña" }));
  expect(password.type).toBe("password");
});

test.each([
  ["a", "Débil", 4],
  ["Agua$1", "Débil", 1],
  ["aguaagua1$", "Media", 2],
  ["aguaaguaagua", "Débil", 3],
  ["Agua$Ejemplo12", "Fuerte", 0],
  ["Aa1$" + "\u{1F600}".repeat(4), "Media", 1],
])("dice el nivel de '%s' y cuantas reglas faltan", (password, level, missing) => {
  render(<LoginForm expired={false} />);
  expect(screen.queryByText("Falta")).toBeNull();
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: password } });
  expect(screen.getByRole("status").textContent).toBe(`Seguridad: ${level}`);
  expect(screen.queryAllByText("Falta")).toHaveLength(missing);
});
