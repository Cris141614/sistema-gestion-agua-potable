import type { Metadata } from "next";
import { AccessPage } from "../access-page";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Iniciar sesión · Agua Panalvia" };

export default async function LoginPage({ searchParams }: PageProps<"/iniciar-sesion">) {
  const { vencida, cambiada } = await searchParams;
  return (
    <AccessPage title="Agua Panalvia">
      {cambiada !== undefined && (
        <p role="status" className="rounded-2xl bg-hoja p-4 text-center font-medium text-exito">
          Tu contraseña cambió. Entra con la nueva.
        </p>
      )}
      <LoginForm expired={vencida !== undefined} />
    </AccessPage>
  );
}
