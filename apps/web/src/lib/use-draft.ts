import { useEffect, useState } from "react";

// Recargar conserva lo escrito y su id, para que un guardado repetido no duplique; salir de la pagina lo borra
export function useDraft<T extends object>(key: string, initial: T) {
  const [draft] = useState<T & { id: string }>(() => {
    const stored = sessionStorage.getItem(key);
    return stored ? JSON.parse(stored) : { ...initial, id: crypto.randomUUID() };
  });

  useEffect(() => {
    sessionStorage.setItem(key, JSON.stringify(draft));
    return () => sessionStorage.removeItem(key);
  }, [key, draft]);

  const keep = (changes: Partial<T>) => sessionStorage.setItem(key, JSON.stringify({ ...draft, ...changes }));
  return { draft, keep };
}
