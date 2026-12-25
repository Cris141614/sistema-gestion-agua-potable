import type { ReactNode } from "react";
import { ThemeToggle } from "./theme-toggle";

interface PageHeaderProps {
  section: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}

const dateFormat = new Intl.DateTimeFormat("es-GT", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "America/Guatemala",
});

export function PageHeader({ section, title, subtitle, action }: PageHeaderProps) {
  return (
    <header className="pb-4">
      <div className="hidden h-11 items-center justify-between text-suave lg:flex">
        <p className="rotulo">Libreta comunitaria&nbsp; / &nbsp;{section}</p>
        <div className="flex items-center gap-4">
          <p className="text-xs">{dateFormat.format(new Date())}</p>
          <ThemeToggle />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-4xl leading-12 font-bold text-titulo">{title}</h1>
          <p className="min-h-6 text-sm leading-6 text-suave">{subtitle}</p>
        </div>
        {action}
      </div>
    </header>
  );
}
