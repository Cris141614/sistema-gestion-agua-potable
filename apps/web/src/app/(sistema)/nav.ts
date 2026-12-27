import type { IconName } from "./nav-icon";

interface NavItem {
  icon: IconName;
  label: string;
  // Sin href, la seccion todavia no existe
  href?: string;
}

export const sections: { title: string; items: NavItem[] }[] = [
  {
    title: "Registro",
    items: [
      { icon: "inicio", label: "Inicio", href: "/" },
      { icon: "viviendas", label: "Viviendas", href: "/viviendas" },
      { icon: "lecturas", label: "Lecturas", href: "/lecturas" },
    ],
  },
  {
    title: "Finanzas",
    items: [
      { icon: "facturacion", label: "Facturación" },
      { icon: "cobros", label: "Cobros" },
      { icon: "reportes", label: "Reportes" },
    ],
  },
  {
    title: "Administración",
    items: [
      { icon: "usuarios", label: "Usuarios y roles" },
      { icon: "configuracion", label: "Configuración" },
    ],
  },
];

export const isCurrent = (pathname: string, href?: string) =>
  href === "/" ? pathname === "/" : Boolean(href) && (pathname === href || pathname.startsWith(`${href}/`));
