import type { HouseholdDetail } from "@/lib/households";
import { formatDate } from "@/lib/meters";

const labels: Record<string, string> = {
  holderName: "Titular",
  reference: "Nombre o referencia",
  sector: "Sector",
  phone: "Teléfono",
  notes: "Notas",
  isActive: "Estado",
};

const meterLabels: Record<string, string> = {
  serial: "Serie",
  model: "Marca o modelo",
  installedOn: "Fecha de instalación",
  notes: "Notas del contador",
};

const dateFormat = new Intl.DateTimeFormat("es-GT", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Guatemala",
});

function show(field: string, value: string | boolean | null) {
  if (typeof value === "boolean") return value ? "activa" : "inactiva";
  if (!value) return "vacío";
  return field === "installedOn" ? formatDate(value) : value;
}

function meterEvent(action: "create" | "update", removed: boolean) {
  if (action === "create") return "registrado";
  return removed ? "retirado" : "corregido";
}

export function History({ entries }: { entries: HouseholdDetail["history"] }) {
  return (
    // En escritorio el historial se desplaza dentro de su tarjeta y no alarga la pagina
    <section
      tabIndex={0}
      aria-labelledby="historial"
      className="tarjeta px-5 py-4 lg:h-0 lg:min-h-40 lg:grow lg:overflow-y-auto"
    >
      <h2 id="historial" className="titulo-hoja">Historial de cambios</h2>
      <ol className="mt-2 flex flex-col gap-3 text-sm leading-6">
        {entries.map(({ id, action, entity, serial, actor, createdAt, changes }) => (
          <li key={id} className="rounded-lg bg-caja px-4 py-3 wrap-anywhere">
            <p className="text-xs text-suave">
              {dateFormat.format(new Date(createdAt))} · {actor}
            </p>
            {entity === "meter" ? (
              <p>
                Contador {serial ?? "sin serie"} {meterEvent(action, "isActive" in changes)}
              </p>
            ) : (
              action === "create" && <p>Vivienda registrada</p>
            )}
            {Object.entries(changes).map(
              ([field, { from, to }]) =>
                (entity === "household" || field in meterLabels) && (
                  <p key={field}>
                    <span className="font-semibold">{(entity === "meter" ? meterLabels : labels)[field]}:</span> antes{" "}
                    {show(field, from)}, ahora {show(field, to)}
                  </p>
                ),
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
