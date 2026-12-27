"use client";

import Link from "next/link";
import { useState } from "react";
import { waterDays } from "@/lib/calendar";
import { formatNumber, matches } from "@/lib/households";
import { meterName } from "@/lib/meters";
import { cubic, isPending, nextPending, periodName, progressOf, type RoundRow, useRound } from "@/lib/readings";
import { Icon } from "../nav-icon";
import { PageHeader } from "../page-header";
import { Filter } from "../viviendas/filter";
import { LoadState } from "../viviendas/load-state";
import { Pagination } from "../viviendas/pagination";
import { useFittingRows } from "../viviendas/use-fitting-rows";
import { Progress } from "./progress";

const badges = {
  pending: { label: "Pendiente", style: "bg-aviso text-en-aviso" },
  missed: { label: "No se pudo leer", style: "bg-aviso text-en-aviso" },
  review: { label: "Por revisar", style: "bg-aviso text-en-aviso" },
  read: { label: "Leída", style: "bg-bien text-en-bien" },
  "no-meter": { label: "Sin contador", style: "bg-caja text-suave" },
};

const statusFilters: Record<string, (row: RoundRow) => boolean> = {
  "": () => true,
  pending: isPending,
  read: ({ status }) => status === "read",
  "no-meter": ({ status }) => status === "no-meter",
};

const emptyFilters = { search: "", sector: "", status: "pending" };

// Los dias en que se lee ese mes, por ejemplo "30, 31 y 1"
function readingDays(period: string) {
  const [year, month] = period.split("-").map(Number);
  const days = waterDays(year, month - 1).filter(({ kind, day }) => kind === "reading" && day > 1);
  return `${days.map(({ day }) => day).join(", ")} y 1`;
}

function consumptionOf({ isInitial, isDamaged, consumption }: RoundRow) {
  if (isInitial) return "Lectura inicial";
  if (isDamaged) return "Contador dañado";
  return consumption === null ? "Consumo sin calcular" : `${cubic(consumption)} consumidos`;
}

