import type { Metadata } from "next";
import { HouseholdList } from "./household-list";

export const metadata: Metadata = { title: "Viviendas · Agua Panalvia" };

export default function HouseholdsPage() {
  return <HouseholdList />;
}
