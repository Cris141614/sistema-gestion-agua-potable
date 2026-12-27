import type { Changes } from "./schema.js";

// Valores anterior y nuevo de cada campo que cambia
export function changesBetween<T extends object>(current: T, input: Partial<T>) {
  const changes: Changes = {};
  for (const key of Object.keys(input) as (keyof T & string)[]) {
    if (input[key] !== current[key]) changes[key] = { from: current[key], to: input[key] };
  }
  return changes;
}
