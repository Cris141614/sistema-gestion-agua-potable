import { formatDate } from "./meters";

type Value = string | boolean | null;

export interface HistoryEntry {
  id: number;
  action: "create" | "update";
  entity: "household" | "meter";
  serial: string | null;
  actor: string;
  createdAt: string;
  household: { number: number; holderName: string; reference: string | null };
  changes: Record<string, { from: Value; to: Value }>;
}

export interface HistoryPage {
  entries: HistoryEntry[];
  total: number;
  page: number;
  actors: { id: string; name: string }[];
}

const labels = {
  household: {
    holderName: "Titular",
    reference: "Nombre o referencia",
    sector: "Sector",
    phone: "Teléfono",
    notes: "Notas",
  },
  meter: {
    serial: "Serie",
    model: "Marca o modelo",
    installedOn: "Fecha de instalación",
    notes: "Notas del contador",
  },
};

export function titleOf({ action, entity, serial, changes }: HistoryEntry) {
  if (entity === "meter") {
    const event = action === "create" ? "registrado" : changes.isActive ? "retirado" : "corregido";
    return `Contador ${serial ?? "sin serie"} ${event}`;
  }
  if (action === "create") return "Vivienda registrada";
  if (changes.isActive) return changes.isActive.to ? "Vivienda activada" : "Vivienda desactivada";
  return "Datos de la vivienda corregidos";
}

function show(field: string, value: Value) {
  if (!value) return "vacío";
  return field === "installedOn" ? formatDate(String(value)) : String(value);
}

// El estado activo no va aqui porque ya lo dice el titulo
export const detailsOf = ({ entity, changes }: HistoryEntry) =>
  Object.entries(labels[entity]).flatMap(([field, label]) => {
    const change = changes[field];
    return change ? [{ label, text: `antes ${show(field, change.from)}, ahora ${show(field, change.to)}` }] : [];
  });
