import { useEffect, useState } from "react";

interface Draft<T> {
  id: string;
  values?: T;
}

// Recargar conserva lo escrito y su id, para que un guardado repetido no duplique; salir de la pagina lo borra
export function useDraft<T>(key: string) {
  const [draft] = useState<Draft<T>>(() => {
    const stored = sessionStorage.getItem(key);
    return stored ? JSON.parse(stored) : { id: crypto.randomUUID() };
  });

  useEffect(() => {
    sessionStorage.setItem(key, JSON.stringify(draft));
    return () => sessionStorage.removeItem(key);
  }, [key, draft]);

  return { ...draft, keep: (values: T) => sessionStorage.setItem(key, JSON.stringify({ id: draft.id, values })) };
}
