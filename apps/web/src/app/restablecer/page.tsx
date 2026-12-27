import type { Metadata } from "next";
import { connection } from "next/server";
import { AccessPage } from "../access-page";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Contraseña nueva · Agua Panalvia" };

export default async function ResetPage() {
  // La CSP necesita un nonce nuevo en cada visita
  await connection();
  return (
    <AccessPage title="Contraseña nueva">
      <ResetForm />
    </AccessPage>
  );
}
