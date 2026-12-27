"use client";

import { useId, useRef, useState, useSyncExternalStore } from "react";
import { daysIn, googleCalendarUrl, type WaterDay, waterDays } from "@/lib/calendar";
import { today } from "@/lib/meters";

const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-GT", { ...options, timeZone: "UTC" });
const shortDate = format({ day: "numeric", month: "short" });
const monthTitle = format({ month: "long", year: "numeric" });
const weekdays = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const colors: Record<WaterDay["kind"], string> = {
  reading: "bg-[#2eb9c2] text-[#04384f]",
  due: "bg-sol text-[#04384f]",
  close: "bg-error text-campo",
};

function currentMonth() {
  const [year, month] = today().split("-").map(Number) as [number, number];
  return { year, month: month - 1 };
}

// La fecha cambia sola a medianoche aunque la pagina siga abierta
function everyMinute(check: () => void) {
  const timer = setInterval(check, 60_000);
  return () => clearInterval(timer);
}

export function Calendar() {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [{ year, month }, setShown] = useState(currentMonth);
  const date = useSyncExternalStore(everyMinute, today, today);
  const marked = waterDays(year, month);
  const cells = [
    ...Array<undefined>(new Date(Date.UTC(year, month, 1)).getUTCDay()).fill(undefined),
    ...Array.from({ length: daysIn(year, month) }, (_, index) => index + 1),
  ];
  // Siempre seis semanas, para que los botones no se muevan al cambiar de mes
  const weeks = Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, day) => cells[week * 7 + day]));

  function move(months: number) {
    const next = new Date(Date.UTC(year, month + months));
    setShown({ year: next.getUTCFullYear(), month: next.getUTCMonth() });
  }

  return (
    <>
      <button
        onClick={() => {
          setShown(currentMonth());
          dialog.current?.showModal();
        }}
        className="boton-redondo border-sol bg-sol text-base font-bold text-[#04384f]"
      >
        <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current stroke-2 [stroke-linecap:round] max-lg:hidden">
          <path d="M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM4 10h16M8 3v4M16 3v4" />
        </svg>
        <span className="sr-only">Calendario, hoy es </span>
        <span>
          {shortDate.format(new Date(date))}
          <span className="max-lg:sr-only"> {date.slice(0, 4)}</span>
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={id}
        className="m-auto w-full max-w-md rounded-2xl bg-hoja p-5 text-tinta backdrop:bg-black/60 lg:max-w-4xl lg:p-6"
      >
        <div className="flex items-center gap-2">
          <h2 id={id} aria-live="polite" className="titulo-hoja flex-1 first-letter:uppercase">
            {monthTitle.format(Date.UTC(year, month))}
          </h2>
          <button onClick={() => move(-1)} aria-label="Mes anterior" className="boton-redondo">
            <Arrow path="m15 5-7 7 7 7" />
          </button>
          <button onClick={() => setShown(currentMonth())} className="boton-redondo">
            Hoy
          </button>
          <button onClick={() => move(1)} aria-label="Mes siguiente" className="boton-redondo">
            <Arrow path="m9 5 7 7-7 7" />
          </button>
        </div>
        <div className="mt-3 grid gap-x-7 gap-y-3 lg:grid-cols-[24rem_1fr]">
          <table className="w-full table-fixed text-center text-base">
            <thead className="text-xs text-suave">
              <tr>
                {weekdays.map((name) => (
                  <th key={name} scope="col" abbr={name} className="h-7 font-semibold">
                    {name.slice(0, 3)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((week, index) => (
                <tr key={index}>
                  {week.map((day, weekday) => {
                    const mark = marked.find((item) => item.day === day);
                    const isToday = day && date === new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
                    return (
                      <td key={weekday} aria-current={isToday ? "date" : undefined} className="h-10 lg:h-12">
                        {day && (
                          <span
                            className={`mx-auto flex size-9 items-center justify-center rounded-full lg:size-10 ${mark ? `font-bold ${colors[mark.kind]}` : ""} ${isToday ? "font-bold outline-3 outline-offset-1 outline-accion" : ""}`}
                          >
                            {day}
                            {mark && <span className="sr-only">, {mark.title}</span>}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div>
            <h3 className="hidden h-7 text-xs font-semibold text-suave lg:block">Días importantes</h3>
            <ul>
              {marked.map((item) => (
                <li key={item.day} className="flex min-h-12 items-center gap-3 border-t border-linea text-sm leading-5 lg:min-h-14">
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-full font-bold ${colors[item.kind]}`}>{item.day}</span>
                  <span className="flex-1">{item.title}</span>
                  <a
                    href={googleCalendarUrl(year, month, item)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Agregar a Google Calendar: ${item.title}, día ${item.day}`}
                    className="flex min-h-11 items-center font-semibold text-titulo underline"
                  >
                    Agregar a Google
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <button onClick={() => dialog.current?.close()} className="boton-hoja mt-3">
          Cerrar
        </button>
      </dialog>
    </>
  );
}

function Arrow({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4.5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
      <path d={path} />
    </svg>
  );
}
