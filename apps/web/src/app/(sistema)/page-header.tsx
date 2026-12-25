import type { ReactNode } from "react";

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
    <>
      <div className="hidden items-center justify-between text-suave lg:flex">
        <p className="rotulo">Libreta comunitaria&nbsp; / &nbsp;{section}</p>
        <p className="text-xs">{dateFormat.format(new Date())}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 lg:mt-4">
        <div>
          <h1 className="font-title text-3xl leading-tight font-bold text-titulo lg:text-4xl">{title}</h1>
          <p className="text-sm text-suave">{subtitle}</p>
        </div>
        {action}
      </div>
    </>
  );
}
