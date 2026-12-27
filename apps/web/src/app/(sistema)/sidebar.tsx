"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { progressOf, useRound } from "@/lib/readings";
import { isTestVersion } from "@/lib/test-version";
import { Icon } from "./nav-icon";
import { isCurrent, sections } from "./nav";

export function Sidebar({ name, initials, menuId }: { name: string; initials: string; menuId: string }) {
  const pathname = usePathname();
  const { data } = useRound();
  const pending = data ? progressOf(data.households).pending : 0;
  const [collapsed, setCollapsed] = useState(false);
  // Los textos se desvanecen sin salir de su lugar, asi los iconos no se mueven
  const text = `transition-opacity duration-300 motion-reduce:transition-none ${collapsed ? "opacity-0" : ""}`;

  return (
    <aside
      className={`sticky top-3 hidden h-[calc(100dvh-24px)] shrink-0 flex-col rounded-[20px] bg-barra p-4 text-sm whitespace-nowrap text-[#bcd7e1] transition-[width] duration-300 ease-in-out motion-reduce:transition-none lg:flex ${collapsed ? "w-19" : "w-60"}`}
    >
      <Link href="/" transitionTypes={["volver"]} className="flex items-center gap-3 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- next/image agrega estilos que la CSP bloquea */}
        <img src="/icon.png" alt="" width={44} height={44} />
        <span className={text}>
          <span className="block text-xl leading-6 font-bold text-white">Agua Panalvia</span>
          <span className="block text-xs leading-5">
            {isTestVersion ? (
              <span className="rounded-full bg-sol px-2 font-bold text-[#04384f]">Versión de prueba</span>
            ) : (
              "COCODE de Panalvia"
            )}
          </span>
        </span>
      </Link>
      <button
        aria-label={collapsed ? "Mostrar los nombres del menú" : "Ocultar los nombres del menú"}
        aria-expanded={!collapsed}
        onClick={() => setCollapsed(!collapsed)}
        className="absolute top-[25px] -right-[13px] z-10 flex size-6.5 cursor-pointer items-center justify-center rounded-full border border-linea bg-boton-barra text-titulo shadow-sm after:absolute after:-inset-2"
      >
        <svg
          viewBox="0 0 10 8"
          aria-hidden
          className={`w-2.5 fill-none stroke-current stroke-[1.4] transition-transform duration-300 motion-reduce:transition-none ${collapsed ? "rotate-180" : ""}`}
        >
          <path d="M4 .8.8 4 4 7.2M8.6.8 5.4 4l3.2 3.2" />
        </svg>
      </button>
      <nav aria-label="Principal" className="mt-3 min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
        {sections.map(({ title, items }) => (
          <div key={title} className="pb-2">
            <p className={`rotulo px-3 leading-7 ${text}`}>{title}</p>
            <ul className="flex flex-col gap-0.5">
              {items.map(({ icon, label, href }) => {
                const current = isCurrent(pathname, href);
                const layout = "relative flex h-10 items-center gap-3 overflow-hidden rounded-xl px-3";
                const content = (
                  <>
                    <Icon name={icon} className="size-5" />
                    <span className={`flex-1 ${text}`}>{label}</span>
                    {href === "/lecturas" && pending > 0 && (
                      <span
                        className={`rounded-full bg-sol text-xs font-bold text-[#04384f] ${collapsed ? "absolute top-0.5 right-0.5 px-1.5 leading-4" : "px-2.5 leading-5"}`}
                      >
                        {pending}
                        <span className="sr-only"> pendientes</span>
                      </span>
                    )}
                  </>
                );
                return (
                  <li key={label} title={collapsed ? label : undefined}>
                    {href ? (
                      <Link
                        href={href}
                        transitionTypes={href === "/" ? ["volver"] : undefined}
                        aria-current={current ? "page" : undefined}
                        className={`${layout} ${current ? "bg-barra-activa font-bold text-white" : "hover:bg-barra-activa/50"}`}
                      >
                        {content}
                      </Link>
                    ) : (
                      <span className={layout}>
                        {content}
                        <span className={`text-xs opacity-80 ${text}`}>Pronto</span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <button
        popoverTarget={menuId}
        aria-label="Opciones de la cuenta"
        className="flex cursor-pointer items-center gap-3 overflow-hidden border-t border-barra-linea pt-4 text-left"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#2eb9c2] font-bold text-[#044c6d]">
          {initials}
        </span>
        <span className={`min-w-0 flex-1 ${text}`}>
          <span className="block truncate leading-6 font-bold text-white">{name}</span>
          <span className="block text-xs leading-5">Encargado</span>
        </span>
        <Icon name="mas" className={`size-5 rotate-90 ${text}`} />
      </button>
    </aside>
  );
}
