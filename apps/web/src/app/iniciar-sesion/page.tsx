import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Iniciar sesión · Agua Panalvia" };

export default async function LoginPage({ searchParams }: PageProps<"/iniciar-sesion">) {
  const { vencida } = await searchParams;
  return (
    <main className="acceso min-h-dvh bg-fondo">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
        <div className="flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- next/image agrega estilos que la CSP bloquea */}
          <img src="/icon.png" alt="" width={112} height={112} />
          <h1 className="mt-3 font-title text-4xl font-bold text-titulo">Agua Panalvia</h1>
          <p className="text-suave">Gestión comunitaria de agua potable</p>
        </div>
        <LoginForm expired={vencida !== undefined} />
      </div>
    </main>
  );
}
