import type { Metadata } from "next";
import { PageHeader } from "../../page-header";
import { History } from "../history";
import { Tabs } from "../tabs";

export const metadata: Metadata = { title: "Historial · Agua Panalvia" };

export default function HistoryPage() {
  return (
    <>
      <PageHeader
        section="Viviendas"
        title="Historial de cambios"
        subtitle="Qué cambió, cuándo y quién lo hizo, con lo más reciente arriba."
      />
      <div className="renglones flex-1 pb-3 lg:pb-8">
        <History
          tabs={
            <Tabs
              label="Viviendas"
              tabs={[{ label: "Todas las viviendas", href: "/viviendas", back: true }, { label: "Historial" }]}
            />
          }
        />
      </div>
    </>
  );
}
