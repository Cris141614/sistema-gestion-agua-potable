import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Household } from "@/lib/households";

export function useSectors() {
  const { data = [] } = useQuery({ queryKey: ["households"], queryFn: () => api<Household[]>("/households") });
  return [...new Set(data.flatMap(({ sector }) => sector ?? []))].sort();
}
