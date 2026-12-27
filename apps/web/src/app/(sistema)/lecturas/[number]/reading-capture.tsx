"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useRef, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { formatNumber } from "@/lib/households";
import { meterName } from "@/lib/meters";
import {
  type Candidate,
  conflictOf,
  cubic,
  formatShort,
  type HouseholdReadings,
  monthOf,
  nextPending,
  periodName,
  preview,
  type Reading,
  useRound,
} from "@/lib/readings";
import { PageHeader } from "../../page-header";
import { LoadState } from "../../viviendas/load-state";
import { Tabs } from "../../viviendas/tabs";
import { type ReadingBody, ReadingForm } from "./reading-form";
import { ReasonDialog } from "./reason-dialog";

const conflicts: Record<string, string> = {
  saved: "Esta lectura ya se había guardado con otros datos. Revísala antes de seguir.",
  changed: "Otra persona hizo un cambio en esta vivienda. Revisa los datos antes de seguir.",
  read: "Otra persona ya anotó la lectura de este mes.",
  review: "Hay dos lecturas distintas por revisar.",
  period: "El mes ya cerró. Revisa a qué mes corresponde la lectura.",
};

export function ReadingCapture({ number, correcting }: { number: string; correcting?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const missedDialog = useRef<HTMLDialogElement>(null);
  const chooseDialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const [warning, setWarning] = useState("");
  const [chosen, setChosen] = useState<Candidate>();
  const path = `/lecturas/${number}`;
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["readings", number],
    queryFn: () => api<HouseholdReadings>(`/households/${number}/readings`),
  });
  const { data: round } = useRound();
  const missing = error instanceof ApiError && [400, 404].includes(error.status);
  const next = nextPending(round?.households ?? [], Number(number));

  // Guarda y muestra lo que respondio el sistema; si otra persona se adelanto, vuelve a cargar y lo explica
  async function send(action: string, body: object, done: (saved: HouseholdReadings) => string) {
    setMessage("");
    setWarning("");
    try {
      const saved = await api<HouseholdReadings>(`/households/${number}/readings${action}`, "POST", body);
      if (saved.candidates.length) setWarning("Otra persona anotó un número distinto. Se conservan los dos.");
      else setMessage(done(saved));
      queryClient.setQueryData(["readings", number], saved);
    } catch (error) {
      const conflict = conflictOf(error);
      const text = conflicts[conflict?.reason ?? ""];
      // El formulario explica el problema con la lectura anterior ya actualizada
      if (conflict && !text) await queryClient.invalidateQueries({ queryKey: ["readings", number] });
      if (!text) throw error;
      setWarning(text);
    }
    // Vuelve a pedir todo, porque la lectura tambien aparece en las listas y en el historial
    await queryClient.invalidateQueries();
  }

  const original = data?.readings.find(({ id }) => id === correcting);
  const reading = data?.reading;
  const isRead = reading && reading.value !== null;

  return (
    <>
      <PageHeader
        section="Lecturas"
        title={original ? "Corregir lectura" : "Registrar lectura"}
        subtitle="Una lectura precisa para un cobro justo."
        action={
          <Link href="/lecturas" transitionTypes={["volver"]} className="boton-hoja">
            ← Volver a lecturas
          </Link>
        }
      />
      <div className="renglones flex flex-1 flex-col pb-8">
        <div className="flex flex-col justify-between lg:h-8 lg:flex-row lg:gap-6">
          {data && (
            <div className="order-last lg:order-none">
              <Tabs
                label="Lectura"
                tabs={[
                  { label: "Captura de lectura" },
                  { label: "Historial", href: `/viviendas/${number}/historial?tipo=reading` },
                ]}
              />
            </div>
          )}
          <div className="en-renglon min-h-8 text-sm font-semibold">
            <p role="status" className="text-exito">
              {message}
            </p>
            <p role="alert" className="text-error">
              {warning}
            </p>
            {data && !message && !warning && (
              <p className="text-suave first-letter:uppercase">
                {periodName(data.period)}&nbsp; / &nbsp;vivienda {formatNumber(data.household.number)}
              </p>
            )}
          </div>
        </div>
        {missing ? (
          <p role="alert" className="en-renglon">
            Esa vivienda no existe.
          </p>
        ) : !data ? (
          <LoadState failed={!isFetching} retry={refetch} />
        ) : (
          <div className="grid flex-1 content-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,2fr)]">
            <section className="tarjeta rounded-tl-none p-4 lg:px-6">
              <Heading data={data} original={original} />
              {original ? (
                <ReadingForm
                  key={original.id}
                  draftKey={`correccion-${original.id}`}
                  original={original}
                  before={original}
                  path={path}
                  save={async (body: ReadingBody) => {
                    await send(`/${original.id}/correction`, body, () => "Lectura corregida. La original queda en el historial.");
                    router.replace(path);
                  }}
                >
                  <Link href={path} transitionTypes={["volver"]} className="boton-hoja">
                    Cancelar
                  </Link>
                </ReadingForm>
              ) : data.candidates.length ? (
                <div>
                  <p className="leading-7 font-semibold">
                    Hay {data.candidates.length} lecturas distintas de {monthOf(data.candidates[0]!.period!)}. ¿Cuál vale?
                  </p>
                  <ul className="mt-2 flex flex-col gap-2">
                    {data.candidates.map((candidate) => (
                      <li key={candidate.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-caja px-4 py-2">
                        <span className="min-w-0 wrap-anywhere">
                          <strong className="block text-lg leading-7 text-titulo">{cubic(candidate.value!)}</strong>
                          <span className="block text-xs leading-5 text-suave">
                            {candidate.isDamaged && "Contador dañado · "}
                            {candidate.consumption !== null && `Consumo de ${cubic(candidate.consumption)} · `}
                            {candidate.actor}, {formatShort(candidate.createdAt)}
                            {candidate.note && ` · ${candidate.note}`}
                          </span>
                        </span>
                        <button
                          onClick={() => {
                            setChosen(candidate);
                            chooseDialog.current?.showModal();
                          }}
                          className="boton-hoja"
                        >
                          Vale esta
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : isRead ? (
                <SavedReading reading={reading}>
                  {next && (
                    <Link href={`/lecturas/${next.number}`} className="boton-hoja boton-principal">
                      Siguiente · Vivienda {formatNumber(next.number)}
                    </Link>
                  )}
                  <Link href={`${path}?corregir=${reading.id}`} className="boton-hoja">
                    Corregir
                  </Link>
                </SavedReading>
              ) : !data.household.isActive ? (
                <p className="leading-7">Esta vivienda está inactiva. Actívala para anotar su lectura.</p>
              ) : !data.meter ? (
                <p className="leading-7">
                  Esta vivienda no tiene contador.{" "}
                  <Link href={`/viviendas/${number}/contador/nuevo`} className="font-semibold underline">
                    Registrar contador
                  </Link>
                </p>
              ) : (
                <ReadingForm
                  key={`${data.meter.id}-${data.period}`}
                  draftKey={`lectura-${data.meter.id}-${data.period}`}
                  before={data}
                  path={path}
                  save={(body: ReadingBody) =>
                    send("", { ...body, meterId: data.meter!.id, period: data.period }, () => "Lectura guardada.")
                  }
                >
                  <button type="button" onClick={() => missedDialog.current?.showModal()} className="boton-hoja">
                    No se pudo leer
                  </button>
                </ReadingForm>
              )}
            </section>
            <div className="pegatina flex flex-col gap-3 self-start">
              <h2 className="text-xl leading-8 font-bold">
                {original ? "Antes de guardar" : data.candidates.length ? "Antes de elegir" : isRead ? "Ya está leída" : reading ? "No se pudo leer" : "Antes de guardar"}
              </h2>
              {data.candidates.length && !original ? (
                <p className="leading-7">Vuelve a ver el contador. La que no elijas queda en el historial.</p>
              ) : isRead && !original ? (
                <p className="leading-7">Si hay un error, usa Corregir. La lectura original queda en el historial.</p>
              ) : reading && !original ? (
                <>
                  <p className="leading-7 wrap-anywhere">{reading.reason}</p>
                  <p className="leading-7">Sigue pendiente. Si logras leerlo antes del cierre, anótalo aquí.</p>
                </>
              ) : (
                <>
                  <p className="leading-7">Verifica el número del contador y que la lectura no sea menor a la anterior.</p>
                  <p className="leading-7">Los decimales no se anotan.</p>
                </>
              )}
              {data.carried && (
                <p className="leading-7">
                  {data.carried.consumption === null
                    ? "El contador anterior no se pudo leer. "
                    : `Se suman ${cubic(data.carried.consumption)} del contador anterior. `}
                  <Link href={`${path}?corregir=${data.carried.id}`} className="font-semibold underline">
                    Corregir su lectura final
                  </Link>
                </p>
              )}
            </div>
            <ReasonDialog
              ref={missedDialog}
              title="No se pudo leer"
              text="La vivienda queda pendiente. Sus metros se cobran cuando se pueda leer, sin multa por este mes."
              hint="Ejemplo: portón cerrado, nadie en casa."
              submitLabel="Guardar motivo"
              save={async (reason) => {
                const body = { id: crypto.randomUUID(), meterId: data.meter!.id, period: data.period, value: null, reason };
                return send("", body, () => "Motivo guardado. La vivienda sigue pendiente.").then(
                  () => true,
                  () => false,
                );
              }}
            />
            <ReasonDialog
              ref={chooseDialog}
              title={`¿Vale la lectura de ${chosen ? cubic(chosen.value!) : ""}?`}
              text="La otra se descarta, pero queda en el historial."
              hint="Ejemplo: se volvió a ver el contador."
              submitLabel="Sí, vale esta"
              save={(reason) =>
                send(`/${chosen!.id}/choice`, { reason }, () => "Lectura elegida.").then(
                  () => true,
                  () => false,
                )
              }
            />
          </div>
        )}
      </div>
    </>
  );
}

const kinds = { install: "lectura inicial", removal: "lectura final", monthly: "" };

function Heading({ data, original }: { data: HouseholdReadings; original?: Reading }) {
  const { household, meter, reading } = data;
  const { previous } = original ?? (reading?.value != null ? reading : data);
  const box = (label: string, value: string) => (
    <p className="min-w-0">
      <span className="rotulo block leading-5 text-suave">{label}</span>
      <strong className="line-clamp-1 pr-1 text-lg leading-7 wrap-anywhere text-titulo">{value}</strong>
    </p>
  );
  return (
    <div className="mb-3 grid items-center gap-x-6 gap-y-3 lg:grid-cols-2">
      <div className="min-w-0">
        <h2 className="titulo-hoja line-clamp-1 pr-1 wrap-anywhere">{household.reference ?? household.holderName}</h2>
        <p className="line-clamp-1 pr-1 text-sm leading-6 wrap-anywhere text-suave">
          {[`Vivienda ${formatNumber(household.number)}`, household.reference && household.holderName, household.sector]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4 rounded-lg bg-caja px-4 py-2">
        {original
          ? box(
              `Se corrige · ${original.period ? periodName(original.period) : kinds[original.kind]}`,
              original.value === null ? "No se pudo leer" : cubic(original.value),
            )
          : box("Contador", meter ? meterName(meter) : "Sin contador")}
        {box(
          `Previa${previous ? ` · ${formatShort(previous.createdAt)}` : ""}`,
          previous ? cubic(previous.value) : "Sin lecturas",
        )}
      </div>
    </div>
  );
}

function SavedReading({ reading, children }: { reading: Reading; children: ReactNode }) {
  const { value, previous, carried, isDamaged, consumption, actor, createdAt, note } = reading;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 rounded-lg bg-bien px-4 py-3">
        <p>
          <span className="block text-sm leading-6 font-semibold text-en-bien">
            Lectura de {monthOf(reading.period!)}
          </span>
          <strong className="text-4xl leading-12 text-titulo">{cubic(value!)}</strong>
        </p>
        <p className="text-right">
          {consumption !== null && (
            <span className="block text-xl leading-8 font-bold text-titulo">{cubic(consumption)} consumidos</span>
          )}
          <span className="block text-sm leading-6 text-en-bien">{preview(value!, previous, carried, isDamaged).text}</span>
        </p>
      </div>
      <p className="mt-2 text-sm leading-6 wrap-anywhere text-suave">
        La anotó {actor} el {formatShort(createdAt)}.{note && ` Observación: ${note}`}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">{children}</div>
    </>
  );
}
