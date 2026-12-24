import { createClient } from "./supabase";

export const apiUrl = process.env.NEXT_PUBLIC_API_URL!;

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`La API respondio ${status}`);
  }
}

export async function signOut(path = "/iniciar-sesion") {
  // La sesion local se borra primero; el aviso a Supabase no puede detener la salida mas de 3 segundos
  await Promise.race([
    createClient().auth.signOut({ scope: "local" }),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
  // Recargar la pagina borra de la memoria los datos de la sesion anterior
  window.location.replace(path);
}

export async function apiGet<T>(path: string): Promise<T> {
  const { data } = await createClient().auth.getSession();
  const response = await fetch(`${apiUrl}${path}`, {
    headers: { Authorization: `Bearer ${data.session?.access_token}` },
  });
  if (response.status === 401) await signOut("/iniciar-sesion?vencida");
  if (!response.ok) throw new ApiError(response.status);
  return response.json();
}
