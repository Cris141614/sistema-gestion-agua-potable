"use client";

import { useSyncExternalStore } from "react";

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)");

function isDark() {
  const { tema } = document.documentElement.dataset;
  return tema ? tema === "oscuro" : systemDark().matches;
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-tema"] });
  const system = systemDark();
  system.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    system.removeEventListener("change", onChange);
  };
}

function toggle() {
  const tema = isDark() ? "claro" : "oscuro";
  document.documentElement.dataset.tema = tema;
  // El servidor lee la cookie para pintar el tema desde el primer momento
  document.cookie = `tema=${tema}; path=/; max-age=31536000; samesite=lax`;
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  return (
    <button
      onClick={toggle}
      className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-linea bg-campo px-3.5 text-sm font-semibold text-titulo"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-4.5 fill-none stroke-current stroke-[1.8] [stroke-linecap:round]">
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
          </>
        ) : (
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />
        )}
      </svg>
      {dark ? "Tema claro" : "Tema oscuro"}
    </button>
  );
}
