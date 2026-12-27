import type { Metadata } from "next";
import { HouseholdDetails } from "./household-details";

export const metadata: Metadata = { title: "Vivienda · Agua Panalvia" };

export default async function HouseholdPage({ params, searchParams }: PageProps<"/viviendas/[number]">) {
  const { number } = await params;
  const { nueva } = await searchParams;
  return <HouseholdDetails number={number} isNew={nueva !== undefined} />;
}
