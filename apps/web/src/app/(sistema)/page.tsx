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
      <h2 className="mt-6 mb-4 font-title text-xl font-semibold text-titulo first-letter:uppercase">
        {month({ year: "numeric" })}
      </h2>
      <HouseholdCount />
    </>
  );
}
