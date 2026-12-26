const monthName = new Intl.DateTimeFormat("es-GT", { month: "long", timeZone: "UTC" });
const compact = (date: Date) => date.toISOString().slice(0, 10).replaceAll("-", "");

export interface WaterDay {
  day: number;
  kind: "reading" | "due" | "close";
  title: string;
}

export const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

// Fechas de SPEC.md seccion 5; month va de 0 a 11 y los dias 1, 2 y 3 son del agua del mes anterior
export function waterDays(year: number, month: number): WaterDay[] {
  const current = monthName.format(Date.UTC(year, month));
  const last = daysIn(year, month);
  const previous = monthName.format(Date.UTC(year, month - 1));
  return [
    { day: 1, kind: "reading" as const, title: `Lectura y cobro de ${previous}` },
    { day: 2, kind: "due" as const, title: `Último día para pagar ${previous}` },
    { day: 3, kind: "close" as const, title: `Cierre de ${previous} e inicio de la multa` },
    // Del 30 en adelante; febrero no llega, asi que usa sus dos ultimos dias
    ...[last - 1, last]
      .filter((day) => day >= 30 || last < 30)
      .map((day) => ({ day, kind: "reading" as const, title: `Lectura y cobro de ${current}` })),
  ];
}

// Google Calendar abre el evento escrito; la persona decide si lo guarda
export function googleCalendarUrl(year: number, month: number, { day, title }: WaterDay) {
  const dates = `${compact(new Date(Date.UTC(year, month, day)))}/${compact(new Date(Date.UTC(year, month, day + 1)))}`;
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title, dates })}`;
}
