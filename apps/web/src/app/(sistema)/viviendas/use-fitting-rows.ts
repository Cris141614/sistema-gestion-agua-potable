import { useSyncExternalStore } from "react";

const rowHeight = 64;

function onResize(change: () => void) {
  window.addEventListener("resize", change);
  return () => window.removeEventListener("resize", change);
}

// Filas que caben sin desplazar la pagina; 388 y 622 es lo que ocupa el resto de la pantalla
export const useFittingRows = () =>
  useSyncExternalStore(
    onResize,
    () => {
      const rest = window.matchMedia("(min-width: 64rem)").matches ? 388 : 622;
      return Math.min(50, Math.max(4, Math.floor((window.innerHeight - rest) / rowHeight)));
    },
    () => 4,
  );
