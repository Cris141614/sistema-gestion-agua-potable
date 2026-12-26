import type { Metadata } from "next";
import { MeterDetails } from "./meter-details";

export const metadata: Metadata = { title: "Contador · Agua Panalvia" };

export default async function MeterPage({ params, searchParams }: PageProps<"/viviendas/[number]/contador">) {
  const { number } = await params;
  const { guardado } = await searchParams;
  return <MeterDetails number={number} isNew={guardado !== undefined} />;
}
