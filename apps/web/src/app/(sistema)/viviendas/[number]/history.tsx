import type { HouseholdDetail } from "@/lib/households";

const labels: Record<string, string> = {
  holderName: "Titular",
  reference: "Nombre o referencia",
  sector: "Sector",
  phone: "Teléfono",
  notes: "Notas",
  isActive: "Estado",
};

const dateFormat = new Intl.DateTimeFormat("es-GT", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Guatemala",
});

function show(value: string | boolean | null) {
  if (typeof value === "boolean") return value ? "activa" : "inactiva";
  return value ?? "vacío";
}

export function History({ entries }: { entries: HouseholdDetail["history"] }) {
  return (
    // En escritorio el historial se desplaza dentro de su tarjeta y no alarga la pagina
    <section
      tabIndex={0}
      aria-labelledby="historial"
      className="tarjeta px-5 py-4 lg:h-0 lg:min-h-48 lg:grow lg:overflow-y-auto"
    >
      <h2 id="historial" className="titulo-hoja">Historial de cambios</h2>
      <ol className="mt-2 flex flex-col gap-3 text-sm leading-6">
        {entries.map(({ id, action, actor, createdAt, changes }) => (
          <li key={id} className="rounded-lg bg-caja px-4 py-3 wrap-anywhere">
            <p className="text-xs text-suave">
              {dateFormat.format(new Date(createdAt))} · {actor}
            </p>
            {action === "create" && <p>Vivienda registrada</p>}
            {Object.entries(changes).map(([field, { from, to }]) => (
              <p key={field}>
                <span className="font-semibold">{labels[field]}:</span> antes {show(from)}, ahora {show(to)}
              </p>
            ))}
          </li>
        ))}
      </ol>
    </section>
  );
}
