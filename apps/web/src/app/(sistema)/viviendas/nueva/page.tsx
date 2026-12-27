import type { Metadata } from "next";
import { NewHousehold } from "./new-household";

export const metadata: Metadata = { title: "Nueva vivienda · Agua Panalvia" };

export default function NewHouseholdPage() {
  return <NewHousehold />;
}
