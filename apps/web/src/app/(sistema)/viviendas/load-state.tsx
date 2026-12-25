export function LoadState({ failed, retry }: { failed: boolean; retry: () => void }) {
  if (!failed) return <p role="status">Cargando...</p>;
  return (
    <div className="flex flex-col items-start gap-4">
      <p role="alert">No se pudo cargar. Revisa tu Internet y prueba de nuevo.</p>
      <button onClick={retry} className="boton-hoja boton-principal">
        Probar de nuevo
      </button>
    </div>
  );
}
