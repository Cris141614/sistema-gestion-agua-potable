"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ApiError, api } from "@/lib/api";
import { formatNumber, type Household, type HouseholdValues } from "@/lib/households";
import { PageHeader } from "../../page-header";
import { HouseholdForm } from "../household-form";

interface Draft {
  id: string;
  values?: HouseholdValues;
}

const key = "vivienda-nueva";
const store = (draft: Draft) => sessionStorage.setItem(key, JSON.stringify(draft));

function failedMessage(error: unknown) {
  if (!(error instanceof ApiError && error.status === 409)) {
    return "No se pudo confirmar. Prueba de nuevo: si ya quedó guardada, no se duplica.";
  }
  const { number } = error.body as { number: number };
  return (
    <>
      Esta vivienda ya se había guardado con otros datos.{" "}
      <Link href={`/viviendas/${number}`} className="underline">
        Abre la vivienda {formatNumber(number)}
      </Link>{" "}
      para corregirla.
    </>
  );
}

function DraftForm() {
  const router = useRouter();
  const [draft] = useState<Draft>(() => {
    const stored = sessionStorage.getItem(key);
    return stored ? JSON.parse(stored) : { id: crypto.randomUUID() };
  });

  // Recargar conserva el borrador y su id; salir de la pagina lo borra
  useEffect(() => {
    store(draft);
    return () => sessionStorage.removeItem(key);
  }, [draft]);

  async function save(values: HouseholdValues) {
    const { number } = await api<Household>("/households", "POST", { ...values, id: draft.id });
    router.replace(`/viviendas/${number}?nueva`);
  }

  return (
    <HouseholdForm
      draft={draft.values}
      onDraft={(values) => store({ id: draft.id, values })}
      failedMessage={failedMessage}
      save={save}
    />
  );
}

export function NewHousehold() {
  // El borrador solo existe en el navegador, asi que el servidor no dibuja el formulario
  const inBrowser = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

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
        <div className="max-w-240">{inBrowser && <DraftForm />}</div>
      </div>
    </>
  );
}
