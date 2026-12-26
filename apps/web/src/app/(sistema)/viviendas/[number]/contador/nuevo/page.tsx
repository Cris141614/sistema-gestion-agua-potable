import type { Metadata } from "next";
import { NewMeter } from "./new-meter";

export const metadata: Metadata = { title: "Registrar contador · Agua Panalvia" };

export default async function NewMeterPage({ params }: PageProps<"/viviendas/[number]/contador/nuevo">) {
  const { number } = await params;
  return <NewMeter number={number} />;
}
