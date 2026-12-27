import type { Metadata } from "next";
import { ReadingCapture } from "./reading-capture";

export const metadata: Metadata = { title: "Registrar lectura · Agua Panalvia" };

export default async function ReadingPage({ params, searchParams }: PageProps<"/lecturas/[number]">) {
  const { number } = await params;
  const { corregir } = await searchParams;
  return <ReadingCapture key={number} number={number} correcting={typeof corregir === "string" ? corregir : undefined} />;
}
