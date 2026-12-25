"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { api } from "@/lib/api";
import { formatNumber, type Household, matches } from "@/lib/households";
import { Icon } from "../nav-icon";
import { PageHeader } from "../page-header";
import { LoadState } from "./load-state";
import { Pagination } from "./pagination";
import { StatusBadge } from "./status-badge";
import { useSectors } from "./use-sectors";

const pageSize = 7;
const emptyFilters = { search: "", sector: "", status: "" };

export function HouseholdList() {
  const [filters, setFilters] = useState(emptyFilters);
  const [selectedPage, setPage] = useState(1);
  const { data, isFetching, refetch } = useQuery({
    queryKey: ["households"],
    queryFn: () => api<Household[]>("/households"),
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
      <div className="mt-5 hidden gap-2 text-sm lg:flex">
        <span className="rounded-t-lg bg-campo px-5 py-3 font-semibold text-titulo">Todas las viviendas</span>
        <span className="rounded-t-lg bg-caja px-5 py-3 text-suave">Sectores y rutas · Pronto</span>
      </div>
      <div className="mt-5">
        {!data ? (
          <LoadState failed={!isFetching} retry={refetch} />
        ) : (
          <>
            <div className="flex flex-wrap gap-4">
              <label className="flex min-h-12.5 min-w-60 flex-1 items-center gap-3 rounded-lg border border-linea bg-campo px-4 text-suave focus-within:outline-3 focus-within:outline-sol lg:max-w-155">
                <Icon name="buscar" />
                <input
                  type="search"
                  aria-label="Buscar vivienda"
                  placeholder="Buscar por vivienda o titular"
                  autoComplete="off"
                  value={filters.search}
                  onChange={(event) => change({ search: event.target.value })}
                  className="w-full bg-transparent text-base text-tinta outline-none placeholder:text-suave lg:text-sm"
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
            <p className="my-6 flex flex-wrap gap-x-6 text-sm text-suave">
              <span className="font-semibold text-titulo">
                {households.length} {households.length === 1 ? "vivienda registrada" : "viviendas registradas"}
              </span>
              <span>{households.length - inactive} activas</span>
              <span className="text-en-aviso">{inactive} inactivas</span>
            </p>
            <div className="tarjeta overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="rotulo hidden bg-caja text-suave lg:table-header-group">
                  <tr>
                    {["Vivienda / Titular", "Sector", "Contador", "Estado", "Última lectura"].map((title) => (
                      <th key={title} scope="col" className="h-13.5 px-5 font-semibold">
                        {title}
                      </th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ number, holderName, reference, sector, isActive }) => (
                    <tr key={number} className="relative h-18.75 border-b border-linea hover:bg-caja/50 lg:border-t">
                      <td className="py-3 pl-4.5">
                        <span className="flex items-center gap-3">
                          <span className="min-w-11 rounded-lg bg-caja px-2 py-1.5 text-center text-[13px] font-semibold text-titulo">
                            {formatNumber(number)}
                          </span>
                          <span className="wrap-anywhere">
                            <Link
                              href={`/viviendas/${number}`}
                              className="block text-[15px] font-semibold after:absolute after:inset-0"
                            >
                              {reference ?? holderName}
                            </Link>
                            {reference && <span className="block text-xs text-suave">{holderName}</span>}
                          </span>
                        </span>
                      </td>
                      <td className="hidden px-5 lg:table-cell">{sector ?? "Sin sector"}</td>
                      <td className="hidden px-5 text-suave lg:table-cell">Sin contador</td>
                      <td className="px-3 lg:px-4.5">
                        <StatusBadge isActive={isActive} />
                      </td>
                      <td className="hidden px-5 text-[13px] text-suave lg:table-cell">Sin lecturas</td>
                      <td aria-hidden className="w-10 pr-4 text-lg font-semibold text-titulo lg:w-20">
                        ›
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex flex-wrap items-center justify-between gap-x-6 px-4.5 py-2.5 text-[13px] text-suave">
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

interface FilterProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

function Filter({ label, value, onChange, children }: FilterProps) {
  return (
    <span className="relative max-w-full text-[13px] font-medium text-titulo">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12.5 w-full cursor-pointer appearance-none rounded-lg border border-linea bg-campo pr-9 pl-3.5"
      >
        {children}
      </select>
      <svg
        viewBox="0 0 10 6"
        aria-hidden
        className="pointer-events-none absolute top-5.5 right-3.5 w-2.5 fill-none stroke-current stroke-[1.5]"
      >
        <path d="m1 1 4 4 4-4" />
      </svg>
    </span>
  );
}
