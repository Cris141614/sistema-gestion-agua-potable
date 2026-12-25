"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "./nav-icon";
import { isCurrent, sections } from "./nav";

export function Sidebar({ name, initials, menuId }: { name: string; initials: string; menuId: string }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const label = collapsed ? "sr-only" : "flex-1 truncate";

  return (
    <aside
      className={`sticky top-3 hidden h-[calc(100dvh-24px)] shrink-0 flex-col rounded-[20px] bg-barra p-4 text-[#bcd7e1] lg:flex ${collapsed ? "w-19" : "w-58"}`}
    >
      <Link href="/" className="flex items-center gap-2.5 pt-1">
        {/* eslint-disable-next-line @next/next/no-img-element -- next/image agrega estilos que la CSP bloquea */}
        <img src="/icon.png" alt="" width={collapsed ? 44 : 40} height={collapsed ? 44 : 40} />
        <span className={collapsed ? "sr-only" : ""}>
          <span className="block font-title text-[21px] leading-6 font-bold text-white">Agua Panalvia</span>
          <span className="block text-[11.5px]">COCODE de Panalvia</span>
        </span>
      </Link>
      <button
        aria-label={collapsed ? "Mostrar los nombres del menú" : "Ocultar los nombres del menú"}
        aria-expanded={!collapsed}
        onClick={() => setCollapsed(!collapsed)}
        className="absolute top-[27px] -right-[13px] z-10 flex size-6.5 cursor-pointer items-center justify-center rounded-full border border-linea bg-boton-barra text-titulo shadow-sm after:absolute after:-inset-2"
      >
        <svg
          viewBox="0 0 10 8"
          aria-hidden
          className={`w-2.5 fill-none stroke-current stroke-[1.4] ${collapsed ? "rotate-180" : ""}`}
        >
          <path d="M4 .8.8 4 4 7.2M8.6.8 5.4 4l3.2 3.2" />
        </svg>
      </button>
      <nav aria-label="Principal" className="mt-4 min-h-0 flex-1 overflow-y-auto">
        {sections.map(({ title, items }) => (
          <div key={title} className={collapsed ? "border-t border-barra-linea py-2 first:border-0" : "pb-3.5"}>
            <p className={collapsed ? "sr-only" : "rotulo px-3 py-2 opacity-80"}>{title}</p>
            <ul className="flex flex-col gap-1">
              {items.map(({ icon, label: text, href }) => {
                const current = isCurrent(pathname, href);
                const content = (
                  <>
                    <Icon name={icon} />
                    <span className={label}>{text}</span>
                  </>
                );
                const layout = `flex h-11 items-center gap-3 rounded-xl text-sm ${collapsed ? "justify-center" : "px-3"}`;
                return (
                  <li key={text} title={collapsed ? text : undefined}>
                    {href ? (
                      <Link
                        href={href}
                        aria-current={current ? "page" : undefined}
                        className={`${layout} ${current ? "bg-barra-activa font-semibold text-white" : "hover:bg-barra-activa/50"}`}
                      >
                        {content}
                        {current && !collapsed && (
                          <svg viewBox="0 0 6 10" aria-hidden className="w-1.5 fill-none stroke-current stroke-[1.5]">
                            <path d="m1 1 4 4-4 4" />
                          </svg>
                        )}
                      </Link>
                    ) : (
                      <span className={layout}>
                        <Icon name={icon} />
                        <span className={collapsed ? "sr-only" : "leading-tight"}>
                          {text}
                          <span className="block text-[11px] opacity-80">Pronto</span>
                        </span>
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
        className="flex cursor-pointer items-center gap-2.5 border-t border-barra-linea pt-6 pb-2 text-left lg:px-0"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#2eb9c2] text-sm font-semibold text-[#044c6d]">
          {initials}
        </span>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-white">{name}</span>
              <span className="block text-[11.5px]">Encargado</span>
            </span>
            <Icon name="mas" className="size-5 rotate-90" />
          </>
        )}
      </button>
    </aside>
  );
}
