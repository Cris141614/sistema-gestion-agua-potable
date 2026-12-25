import { HouseholdCount } from "./household-count";
import { PageHeader } from "./page-header";

const month = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es-GT", { month: "long", timeZone: "America/Guatemala", ...options }).format(new Date());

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
        <HouseholdCount />
      </div>
    </>
  );
}
