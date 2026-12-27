"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { formatNumber, type HouseholdDetail } from "@/lib/households";
import { type Meter, meterData, type MeterValues } from "@/lib/meters";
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
  // Al recargar se conserva el contador que la persona vio en uso, aunque ya se haya cambiado
  const { draft, keep } = useDraft<{ replacesId: string | null; values?: MeterValues }>(`contador-${household.number}`, {
    replacesId: household.meters[0]?.id ?? null,
  });
  const previous = household.meters.find(({ id }) => id === draft.replacesId);
  const path = `/viviendas/${household.number}`;

  async function save(values: MeterValues) {
    const body = {
      ...meterData(values),
      id: draft.id,
      replacesId: draft.replacesId,
      ...(previous && {
        finalReading: values.unreadable ? null : Number(values.finalReading),
        initialReading: Number(values.initialReading),
      }),
    };
    await api<Meter>(`/households/${household.number}/meters`, "POST", body);
    // Vuelve a pedir todo, porque el cambio tambien aparece en el historial
    await queryClient.invalidateQueries();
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
          isChange={Boolean(previous)}
          cancelPath={path}
          submitLabel={previous ? "Guardar cambio" : "Guardar contador"}
          onDraft={(values) => keep({ values })}
          save={save}
        />
      </div>
    </>
  );
}
