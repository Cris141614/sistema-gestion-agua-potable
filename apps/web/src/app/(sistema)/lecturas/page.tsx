import type { Metadata } from "next";
import { ReadingRound } from "./reading-round";

export const metadata: Metadata = { title: "Lecturas · Agua Panalvia" };

export default function ReadingsPage() {
  return <ReadingRound />;
}
