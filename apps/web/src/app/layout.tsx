import type { Metadata } from "next";
import { Caveat } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { Providers } from "./providers";

const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Agua Panalvia",
  description: "Gestión comunitaria de agua potable",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const tema = (await cookies()).get("tema")?.value;
  return (
    <html
      lang="es"
      data-tema={tema === "claro" || tema === "oscuro" ? tema : undefined}
      className={caveat.variable}
    >
      <body className="bg-fondo font-sans text-base text-tinta">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
