"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isCurrent } from "./nav";
import { Icon, type IconName } from "./nav-icon";

const items: { icon: IconName; label: string; href?: string }[] = [
  { icon: "inicio", label: "Inicio", href: "/" },
  { icon: "ruta", label: "Ruta", href: "/lecturas" },
  { icon: "cobros", label: "Cobrar" },
];
const layout = "flex h-13 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-xs text-suave";

export function BottomNav({ menuId }: { menuId: string }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="menu-inferior fixed inset-x-0 bottom-0 z-10 flex gap-1 border-t border-linea bg-campo px-3 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] lg:hidden"
    >
      {items.map(({ icon, label, href }) =>
        href ? (
          <Link
            key={label}
            href={href}
            transitionTypes={href === "/" ? ["volver"] : undefined}
            aria-current={isCurrent(pathname, href) ? "page" : undefined}
            className={`${layout} aria-[current=page]:bg-bien aria-[current=page]:font-semibold aria-[current=page]:text-titulo`}
          >
            <Icon name={icon} className="size-5" />
            {label}
          </Link>
        ) : (
          <span key={label} className={`${layout} opacity-60`}>
            <Icon name={icon} className="size-5" />
            {label}
            <span className="sr-only">, pronto</span>
          </span>
        ),
      )}
      <button popoverTarget={menuId} className={`${layout} cursor-pointer`}>
        <Icon name="mas" className="size-5" />
        Más
      </button>
    </nav>
  );
}
