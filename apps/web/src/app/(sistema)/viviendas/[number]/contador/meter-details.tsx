"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatNumber, type HouseholdDetail } from "@/lib/households";
import { formatDate, type Meter, meterData, type MeterValues } from "@/lib/meters";
import { PageHeader } from "../../../page-header";
import { LoadState } from "../../load-state";
import { useHousehold } from "../use-household";
import { MeterForm } from "./meter-form";

export function MeterDetails({ number, isNew }: { number: string; isNew: boolean }) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState(isNew ? "Contador guardado." : "");
  const { data, isFetching, refetch, missing } = useHousehold(number);
  const [meter, ...previous] = data?.meters ?? [];
  const path = `/viviendas/${number}`;

  // Al recargar la pagina, el aviso de contador guardado ya no se repite
  useEffect(() => {
    if (isNew) window.history.replaceState(null, "", window.location.pathname);
  }, [isNew]);

  async function save(values: MeterValues) {
    setMessage("");
    const saved = await api<Meter>(`/households/${number}/meters/${meter!.id}`, "PATCH", meterData(values));
    queryClient.setQueryData<HouseholdDetail>(
      ["households", number],
      (old) => old && { ...old, meters: old.meters.map((item) => (item.id === saved.id ? saved : item)) },
    );
    setMessage("Cambios guardados.");
    // Vuelve a pedir todo, porque el cambio tambien aparece en el historial
    await queryClient.invalidateQueries();
  }

  return (
    <>
      <PageHeader
        section="Viviendas"
        title={meter?.serial ? `Contador ${meter.serial}` : "Contador"}
        subtitle={data ? `Vivienda ${formatNumber(data.number)} · ${data.reference ?? data.holderName}` : ""}
        action={
          <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
            {meter && (
              <Link href={`${path}/contador/nuevo`} className="boton-hoja">
                Cambiar por otro
              </Link>
            )}
            <Link href={path} transitionTypes={["volver"]} className="boton-hoja">
              ← Volver a la vivienda
            </Link>
          </div>
        }
      />
      <div className="renglones flex flex-1 flex-col pb-8">
        <p role="status" className="en-renglon min-h-8 font-semibold text-exito">
          {message}
        </p>
        {missing ? (
          <p role="alert" className="en-renglon">
            Esa vivienda no existe.
          </p>
        ) : !data ? (
          <LoadState failed={!isFetching} retry={refetch} />
        ) : !meter ? (
          <p className="en-renglon">
            Esta vivienda no tiene contador.{" "}
            <Link href={`${path}/contador/nuevo`} className="font-semibold underline">
              Registrar contador
            </Link>
          </p>
        ) : (
          <div className="grid flex-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div>
              <MeterForm
                initial={meter}
                previous={previous[0]}
                cancelPath={path}
                submitLabel="Guardar cambios"
                save={save}
              />
            </div>
            <section
              tabIndex={0}
              aria-labelledby="anteriores"
              className="tarjeta px-5 py-4 lg:h-0 lg:min-h-full lg:overflow-y-auto"
            >
              <h2 id="anteriores" className="titulo-hoja">Contadores anteriores</h2>
              {!previous.length && <p className="mt-2 text-sm leading-6 text-suave">Todavía no se ha cambiado.</p>}
              <ol className="mt-2 flex flex-col gap-3 text-sm leading-6">
                {previous.map(({ id, serial, model, installedOn, notes }, index) => (
                  <li key={id} className="rounded-lg bg-caja px-4 py-3 wrap-anywhere">
                    <p className="font-semibold">{serial ?? "Sin serie"}</p>
                    {model && <p>{model}</p>}
                    <p className="text-xs text-suave">
                      {installedOn ? `Del ${formatDate(installedOn)} al ` : "Hasta el "}
                      {/* Un contador termina el dia en que se instalo el siguiente */}
                      {formatDate(data.meters[index]!.installedOn!)}
                    </p>
                    {notes && <p>{notes}</p>}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
      </div>
    </>
  );
}
