"use client";

import Link from "next/link";
import { formatNumber } from "@/lib/households";
import { PageHeader } from "../../../page-header";
import { History } from "../../history";
import { LoadState } from "../../load-state";
import { Tabs } from "../../tabs";
import { useHousehold } from "../use-household";

export function HouseholdHistory({ number }: { number: string }) {
  const { data, isFetching, refetch, missing } = useHousehold(number);
  return (
    <>
      <PageHeader
        section="Viviendas"
        title={data ? `Vivienda ${formatNumber(data.number)}` : "Vivienda"}
        subtitle={data?.reference ?? data?.holderName ?? ""}
        action={
          <Link href="/viviendas" transitionTypes={["volver"]} className="boton-hoja">
            ← Volver a la lista
          </Link>
        }
      />
      <div className="renglones flex-1 pb-3 lg:pb-8">
        {missing ? (
          <p role="alert" className="en-renglon">
            Esa vivienda no existe.
          </p>
        ) : !data ? (
          <LoadState failed={!isFetching} retry={refetch} />
        ) : (
          <History
            household={number}
            tabs={
              <Tabs
                label="Vivienda"
                tabs={[{ label: "Datos", href: `/viviendas/${number}`, back: true }, { label: "Historial" }]}
              />
            }
          />
        )}
      </div>
    </>
  );
}
