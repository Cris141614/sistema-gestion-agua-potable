import { createClient } from "./supabase";

export const apiUrl = process.env.NEXT_PUBLIC_API_URL!;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`La API respondio ${status}`);
  }
}

export async function signOut(path = "/iniciar-sesion") {
  // Borra los datos a medio escribir para que no los vea la siguiente persona
  try {
    sessionStorage.clear();
  } catch {
    // Un fallo del almacenamiento no debe impedir la salida
  }
  // La sesion local se borra primero; el aviso a Supabase no puede detener la salida mas de 3 segundos
  await Promise.race([
    createClient().auth.signOut({ scope: "local" }),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
  // Recargar la pagina borra de la memoria los datos de la sesion anterior
  window.location.replace(path);
}

export async function api<T>(path: string, method = "GET", body?: object): Promise<T> {
  const { data } = await createClient().auth.getSession();
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${data.session?.access_token}`,
      ...(body && { "Content-Type": "application/json" }),
    },
    body: body && JSON.stringify(body),
  });
  if (response.status === 401) await signOut("/iniciar-sesion?vencida");
  if (!response.ok) throw new ApiError(response.status, await response.json().catch(() => null));
  return response.json();
}
