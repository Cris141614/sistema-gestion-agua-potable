import { MonthSummary } from "./month-summary";
import { PageHeader } from "./page-header";

const threeDays = 3 * 24 * 60 * 60 * 1000;

// Hasta el dia 3 todavia se anota el mes anterior, igual que en las lecturas
const month = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es-GT", { month: "long", timeZone: "America/Guatemala", ...options }).format(
    Date.now() - threeDays,
  );

export default function Home() {
  return (
    <>
      <PageHeader
        section="Inicio"
        title="Cada gota cuenta."
        subtitle={`Así va ${month({})} en nuestra comunidad.`}
      />
      <div className="renglones flex-1 pb-8">
        <h2 className="titulo-hoja en-renglon mb-8 first-letter:uppercase">{month({ year: "numeric" })}</h2>
        <MonthSummary />
      </div>
    </>
  );
}
