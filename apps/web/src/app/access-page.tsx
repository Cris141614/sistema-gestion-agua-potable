import type { ReactNode } from "react";
import { isTestVersion } from "@/lib/test-version";

export function AccessPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="acceso min-h-dvh bg-fondo">
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 px-4 py-2">
        <div className="flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- next/image agrega estilos que la CSP bloquea */}
          <img src="/icon.png" alt="" width={60} height={60} />
          <h1 className="mt-1 text-4xl leading-12 font-bold text-titulo">{title}</h1>
          <p className="text-suave">
            {isTestVersion ? "Versión de prueba: usa solo datos inventados" : "Gestión comunitaria de agua potable"}
          </p>
        </div>
        {children}
      </div>
    </main>
  );
}
