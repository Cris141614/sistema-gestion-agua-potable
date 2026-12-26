import { useQuery } from "@tanstack/react-query";
import { ApiError, api } from "@/lib/api";
import type { HouseholdDetail } from "@/lib/households";

export function useHousehold(number: string) {
  const query = useQuery({
    queryKey: ["households", number],
    queryFn: () => api<HouseholdDetail>(`/households/${number}`),
  });
  return { ...query, missing: query.error instanceof ApiError && [400, 404].includes(query.error.status) };
}
