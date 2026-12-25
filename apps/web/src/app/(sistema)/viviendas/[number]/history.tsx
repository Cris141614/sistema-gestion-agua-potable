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
    <div className="tarjeta p-5 lg:p-7">
      <h2 className="font-title text-[22px] font-semibold text-titulo">Historial de cambios</h2>
      <ol className="mt-4 flex flex-col gap-3 text-sm">
        {entries.map(({ id, action, actor, createdAt, changes }) => (
          <li key={id} className="rounded-lg bg-caja p-4 wrap-anywhere">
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
    </div>
  );
}
