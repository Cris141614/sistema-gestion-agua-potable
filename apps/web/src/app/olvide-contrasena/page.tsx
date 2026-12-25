import type { Metadata } from "next";
import { connection } from "next/server";
import { AccessPage } from "../access-page";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Olvidé mi contraseña · Agua Panalvia" };

export default async function ForgotPage() {
  // La CSP necesita un nonce nuevo en cada visita
  await connection();
  return (
    <AccessPage title="Olvidé mi contraseña">
      <ForgotForm />
    </AccessPage>
  );
}
