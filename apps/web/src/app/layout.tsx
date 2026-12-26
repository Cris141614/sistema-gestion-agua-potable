import type { Metadata } from "next";
import { Caveat, Kalam, Patrick_Hand } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { letras } from "./letras";
import { Providers } from "./providers";

const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });
// Las otras letras solo se descargan si alguien las elige
const patrickHand = Patrick_Hand({ variable: "--font-patrick-hand", subsets: ["latin"], weight: "400", preload: false });
const kalam = Kalam({ variable: "--font-kalam", subsets: ["latin"], weight: ["400", "700"], preload: false });

export const metadata: Metadata = {
  title: "Agua Panalvia",
  description: "Gestión comunitaria de agua potable",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const saved = await cookies();
  const tema = saved.get("tema")?.value;
  const letra = saved.get("letra")?.value;
  return (
    <html
      lang="es"
      data-tema={tema === "claro" || tema === "oscuro" ? tema : undefined}
      data-letra={letras.some(({ id }) => id === letra) ? letra : undefined}
      className={`${caveat.variable} ${patrickHand.variable} ${kalam.variable}`}
    >
      <body className="bg-fondo font-sans text-base text-tinta">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
