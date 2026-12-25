import { type AuthError, isAuthRetryableFetchError } from "@supabase/supabase-js";
import { z } from "zod";

export const emailSchema = z
  .string()
  .min(1, { error: "Escribe tu correo.", abort: true })
  .includes("@", { error: "Al correo le falta la arroba (@).", abort: true })
  .pipe(z.email("El correo está incompleto. Debe ser como nombre@gmail.com."));

const messages: Record<string, string> = {
  invalid_credentials: "El correo o la contraseña no son correctos.",
  otp_expired: "El enlace venció o ya se usó. Pide otro.",
  same_password: "Esa es tu contraseña actual. Escribe una distinta.",
  weak_password: "La contraseña no cumple las reglas.",
};

export function messageFor(error: AuthError) {
  if (error.code && messages[error.code]) return messages[error.code];
  if (error.status === 429) return "Hubo demasiados intentos. Espera unos minutos y prueba de nuevo.";
  if (isAuthRetryableFetchError(error)) return "No hay conexión. Revisa tu Internet y prueba de nuevo.";
  return "No se pudo completar. Prueba de nuevo.";
}
