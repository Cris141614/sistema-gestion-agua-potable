export function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-[13px] font-medium ${isActive ? "bg-bien text-en-bien" : "bg-aviso text-en-aviso"}`}
    >
      {isActive ? "Activa" : "Inactiva"}
    </span>
  );
}
