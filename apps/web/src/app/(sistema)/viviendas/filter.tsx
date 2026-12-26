import type { ReactNode } from "react";

interface FilterProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

export function Filter({ label, value, onChange, children }: FilterProps) {
  return (
    <span className="relative max-w-full text-sm font-semibold text-titulo lg:max-w-60">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full cursor-pointer appearance-none rounded-lg border border-linea bg-campo pr-7 pl-3 lg:pr-9 lg:pl-3.5"
      >
        {children}
      </select>
      <svg
        viewBox="0 0 10 6"
        aria-hidden
        className="pointer-events-none absolute top-5.5 right-3 w-2.5 lg:right-3.5 fill-none stroke-current stroke-[1.5]"
      >
        <path d="m1 1 4 4 4-4" />
      </svg>
    </span>
  );
}
