"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { formatNumber, type HouseholdDetail } from "@/lib/households";
import type { Meter, MeterValues } from "@/lib/meters";
import { useDraft } from "@/lib/use-draft";
import { PageHeader } from "../../../../page-header";
import { LoadState } from "../../../load-state";
import { useHousehold } from "../../use-household";
import { MeterForm } from "../meter-form";

export function NewMeter({ number }: { number: string }) {
  const { data, isFetching, refetch, missing } = useHousehold(number);
  const isChange = Boolean(data?.meters.length);

  return (
    <>
      <PageHeader
        section="Viviendas"
        title={isChange ? "Cambiar contador" : "Registrar contador"}
        subtitle={data ? `Vivienda ${formatNumber(data.number)} · ${data.reference ?? data.holderName}` : ""}
        action={
          <Link href={`/viviendas/${number}`} transitionTypes={["volver"]} className="boton-hoja">
            ← Volver a la vivienda
          </Link>
        }
      />
      <div className="renglones flex-1 pb-8">
        {missing ? (
          <p role="alert" className="en-renglon">
            Esa vivienda no existe.
          </p>
        ) : !data ? (
          <LoadState failed={!isFetching} retry={refetch} />
        ) : (
          <DraftForm household={data} />
        )}
      </div>
    </>
  );
}

function DraftForm({ household }: { household: HouseholdDetail }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const draft = useDraft<MeterValues>(`contador-${household.number}`);
  // Si la pagina se recargo cuando ya estaba guardado, el contador en uso es este mismo
  const previous = household.meters.find(({ id }) => id !== draft.id);
  const path = `/viviendas/${household.number}`;

  async function save(values: MeterValues) {
    const body = { ...values, id: draft.id, replacesId: previous?.id ?? null };
    await api<Meter>(`/households/${household.number}/meters`, "POST", body);
    await queryClient.invalidateQueries({ queryKey: ["households"] });
    router.replace(`${path}/contador?guardado`);
  }

  return (
    <>
      <p className="en-renglon min-h-8 text-suave">
        {previous && `El contador ${previous.serial ?? "sin serie"} quedará en el historial.`}
      </p>
      <div className="max-w-240">
        <MeterForm
          initial={draft.values}
          previous={previous}
          cancelPath={path}
          submitLabel={previous ? "Guardar cambio" : "Guardar contador"}
          onDraft={draft.keep}
          save={save}
        />
      </div>
    </>
  );
}
