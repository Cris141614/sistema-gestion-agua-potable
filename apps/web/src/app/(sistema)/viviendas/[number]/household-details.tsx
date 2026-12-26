"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { formatNumber, type Household, type HouseholdDetail, type HouseholdValues } from "@/lib/households";
import { PageHeader } from "../../page-header";
import { HouseholdForm } from "../household-form";
import { LoadState } from "../load-state";
import { StatusBadge } from "../status-badge";
import { Tabs } from "../tabs";
import { useHousehold } from "./use-household";

export function HouseholdDetails({ number, isNew }: { number: string; isNew: boolean }) {
  const path = `/households/${number}`;
  const queryClient = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState("");
  const [noteToEdit, setNoteToEdit] = useState<{ text: string }>();
  const { data, error, isFetching, refetch, missing } = useHousehold(number);

  // Al recargar la pagina, el aviso de vivienda guardada ya no se repite
  useEffect(() => {
    if (isNew) window.history.replaceState(null, "", window.location.pathname);
  }, [isNew]);

  async function update(changes: Partial<HouseholdValues> | { isActive: boolean }, done: string) {
    setMessage("");
    setFailed("");
    const saved = await api<Household>(path, "PATCH", changes);
    queryClient.setQueryData<HouseholdDetail>(["households", number], (old) => old && { ...old, ...saved });
    setMessage(done);
    // Vuelve a pedir todo, porque el cambio tambien aparece en el historial
    await queryClient.invalidateQueries();
  }

  async function toggle(isActive: boolean) {
    dialog.current?.close();
    try {
      await update({ isActive }, isActive ? "La vivienda está activa." : "La vivienda está inactiva.");
    } catch {
      setFailed("No se pudo cambiar el estado. Revisa tu Internet y prueba de nuevo.");
    }
  }

  async function removeNote() {
    try {
      await update({ notes: "" }, "Nota quitada. Queda en el historial.");
    } catch {
      setFailed("No se pudo quitar la nota. Revisa tu Internet y prueba de nuevo.");
    }
  }

  const action = data?.isActive ? "Desactivar" : "Activar";

  return (
    <>
      <PageHeader
        section="Viviendas"
        title={data ? `Vivienda ${formatNumber(data.number)}` : "Vivienda"}
        subtitle={data?.reference ?? data?.holderName ?? ""}
        action={
          <div className="flex flex-wrap items-center gap-3 lg:shrink-0 lg:flex-nowrap">
            {data && (
              <>
                <StatusBadge isActive={data.isActive} />
                <Link
                  href={`/viviendas/${number}/contador${data.meters.length ? "" : "/nuevo"}`}
                  className="boton-hoja"
                >
                  <span className="max-w-60 truncate pr-1">
                    {data.meters[0] ? `Contador ${data.meters[0].serial ?? "sin serie"}` : "Registrar contador"}
                  </span>
                </Link>
                <button onClick={() => dialog.current?.showModal()} className="boton-hoja">
                  {action} vivienda
                </button>
              </>
            )}
            <Link href="/viviendas" transitionTypes={["volver"]} className="boton-hoja">
              ← Volver a la lista
            </Link>
          </div>
        }
      />
      <div className="renglones flex flex-1 flex-col pb-8">
        <div className="flex flex-col justify-between lg:h-8 lg:flex-row lg:gap-6">
          {data && (
            <div className="order-last lg:order-none">
              <Tabs label="Vivienda" tabs={[{ label: "Datos" }, { label: "Historial", href: `/viviendas/${number}/historial` }]} />
            </div>
          )}
          <div className="en-renglon min-h-8 font-semibold">
            {isNew && data && !message && !failed && (
              <p className="text-exito">
                Vivienda guardada con el número {formatNumber(data.number)}.{" "}
                <Link href="/viviendas/nueva" className="underline">
                  Registrar otra
                </Link>
              </p>
            )}
            <p role="status" className="text-exito">
              {message}
            </p>
            <p role="alert" className="text-error">
              {failed}
            </p>
          </div>
        </div>
        {missing ? (
          <p role="alert" className="en-renglon">
            Esa vivienda no existe.
          </p>
        ) : !data ? (
          <LoadState failed={!isFetching} retry={refetch} />
        ) : (
          <div className="grid flex-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="*:rounded-tl-none">
              <HouseholdForm
                household={data}
                noteToEdit={noteToEdit}
                failedMessage={() => "No se pudo guardar. Revisa tu Internet y prueba de nuevo."}
                save={(values) => update({ ...values, notes: values.notes || undefined }, "Cambios guardados.")}
              />
            </div>
            <div className="flex flex-col gap-6">
              <div className="pegatina flex flex-col lg:min-h-80">
                <h2 className="text-xl leading-8 font-bold">Notas</h2>
                <p className="leading-7 wrap-anywhere">
                  {data.notes ?? "Sin notas. Lo que escribas en el campo Nota nueva se verá aquí."}
                </p>
                {data.notes && (
                  <div className="mt-auto flex gap-5 pt-1 font-semibold underline *:min-h-8 *:cursor-pointer">
                    <button onClick={() => setNoteToEdit({ text: data.notes! })}>Editar nota</button>
                    <button onClick={removeNote}>Quitar nota</button>
                  </div>
                )}
              </div>
              {error && <LoadState failed retry={refetch} />}
            </div>
            <dialog
              ref={dialog}
              aria-labelledby="confirmar"
              className="m-auto max-w-md rounded-2xl bg-campo p-6 text-tinta backdrop:bg-black/60"
            >
              <h2 id="confirmar" className="titulo-hoja">
                ¿{action} la vivienda {formatNumber(data.number)}?
              </h2>
              <p className="mt-2 text-sm">
                {data.isActive
                  ? "Queda como inactiva, pero conserva sus datos y su historial. Esto no registra un corte de servicio."
                  : "Vuelve a quedar activa con los mismos datos."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button onClick={() => toggle(!data.isActive)} className="boton-hoja boton-principal">
                  Sí, {action.toLowerCase()}
                </button>
                <button onClick={() => dialog.current?.close()} className="boton-hoja">
                  Cancelar
                </button>
              </div>
            </dialog>
          </div>
        )}
      </div>
    </>
  );
}
