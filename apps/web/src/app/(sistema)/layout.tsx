import { connection } from "next/server";
import { Shell } from "./shell";

export default async function SystemLayout({ children }: LayoutProps<"/">) {
  // La CSP necesita un nonce nuevo en cada visita
  await connection();
  return <Shell>{children}</Shell>;
}
