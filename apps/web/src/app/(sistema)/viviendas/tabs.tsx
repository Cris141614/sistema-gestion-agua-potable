import Link from "next/link";

interface TabsProps {
  label: string;
  tabs: { label: string; href?: string; back?: boolean }[];
}

// La viñeta sin enlace es la pagina actual
export function Tabs({ label, tabs }: TabsProps) {
  return (
    <nav aria-label={label} className="flex h-8 gap-2 self-end text-sm leading-8 whitespace-nowrap">
      {tabs.map(({ label, href, back }) =>
        href ? (
          <Link
            key={label}
            href={href}
            transitionTypes={back ? ["volver"] : undefined}
            className="relative rounded-t-lg bg-caja px-5 font-medium text-suave after:absolute after:-inset-y-1.5 after:inset-x-0 hover:text-titulo"
          >
            {label}
          </Link>
        ) : (
          <span key={label} aria-current="page" className="rounded-t-lg bg-campo px-5 font-bold text-titulo">
            {label}
          </span>
        ),
      )}
    </nav>
  );
}
