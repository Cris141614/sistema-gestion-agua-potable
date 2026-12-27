"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { formatNumber, type HouseholdRow, matches } from "@/lib/households";
import { meterName } from "@/lib/meters";
import { cubic, formatShort } from "@/lib/readings";
import { Icon } from "../nav-icon";
import { PageHeader } from "../page-header";
import { Filter } from "./filter";
import { LoadState } from "./load-state";
import { Pagination } from "./pagination";
import { StatusBadge } from "./status-badge";
import { Tabs } from "./tabs";
import { useFittingRows } from "./use-fitting-rows";
import { useSectors } from "./use-sectors";

const emptyFilters = { search: "", sector: "", status: "" };

export function HouseholdList() {
  const [filters, setFilters] = useState(emptyFilters);
  const [selectedPage, setPage] = useState(1);
  const pageSize = useFittingRows();
  const { data, isFetching, refetch } = useQuery({
    queryKey: ["households"],
    queryFn: () => api<HouseholdRow[]>("/households"),
  });

  function change(filter: Partial<typeof emptyFilters>) {
    setFilters({ ...filters, ...filter });
    setPage(1);
  }

  const households = data ?? [];
  const inactive = households.filter(({ isActive }) => !isActive).length;
  const sectors = useSectors();
  const visible = households.filter(
    (household) =>
      matches(household, filters.search) &&
      (!filters.sector || household.sector === filters.sector) &&
      (!filters.status || household.isActive === (filters.status === "active")),
  );
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const page = Math.min(selectedPage, pages);
  const start = (page - 1) * pageSize;
  const rows = visible.slice(start, start + pageSize);

  return (
    <>
      <PageHeader
        section="Viviendas"
        title="Nuestras viviendas"
        subtitle="Un registro ordenado para cuidar el agua de todos."
        action={
          <Link href="/viviendas/nueva" className="boton-hoja boton-principal">
            +&nbsp; Nueva vivienda
          </Link>
        }
      />
      <div className="renglones flex-1 pb-3 lg:pb-8">
        {!data ? (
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
              <Filter label="Estado" value={filters.status} onChange={(status) => change({ status })}>
                <option value="">Estado: todos</option>
                <option value="active">Estado: activas</option>
                <option value="inactive">Estado: inactivas</option>
              </Filter>
            </div>
            <div className="flex flex-col justify-between text-sm lg:h-8 lg:flex-row lg:items-end">
              <div className="order-last flex gap-2 lg:order-none">
                <Tabs label="Viviendas" tabs={[{ label: "Todas las viviendas" }, { label: "Historial", href: "/viviendas/historial" }]} />
                <span className="hidden rounded-t-lg bg-caja px-5 leading-8 text-suave lg:block">Sectores y rutas · Pronto</span>
              </div>
              <p className="en-renglon flex gap-x-4 whitespace-nowrap text-suave lg:gap-x-6">
                <span className="font-bold text-titulo">
                  {households.length} {households.length === 1 ? "vivienda" : "viviendas"}
                </span>
                <span>{households.length - inactive} activas</span>
                <span className="text-en-aviso">{inactive} inactivas</span>
              </p>
            </div>
            <div className="tarjeta overflow-hidden rounded-tl-none">
              <table className="w-full text-left text-sm leading-6">
                <thead className="rotulo hidden bg-caja text-suave lg:table-header-group">
                  <tr>
                    {["Vivienda / Titular", "Sector", "Contador", "Estado", "Última lectura"].map((title) => (
                      <th key={title} scope="col" className="h-8 px-5 font-semibold whitespace-nowrap">
                        {title}
                      </th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ number, holderName, reference, sector, isActive, meter, lastReading }) => (
                    <tr key={number} className="relative h-16 border-t border-linea first:border-t-0 hover:bg-caja/50 lg:first:border-t">
                      <td className="pl-4.5">
                        <span className="flex items-center gap-3">
                          <span className="min-w-11 rounded-lg bg-caja px-2 py-1 text-center text-sm font-bold text-titulo">
                            {formatNumber(number)}
                          </span>
                          <span className="wrap-anywhere">
                            <Link
                              href={`/viviendas/${number}`}
                              className="line-clamp-1 pr-1 text-base font-bold after:absolute after:inset-0"
                            >
                              {reference ?? holderName}
                            </Link>
                            {reference && <span className="line-clamp-1 pr-1 text-xs leading-5 text-suave">{holderName}</span>}
                          </span>
                        </span>
                      </td>
                      <td className="hidden px-5 lg:table-cell">
                        <span className="line-clamp-2 pr-1 wrap-anywhere">{sector ?? "Sin sector"}</span>
                      </td>
                      <td className={`hidden px-5 lg:table-cell ${meter?.serial ? "" : "text-suave"}`}>
                        <span className="line-clamp-2 pr-1 wrap-anywhere">{meter ? meterName(meter) : "Sin contador"}</span>
                      </td>
                      <td className="px-3 lg:px-4.5">
                        <StatusBadge isActive={isActive} />
                      </td>
                      <td className="hidden px-5 whitespace-nowrap text-suave lg:table-cell">
                        {lastReading ? `${formatShort(lastReading.createdAt)} · ${cubic(lastReading.value)}` : "Sin lecturas"}
                      </td>
                      <td aria-hidden className="w-10 pr-4 text-lg font-semibold text-titulo lg:w-20">
                        ›
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex flex-wrap items-center justify-between gap-x-6 border-t border-linea px-4.5 py-1 text-xs leading-6 text-suave lg:h-8 lg:py-0">
                <p role="status">
                  {rows.length
                    ? `Mostrando ${start + 1}–${start + rows.length} de ${visible.length} ${visible.length === 1 ? "vivienda" : "viviendas"}`
                    : households.length
                      ? "Ninguna vivienda coincide."
                      : "Todavía no hay viviendas registradas."}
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
