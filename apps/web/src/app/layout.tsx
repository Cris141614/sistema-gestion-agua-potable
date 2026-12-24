import type { Metadata } from "next";
import { Inter, Roboto_Condensed } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const robotoCondensed = Roboto_Condensed({
  variable: "--font-roboto-condensed",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Agua Panalvia",
  description: "Gestión comunitaria de agua potable",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${inter.variable} ${robotoCondensed.variable}`}>
      <body className="bg-fondo font-sans text-tinta">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
