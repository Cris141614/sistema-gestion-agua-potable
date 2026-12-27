"use client";

import Link from "next/link";
import { useRef } from "react";
import { signOut } from "@/lib/api";
import { Icon } from "./nav-icon";
import { sections } from "./nav";

export function AccountMenu({ id, name }: { id: string; name: string }) {
  const menu = useRef<HTMLDivElement>(null);
  return (
    <div
      id={id}
      ref={menu}
      popover="auto"
      className="tarjeta fixed inset-auto right-3 bottom-20 max-h-[calc(100dvh-7rem)] w-64 overflow-y-auto p-2 text-tinta shadow-lg lg:right-auto lg:bottom-24 lg:left-6"
    >
      <div className="border-b border-linea pb-2 lg:hidden">
        <p className="px-3 py-2 font-bold">{name}</p>
        {sections
          .flatMap(({ items }) => items)
          .map(({ icon, label, href }) =>
            href ? (
              <Link
                key={label}
                href={href}
                transitionTypes={href === "/" ? ["volver"] : undefined}
                onClick={() => menu.current?.hidePopover()}
                className="flex min-h-10 items-center gap-3 rounded-lg px-3"
              >
                <Icon name={icon} />
                {label}
              </Link>
            ) : (
              <p key={label} className="flex min-h-10 items-center gap-3 px-3 text-suave">
                <Icon name={icon} />
                <span className="flex-1">{label}</span>
                <span className="text-xs">Pronto</span>
              </p>
            ),
          )}
      </div>
      <button onClick={() => signOut()} className="min-h-11 w-full cursor-pointer rounded-lg px-3 text-left font-medium">
        Salir
      </button>
    </div>
  );
}
