import type { ReactNode } from "react";
import { HeaderTools } from "./header-tools";

interface PageHeaderProps {
  section: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}

export function PageHeader({ section, title, subtitle, action }: PageHeaderProps) {
  return (
    <header className="pb-4">
      <div className="hidden h-11 items-center justify-between text-suave lg:flex">
        <p className="rotulo">Libreta comunitaria&nbsp; / &nbsp;{section}</p>
        <HeaderTools />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 lg:flex-nowrap">
        <div className="min-w-0">
          <h1 className="-mb-1 line-clamp-2 pr-2 pb-1 text-4xl leading-12 font-bold wrap-anywhere text-titulo lg:line-clamp-1">{title}</h1>
          <p className="line-clamp-2 min-h-6 pr-1 text-sm leading-6 wrap-anywhere text-suave lg:line-clamp-1">{subtitle}</p>
        </div>
        {action}
      </div>
    </header>
  );
}
