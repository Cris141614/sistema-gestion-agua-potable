"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Household } from "@/lib/households";
import { progressOf, useRound } from "@/lib/readings";
import { Progress } from "./lecturas/progress";

export function MonthSummary() {
  const { data } = useQuery({ queryKey: ["households"], queryFn: () => api<Household[]>("/households") });
  const { data: round } = useRound();
  const { read, pending, percent, total } = progressOf(round?.households ?? []);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3 lg:max-w-168">
        <Card
          href="/viviendas"
          title="Viviendas"
          value={data?.length}
          note={`${data?.filter(({ isActive }) => isActive).length} activas`}
        />
        <Card href="/lecturas" title="Lecturas registradas" value={round && read} note={`${percent} % del recorrido`} />
        <Card href="/lecturas" title="Lecturas pendientes" value={round && pending} note="Por visitar este mes" />
      </div>
      {round && total > 0 && (
        <section className="tarjeta mt-8 px-5 py-4 lg:max-w-168">
          <div className="flex items-center justify-between gap-4">
            <h2 className="titulo-hoja">El recorrido del mes</h2>
            <p className="text-sm font-bold text-titulo">
              {read} de {total}
            </p>
          </div>
          <div className="my-3">
            <Progress households={round.households} />
          </div>
          <p className="flex justify-between gap-4 text-sm leading-6 text-suave">
            <span>{read} registradas</span>
            <span>{pending} pendientes de visita</span>
          </p>
        </section>
      )}
    </>
  );
}

function Card({ href, title, value, note }: { href: string; title: string; value?: number; note: string }) {
  return (
    <Link href={href} className="tarjeta flex h-32 flex-col justify-center px-5">
      <span className="block text-xs text-suave">{title}</span>
      <span className="block text-4xl leading-12 font-bold text-titulo">{value ?? "-"}</span>
      <span className="block text-xs text-suave">{value === undefined ? "Sin datos por ahora" : note}</span>
    </Link>
  );
}
