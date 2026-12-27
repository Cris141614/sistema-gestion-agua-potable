"use client";

import { useQuery } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useId, useState, ViewTransition } from "react";
import { ApiError, api, signOut } from "@/lib/api";
import { isTestVersion } from "@/lib/test-version";
import { AccountMenu } from "./account-menu";
import { BottomNav } from "./bottom-nav";
import { HeaderTools } from "./header-tools";
import { initials } from "./initials";
import { Sidebar } from "./sidebar";

// El servidor gratuito se duerme sin uso y tarda cerca de un minuto en responder
function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, []);
  return <p role="status">{slow ? "El sistema está despertando. Puede tardar un minuto." : "Cargando..."}</p>;
}

export function Shell({ children }: { children: ReactNode }) {
  const menuId = useId();
  const pathname = usePathname();
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["me"],
    queryFn: () => api<{ displayName: string }>("/me"),
  });
  const status = error instanceof ApiError ? error.status : undefined;

  // Un corte de Internet no debe borrar lo que el encargado esta escribiendo
  if (data && status !== 401 && status !== 403) {
    return (
      <div className="min-h-dvh lg:flex lg:gap-3 lg:p-3">
        <Sidebar name={data.displayName} initials={initials(data.displayName)} menuId={menuId} />
        {isTestVersion && (
          <p className="bg-sol text-center text-xs leading-5 font-bold text-[#04384f] lg:hidden">Versión de prueba</p>
        )}
        <header className="flex items-center gap-2 bg-campo px-4 py-2 lg:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- next/image agrega estilos que la CSP bloquea */}
          <img src="/icon.png" alt="" width={36} height={36} />
          <span className="flex-1 text-xl leading-6 font-bold text-titulo">Agua Panalvia</span>
          <HeaderTools />
        </header>
        <div className="relative min-w-0 flex-1 pb-17 lg:pt-2.5 lg:pb-2">
          <ViewTransition
            key={pathname}
            enter={{ volver: "hoja-entra", default: "hoja-quieta" }}
            exit={{ volver: "hoja-quieta", default: "hoja-sale" }}
            default="none"
          >
            <main className="hoja relative flex min-h-[calc(100dvh-136px)] flex-col pt-4 pr-5 pl-7 lg:libreta lg:min-h-[calc(100dvh-44px)] lg:px-8.5">
              {children}
              <p className="absolute right-8.5 bottom-1.5 hidden text-xs text-suave lg:block">
                Agua Panalvia · Hecho para nuestra comunidad
              </p>
            </main>
          </ViewTransition>
          <div aria-hidden className="argollas absolute inset-x-14 top-0 hidden justify-between lg:flex">
            {Array.from({ length: 26 }, (_, ring) => (
              <span key={ring} className="h-5.5 w-1.5 rounded-full bg-argolla" />
            ))}
          </div>
        </div>
        <BottomNav menuId={menuId} />
        <AccountMenu id={menuId} name={data.displayName} />
      </div>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 p-6">
      <h1 className="text-4xl font-bold text-titulo">Agua Panalvia</h1>
      {isFetching || status === 401 ? (
        <Loading />
      ) : status === 403 ? (
        <p role="alert">Tu cuenta no tiene permiso para usar el sistema. Habla con el responsable técnico.</p>
      ) : (
        <>
          <p role="alert">No se pudo conectar con el sistema. Revisa tu Internet y prueba de nuevo.</p>
          <button onClick={() => refetch()} className="boton bg-accion text-en-accion">
            Probar de nuevo
          </button>
        </>
      )}
      <button onClick={() => signOut()} className="boton text-accion">
        Salir
      </button>
    </main>
  );
}
