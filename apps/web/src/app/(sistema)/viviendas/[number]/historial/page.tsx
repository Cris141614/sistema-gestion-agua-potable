import type { Metadata } from "next";
import { HouseholdHistory } from "./household-history";

export const metadata: Metadata = { title: "Historial de la vivienda · Agua Panalvia" };

export default async function HouseholdHistoryPage({ params }: PageProps<"/viviendas/[number]/historial">) {
  const { number } = await params;
  return <HouseholdHistory number={number} />;
}
