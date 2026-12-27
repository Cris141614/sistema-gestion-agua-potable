import { z } from "zod";

export const historySchema = z.strictObject({
  household: z.coerce.number().int().positive().max(2147483647).optional(),
  search: z.string().trim().max(200).default(""),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  kind: z.enum(["created", "data", "status", "meter", "reading"]).optional(),
  actor: z.uuid().optional(),
  page: z.coerce.number().int().positive().max(1_000_000).default(1),
  size: z.coerce.number().int().positive().max(50).default(20),
});

export type HistoryFilters = z.output<typeof historySchema>;
