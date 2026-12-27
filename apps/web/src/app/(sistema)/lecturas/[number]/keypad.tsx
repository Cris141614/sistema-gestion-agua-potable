const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "borrar"];

// Teclas grandes para escribir la lectura en el telefono
export function Keypad({ onKey, onErase }: { onKey: (digit: string) => void; onErase: () => void }) {
  return (
    <div role="group" aria-label="Teclas" className="grid grid-cols-3 gap-2 lg:hidden">
      {keys.map((key) =>
        key ? (
          <button
            key={key}
            type="button"
            aria-label={key === "borrar" ? "Borrar" : undefined}
            onClick={() => (key === "borrar" ? onErase() : onKey(key))}
            className="flex h-12 cursor-pointer items-center justify-center rounded-lg border border-linea bg-campo text-xl font-bold text-titulo active:bg-caja"
          >
            {key === "borrar" ? (
              <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-current stroke-2">
                <path d="M9 5h12v14H9l-6-7zM12 9l5 6M17 9l-5 6" />
              </svg>
            ) : (
              key
            )}
          </button>
        ) : (
          <span key="vacio" />
        ),
      )}
    </div>
  );
}
