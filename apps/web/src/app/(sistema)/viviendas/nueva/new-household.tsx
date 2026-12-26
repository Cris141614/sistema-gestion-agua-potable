"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { Household, HouseholdValues } from "@/lib/households";
import { PageHeader } from "../../page-header";
import { HouseholdForm } from "../household-form";

export function NewHousehold() {
  const router = useRouter();

  async function save(values: HouseholdValues) {
    const { number } = await api<Household>("/households", "POST", values);
    router.replace(`/viviendas/${number}?nueva`);
  }

  return (
    <>
      <PageHeader
        section="Viviendas"
        title="Nueva vivienda"
        subtitle="El sistema le pone el número al guardarla."
        action={
          <Link href="/viviendas" transitionTypes={["volver"]} className="boton-hoja">
            ← Volver a la lista
          </Link>
        }
      />
      <div className="renglones flex-1 pt-8 pb-8">
        <div className="max-w-240">
          <HouseholdForm
            failedMessage="No se pudo confirmar. Antes de guardar otra vez, revisa la lista por si la vivienda ya quedó registrada."
            save={save}
          />
        </div>
      </div>
    </>
  );
}
