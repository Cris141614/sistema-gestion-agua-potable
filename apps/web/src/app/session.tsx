"use client";

import { useQuery } from "@tanstack/react-query";
import { ApiError, apiGet, signOut } from "@/lib/api";

export function Session() {
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["me"],
    queryFn: () => apiGet<{ displayName: string }>("/me"),
    retry: false,
    networkMode: "always",
  });
  const status = error instanceof ApiError ? error.status : undefined;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 p-6">
      <h1 className="font-title text-4xl font-bold text-titulo">Agua Panalvia</h1>
      {isFetching || status === 401 ? (
        <p role="status">Cargando...</p>
      ) : status === 403 ? (
        <p role="alert">Tu cuenta no tiene permiso para usar el sistema. Habla con el responsable técnico.</p>
      ) : error ? (
        <>
          <p role="alert">No se pudo conectar con el sistema. Revisa tu Internet y prueba de nuevo.</p>
          <button onClick={() => refetch()} className="boton bg-accion text-en-accion">
            Probar de nuevo
          </button>
        </>
      ) : (
        <p role="status">Sesión iniciada: {data?.displayName}</p>
      )}
      <button onClick={() => signOut()} className="boton text-accion">
        Salir
      </button>
    </main>
  );
}
