import type { RoundRow } from "@/lib/readings";
import { progressOf } from "@/lib/readings";

export function Progress({ households }: { households: RoundRow[] }) {
  const { read, total } = progressOf(households);
  return (
    <progress
      aria-label="Lecturas del mes"
      max={total || 1}
      value={read}
      className="block h-2.5 w-full appearance-none overflow-hidden rounded-full bg-caja [&::-moz-progress-bar]:bg-[light-dark(#0f7c8a,#2eb9c2)] [&::-webkit-progress-bar]:bg-caja [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-[light-dark(#0f7c8a,#2eb9c2)]"
    />
  );
}
