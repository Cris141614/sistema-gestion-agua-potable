"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRef, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { formatNumber, type Household, type HouseholdDetail, type HouseholdValues } from "@/lib/households";
import { PageHeader } from "../../page-header";
import { HouseholdForm } from "../household-form";
import { LoadState } from "../load-state";
import { StatusBadge } from "../status-badge";
import { History } from "./history";

export function HouseholdDetails({ number, isNew }: { number: string; isNew: boolean }) {
  const path = `/households/${number}`;
  const queryClient = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["households", number],
    queryFn: () => api<HouseholdDetail>(path),
  });

  async function update(changes: HouseholdValues | { isActive: boolean }, done: string) {
    setMessage("");
    setFailed(false);
    const saved = await api<Household>(path, "PATCH", changes);
    queryClient.setQueryData<HouseholdDetail>(["households", number], (old) => old && { ...old, ...saved });
    setMessage(done);
    await queryClient.invalidateQueries({ queryKey: ["households"] });
  }

  async function toggle(isActive: boolean) {
    dialog.current?.close();
    try {
      await update({ isActive }, isActive ? "La vivienda está activa." : "La vivienda está inactiva.");
    } catch {
      setFailed(true);
    }
  }

  const missing = error instanceof ApiError && [400, 404].includes(error.status);
  const action = data?.isActive ? "Desactivar" : "Activar";

  return (
    <>
      <PageHeader
        section="Viviendas"
        title={data ? `Vivienda ${formatNumber(data.number)}` : "Vivienda"}
        subtitle={data?.reference ?? data?.holderName ?? ""}
        action={
          <Link href="/viviendas" className="boton-hoja">
            ← Volver a la lista
          </Link>
        }
      />
      {isNew && data && !message && (
        <p className="mt-4 font-medium text-exito">
          Vivienda guardada con el número {formatNumber(data.number)}.{" "}
          <Link href="/viviendas/nueva" className="underline">
            Registrar otra
          </Link>
        </p>
      )}
      <p role="status" className="mt-4 font-medium text-exito empty:hidden">
        {message}
      </p>
      <div className="mt-6">
        {missing ? (
          <p role="alert">Esa vivienda no existe.</p>
        ) : !data ? (
          <LoadState failed={!isFetching} retry={refetch} />
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,704fr)_minmax(0,376fr)]">
            <HouseholdForm
              household={data}
              failedMessage="No se pudo guardar. Revisa tu Internet y prueba de nuevo."
              save={(values) => update(values, "Cambios guardados.")}
            />
            <div className="flex flex-col gap-6">
              <div className="tarjeta flex flex-col items-start gap-4 p-5 lg:p-7">
                <h2 className="font-title text-[22px] font-semibold text-titulo">Estado de la vivienda</h2>
                <StatusBadge isActive={data.isActive} />
                <button onClick={() => dialog.current?.showModal()} className="boton-hoja">
                  {action} vivienda
                </button>
                <p role="alert" className="text-error empty:hidden">
                  {failed && "No se pudo cambiar el estado. Revisa tu Internet y prueba de nuevo."}
                </p>
              </div>
              {error && <LoadState failed retry={refetch} />}
              <History entries={data.history} />
            </div>
            <dialog
              ref={dialog}
              aria-labelledby="confirmar"
              className="m-auto max-w-md rounded-2xl bg-campo p-6 text-tinta backdrop:bg-black/60"
            >
              <h2 id="confirmar" className="font-title text-[22px] font-semibold text-titulo">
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