export function ReadingRound() {
  const [filters, setFilters] = useState(emptyFilters);
  const [selectedPage, setPage] = useState(1);
  const pageSize = useFittingRows();
  const { data, error, isFetching, refetch } = useRound();

  function change(filter: Partial<typeof emptyFilters>) {
    setFilters({ ...filters, ...filter });
    setPage(1);
  }

  const households = data?.households ?? [];
  const { total, pending, read, percent } = progressOf(households);
  const next = nextPending(households);
  const sectors = [...new Set(households.flatMap(({ sector }) => sector ?? []))].sort();
  const visible = households.filter(
    (row) =>
      matches(row, filters.search) &&
      (!filters.sector || row.sector === filters.sector) &&
      statusFilters[filters.status](row),
  );
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const page = Math.min(selectedPage, pages);
  const start = (page - 1) * pageSize;
  const rows = visible.slice(start, start + pageSize);
  const filtered = Boolean(filters.search || filters.sector) || filters.status !== "pending";

  return (
    <>
      <PageHeader
        section="Lecturas"
        title="Mi ruta de hoy"
        subtitle={data ? `Agua de ${periodName(data.period)} · Se lee el ${readingDays(data.period)}` : ""}
        action={
          next && (
            <Link href={`/lecturas/${next.number}`} className="boton-hoja boton-principal lg:shrink-0">
              Continuar ruta · Vivienda {formatNumber(next.number)}
            </Link>
          )
        }
      />
      <div className="renglones flex-1 pb-3 lg:pb-8">
        {!data || (error && !isFetching) ? (
          <LoadState failed={!isFetching} retry={refetch} />
        ) : (
          <>
            <div className="grid grid-cols-2 items-center gap-x-4 *:my-2 lg:flex">
              <label className="col-span-2 flex h-12 min-w-0 flex-1 items-center gap-3 rounded-lg border border-linea bg-campo px-4 text-suave focus-within:outline-3 focus-within:outline-sol">
                <Icon name="buscar" />
                <input
                  type="search"
                  aria-label="Buscar vivienda"
                  placeholder="Buscar por vivienda, titular o contador"
                  autoComplete="off"
                  maxLength={200}
                  value={filters.search}
                  onChange={(event) => change({ search: event.target.value })}
                  className="w-full bg-transparent text-base text-tinta outline-none placeholder:text-suave"
                />
              </label>
              <Filter label="Sector" value={filters.sector} onChange={(sector) => change({ sector })}>
                <option value="">Todos los sectores</option>
                {sectors.map((sector) => (
                  <option key={sector}>{sector}</option>
                ))}
              </Filter>
              <Filter label="Lectura" value={filters.status} onChange={(status) => change({ status })}>
                <option value="pending">Por visitar</option>
                <option value="read">Leídas</option>
                <option value="no-meter">Sin contador</option>
                <option value="">Todas</option>
              </Filter>
            </div>
            <div className="mb-3 grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 rounded-xl bg-bien px-4.5 py-3 text-sm text-en-bien lg:mb-0 lg:flex lg:h-8 lg:rounded-none lg:bg-transparent lg:p-0">
              <p role="status" className="font-bold whitespace-nowrap text-titulo lg:en-renglon">
                {read} de {total} {total === 1 ? "lectura" : "lecturas"}
              </p>
              <p className="font-bold text-titulo lg:en-renglon lg:order-last">{percent} %</p>
              <div className="col-span-2 flex-1 lg:relative lg:top-1.5">
                <Progress households={households} />
              </div>
              <p className="whitespace-nowrap lg:en-renglon">
                {pending} {pending === 1 ? "vivienda" : "viviendas"} por visitar
              </p>
            </div>
            <div className="tarjeta overflow-hidden">
              <table className="w-full text-left text-sm leading-6">
                <thead className="rotulo hidden bg-caja text-suave lg:table-header-group">
                  <tr>
                    {["Vivienda / Titular", "Contador", "Lectura previa", "Lectura del mes", "Estado"].map((title) => (
                      <th key={title} scope="col" className="h-8 px-5 font-semibold whitespace-nowrap">
                        {title}
                      </th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const { number, holderName, reference, meter, status, previous, value } = row;
                    const serial = meter ? meterName(meter) : "Sin contador";
                    const before = previous === null ? "Sin lecturas" : cubic(previous);
                    return (
                      <tr key={number} className="relative h-20 lg:h-16 border-t border-linea first:border-t-0 hover:bg-caja/50 lg:first:border-t">
                        <td className="pl-4.5">
                          <span className="flex items-center gap-3">
                            <span className="min-w-11 rounded-lg bg-caja px-2 py-1 text-center text-sm font-bold text-titulo">
                              {formatNumber(number)}
                            </span>
                            <span className="wrap-anywhere">
                              <Link
                                href={meter ? `/lecturas/${number}` : `/viviendas/${number}/contador/nuevo`}
                                className="line-clamp-1 pr-1 text-base font-bold after:absolute after:inset-0"
                              >
                                {reference ?? holderName}
                              </Link>
                              {reference && (
                                <span className="line-clamp-1 pr-1 text-xs leading-5 text-suave max-lg:hidden">{holderName}</span>
                              )}
                              <span className="line-clamp-1 pr-1 text-xs leading-5 text-suave lg:hidden">
                                {value === null ? `${serial} · Previa ${before}` : `${cubic(value)} · ${consumptionOf(row)}`}
                              </span>
                              <span className="block text-xs leading-5 font-semibold text-en-bien lg:hidden">{badges[status].label}</span>
                            </span>
                          </span>
                        </td>
                        <td className={`hidden px-5 lg:table-cell ${meter?.serial ? "" : "text-suave"}`}>
                          <span className="line-clamp-2 pr-1 wrap-anywhere">{serial}</span>
                        </td>
                        <td className="hidden px-5 whitespace-nowrap text-suave lg:table-cell">{before}</td>
                        <td className="hidden px-5 whitespace-nowrap lg:table-cell">
                          {value === null ? (
                            <span className="text-suave">Sin leer</span>
                          ) : (
                            <>
                              <strong className="block">{cubic(value)}</strong>
                              <span className="block text-xs leading-5 text-suave">{consumptionOf(row)}</span>
                            </>
                          )}
                        </td>
                        <td className="hidden px-4.5 lg:table-cell">
                          <span
                            className={`inline-block rounded-full px-2.5 py-1 text-center text-xs leading-5 font-medium ${badges[status].style}`}
                          >
                            {badges[status].label}
                          </span>
                        </td>
                        <td aria-hidden className="w-10 pr-4 text-lg font-semibold text-titulo lg:w-16">
                          ›
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="flex flex-wrap items-center justify-between gap-x-6 border-t border-linea px-4.5 py-1 text-xs leading-6 text-suave lg:h-8 lg:py-0">
                <p>
                  {rows.length
                    ? `Mostrando ${start + 1}–${start + rows.length} de ${visible.length} ${visible.length === 1 ? "vivienda" : "viviendas"}`
                    : filtered
                      ? "Ninguna vivienda coincide."
                      : total
                        ? "Ya leíste todas las viviendas de este mes."
                        : "Todavía no hay viviendas con contador."}
                </p>
                {pages > 1 && <Pagination page={page} pages={pages} goTo={setPage} />}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
