"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Household } from "@/lib/households";

export function HouseholdCount() {
  const { data } = useQuery({ queryKey: ["households"], queryFn: () => api<Household[]>("/households") });
  return (
    <Link href="/viviendas" className="tarjeta flex h-32 w-full flex-col justify-center px-5 sm:w-52">
      <span className="block text-xs text-suave">Viviendas</span>
      <span className="block text-4xl leading-12 font-bold text-titulo">{data?.length ?? "-"}</span>
      <span className="block text-xs text-suave">
        {data ? `${data.filter(({ isActive }) => isActive).length} activas` : "Sin datos por ahora"}
      </span>
    </Link>
  );
}
