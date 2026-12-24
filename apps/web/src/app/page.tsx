import { connection } from "next/server";
import { Session } from "./session";

export default async function Home() {
  // La CSP necesita un nonce nuevo en cada visita
  await connection();
  return <Session />;
}
