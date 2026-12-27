"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { detailsOf, type HistoryEntry, type HistoryPage, titleOf } from "@/lib/history";
import { formatNumber } from "@/lib/households";
import { initials } from "../initials";
import { Icon } from "../nav-icon";
import { Filter } from "./filter";
import { LoadState } from "./load-state";
import { Pagination } from "./pagination";
import { useFittingRows } from "./use-fitting-rows";

const names = { buscar: "search", desde: "from", hasta: "to", tipo: "kind", quien: "actor", pagina: "page" };
type Name = keyof typeof names;

const dateFormat = new Intl.DateTimeFormat("es-GT", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Guatemala",
});

export function History({ household, tabs }: { household?: string; tabs: ReactNode }) {
  // Los filtros viven en la direccion para conservarse al recargar
  const params = useSearchParams();
  const value = (name: Name) => params.get(name) ?? "";
  const filtered = (Object.keys(names) as Name[]).some((name) => name !== "pagina" && value(name));
  const [searchKey, setSearchKey] = useState(0);
  const [selected, setSelected] = useState<HistoryEntry>();
  const dialog = useRef<HTMLDialogElement>(null);

  const query = new URLSearchParams({ size: String(useFittingRows()), ...(household && { household }) });
  for (const [name, field] of Object.entries(names)) if (params.get(name)) query.set(field, params.get(name)!);
  const { data, error, refetch } = useQuery({
    queryKey: ["history", query.toString()],
    queryFn: () => api<HistoryPage>(`/history?${query}`),
    placeholderData: keepPreviousData,
  });

  function change(changes: Partial<Record<Name, string>>) {
    const next = new URLSearchParams(window.location.search);
    for (const [name, text] of Object.entries({ pagina: "", ...changes })) {
      if (text) next.set(name, text);
      else next.delete(name);
    }
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  }

  const filters = (
    <div className={`grid grid-cols-2 items-center gap-x-2 *:my-2 lg:flex lg:gap-x-3 ${household ? "px-2 lg:px-4" : ""}`}>
      {!household && <Search key={searchKey} value={value("buscar")} onChange={(buscar) => change({ buscar })} />}
      <DateFilter label="Desde" value={value("desde")} onChange={(desde) => change({ desde })} />
      <DateFilter label="Hasta" value={value("hasta")} onChange={(hasta) => change({ hasta })} />
      <Filter label="Tipo de cambio" value={value("tipo")} onChange={(tipo) => change({ tipo })}>
        <option value="">Todos los cambios</option>
        <option value="created">Viviendas nuevas</option>
        <option value="data">Datos corregidos</option>
        <option value="status">Activar y desactivar</option>
        <option value="meter">Contadores</option>
        <option value="reading">Lecturas</option>
      </Filter>
      <Filter label="Hecho por" value={value("quien")} onChange={(quien) => change({ quien })}>
        <option value="">Todas las personas</option>
        {data?.actors.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </Filter>
    </div>
  );
  const pages = data ? Math.max(1, Math.ceil(data.total / Number(query.get("size")))) : 1;

  return (
    <>
      {!household && filters}
      <div className="flex flex-col justify-between text-sm lg:h-8 lg:flex-row lg:items-end">
        <div className="order-last lg:order-none">{tabs}</div>
        <p className="en-renglon flex min-h-8 gap-x-6 text-suave">
          {filtered && (
            <button
              onClick={() => {
                change({ buscar: "", desde: "", hasta: "", tipo: "", quien: "" });
                // Un buscador nuevo descarta lo escrito que aun no se aplicaba
                setSearchKey(searchKey + 1);
              }}
              className="cursor-pointer font-semibold text-titulo underline"
            >
              Quitar filtros
            </button>
          )}
          <span role="status" className="font-bold text-titulo">
            {data && !error && `${data.total} ${data.total === 1 ? "cambio" : "cambios"}`}
          </span>
        </p>
      </div>
      <div className="tarjeta overflow-hidden rounded-tl-none">
        {household && filters}
        {error || !data ? (
          <div className="px-5 py-4">
            <LoadState failed={Boolean(error)} retry={refetch} />
          </div>
        ) : (
          <>
            <table className="w-full table-fixed text-left text-sm leading-6">
              <thead className="rotulo hidden bg-caja text-suave lg:table-header-group">
                <tr className="*:h-8 *:px-5 *:font-semibold">
                  <th scope="col">Qué cambió</th>
                  {!household && <th scope="col" className="w-1/4">Vivienda</th>}
                  <th scope="col" className="w-56">Fecha</th>
                  <th scope="col" className="w-52">Hecho por</th>
                </tr>
              </thead>
              <tbody>
                {data.entries.map((entry) => (
                  <tr key={entry.id} className="relative h-16 border-t border-linea first:border-t-0 hover:bg-caja/50 lg:first:border-t">
                    <td className="px-4.5 lg:px-5">
                      <button
                        onClick={() => {
                          setSelected(entry);
                          dialog.current?.showModal();
                        }}
                        className="line-clamp-1 cursor-pointer pr-1 text-left text-base font-bold wrap-anywhere after:absolute after:inset-0"
                      >
                        {titleOf(entry)}
                      </button>
                      <span className="line-clamp-1 pr-1 text-xs leading-5 wrap-anywhere text-suave max-lg:hidden">
                        {detailsOf(entry)
                          .map(({ label, text }) => `${label}: ${text}`)
                          .join(" · ")}
                      </span>
                      <span className="line-clamp-1 pr-1 text-xs leading-5 wrap-anywhere text-suave lg:hidden">
                        {!household && `${formatNumber(entry.household.number)} · `}
                        {dateFormat.format(new Date(entry.createdAt))}
                      </span>
                    </td>
                    {!household && (
                      <td className="hidden px-5 lg:table-cell">
                        <span className="line-clamp-1 pr-1 wrap-anywhere">
                          <strong>{formatNumber(entry.household.number)}</strong>{" "}
                          {entry.household.reference ?? entry.household.holderName}
                        </span>
                      </td>
                    )}
                    <td className="hidden px-5 whitespace-nowrap text-suave lg:table-cell">{dateFormat.format(new Date(entry.createdAt))}</td>
                    <td className="w-16 pr-4.5 lg:w-52 lg:px-5">
                      <Actor name={entry.actor} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex flex-wrap items-center justify-between gap-x-6 border-t border-linea px-4.5 py-1 text-xs leading-6 text-suave lg:h-8 lg:py-0">
              <p>
                {data.total
                  ? "Toca un cambio para verlo completo."
                  : filtered
                    ? "Ningún cambio coincide."
                    : "Todavía no hay cambios."}
              </p>
              {pages > 1 && <Pagination page={data.page} pages={pages} goTo={(page) => change({ pagina: String(page) })} />}
            </div>
          </>
        )}
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="cambio"
        className="m-auto w-full max-w-lg rounded-2xl bg-campo p-6 text-tinta backdrop:bg-black/60"
      >
        {selected && (
          <>
            <h2 id="cambio" className="titulo-hoja wrap-anywhere">
              {titleOf(selected)}
            </h2>
            <p className="text-sm wrap-anywhere text-suave">
              Vivienda {formatNumber(selected.household.number)} ·{" "}
              {selected.household.reference ?? selected.household.holderName}
            </p>
            <div className="my-3 flex items-center justify-between gap-4 text-sm">
              <Actor name={selected.actor} full />
              {dateFormat.format(new Date(selected.createdAt))}
            </div>
            {detailsOf(selected).map(({ label, text }) => (
              <p key={label} className="mt-2 rounded-lg bg-caja px-4 py-2 text-sm leading-6 wrap-anywhere">
                <strong>{label}:</strong> {text}
              </p>
            ))}
            <button onClick={() => dialog.current?.close()} className="boton-hoja mt-5">
              Cerrar
            </button>
          </>
        )}
      </dialog>
    </>
  );
}

function Actor({ name, full }: { name: string; full?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#2eb9c2] text-xs font-bold text-[#044c6d]"
      >
        {initials(name)}
      </span>
      <span className={full ? "wrap-anywhere" : "line-clamp-1 pr-1 wrap-anywhere max-lg:sr-only"}>{name}</span>
    </span>
  );
}

function Search({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [text, setText] = useState(value);
  const [applied, setApplied] = useState(value);
  // Quitar los filtros tambien vacia lo escrito
  if (value !== applied) {
    setApplied(value);
    if (value !== text.trim()) setText(value);
  }

  // Espera a que la persona deje de escribir para no pedir el historial en cada letra
  useEffect(() => {
    if (text.trim() === value) return;
    const timer = setTimeout(() => onChange(text.trim()), 400);
    return () => clearTimeout(timer);
  });

  return (
    <label className="col-span-2 flex h-12 min-w-0 flex-1 items-center gap-3 rounded-lg border border-linea bg-campo px-4 text-suave focus-within:outline-3 focus-within:outline-sol">
      <Icon name="buscar" />
      <input
        type="search"
        aria-label="Buscar en el historial"
        placeholder="Vivienda, titular o contador"
        autoComplete="off"
        maxLength={200}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="w-full bg-transparent text-base text-tinta outline-none placeholder:text-suave"
      />
    </label>
  );
}

function DateFilter({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex h-12 min-w-0 flex-col justify-center rounded-lg border border-linea bg-campo px-3 text-xs leading-4 font-semibold text-titulo lg:w-40">
      {label}
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full bg-transparent text-sm leading-6 font-normal text-tinta"
      />
    </label>
  );
}
