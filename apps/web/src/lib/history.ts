import { formatDate } from "./meters";
import { cubic, monthOf } from "./readings";

type Value = string | number | boolean | null;

export interface HistoryEntry {
  id: number;
  action: "create" | "update";
  entity: "household" | "meter" | "reading";
  serial: string | null;
  reading: { kind: "install" | "monthly" | "removal"; period: string | null } | null;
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

const readingNames = { install: "Lectura inicial del contador nuevo", removal: "Lectura final del contador anterior" };

function readingTitle({ action, reading, changes }: HistoryEntry) {
  const { kind, period } = reading!;
  const name = kind === "monthly" ? `Lectura de ${monthOf(period!)}` : readingNames[kind];
  if (changes.status) return changes.status.to === "review" ? `${name} distinta, por revisar` : `${name} elegida`;
  if (action === "update") return `${name} corregida`;
  return changes.value?.to === null ? `${name}: no se pudo leer` : `${name} anotada`;
}

const measured = (value: Value) => (typeof value === "number" ? cubic(value) : "sin leer");

function readingDetails({ action, changes: { value, isDamaged, reason, note, status } }: HistoryEntry) {
  const corrected = action === "update" && !status;
  return [
    value && {
      label: "Lectura",
      text: corrected ? `antes ${measured(value.from)}, ahora ${measured(value.to)}` : measured(value.to),
    },
    isDamaged && { label: "Contador", text: "dañado" },
    reason && { label: "Motivo", text: String(reason.to) },
    note && { label: "Observación", text: String(note.to) },
  ].filter((detail) => detail !== undefined);
}

export function titleOf(entry: HistoryEntry) {
  const { action, entity, serial, changes } = entry;
  if (entity === "reading") return readingTitle(entry);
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
export function detailsOf(entry: HistoryEntry) {
  const { entity, changes } = entry;
  if (entity === "reading") return readingDetails(entry);
  return Object.entries(labels[entity]).flatMap(([field, label]) => {
    const change = changes[field];
    return change ? [{ label, text: `antes ${show(field, change.from)}, ahora ${show(field, change.to)}` }] : [];
  });
}
