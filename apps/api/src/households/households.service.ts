import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq, sql } from "drizzle-orm";
import { Database } from "../db/database.js";
import { auditLog, type Changes, households, profiles } from "../db/schema.js";
import type { CreateHousehold, UpdateHousehold } from "./households.schemas.js";

@Injectable()
export class HouseholdsService {
  constructor(private readonly database: Database) {}

  list() {
    return this.database.orm.select().from(households).orderBy(households.number);
  }

  find(number: number) {
    // Una sola foto de la base evita mezclar datos viejos con un historial mas nuevo
    return this.database.orm.transaction(
      async (tx) => {
        const [household] = await tx.select().from(households).where(eq(households.number, number));
        if (!household) throw new NotFoundException();

        const history = await tx
          .select({
            id: auditLog.id,
            action: auditLog.action,
            changes: auditLog.changes,
            createdAt: auditLog.createdAt,
            actor: profiles.displayName,
          })
          .from(auditLog)
          .innerJoin(profiles, eq(profiles.id, auditLog.actorId))
          .where(and(eq(auditLog.entity, "household"), eq(auditLog.entityId, household.id)))
          .orderBy(desc(auditLog.id));
        return { ...household, history };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }

  create(actorId: string, input: CreateHousehold) {
    return this.database.orm.transaction(async (tx) => {
      // El bloqueo evita que dos altas simultaneas reciban el mismo numero o repitan el id
      await tx.execute(sql`lock table ${households} in share row exclusive mode`);
      const [saved] = await tx.select().from(households).where(eq(households.id, input.id));
      if (saved) {
        const same = (["holderName", "reference", "sector", "phone", "notes"] as const).every(
          (key) => (input[key] ?? null) === saved[key],
        );
        if (!same) throw new ConflictException({ number: saved.number });
        return saved;
      }

      const [household] = await tx
        .insert(households)
        .values({ ...input, number: sql`(select coalesce(max(${households.number}), 0) + 1 from ${households})` })
        .returning();
      await tx
        .insert(auditLog)
        .values({ actorId, action: "create", entity: "household", entityId: household!.id, changes: {} });
      return household!;
    });
  }

  update(actorId: string, number: number, input: UpdateHousehold) {
    return this.database.orm.transaction(async (tx) => {
      const [current] = await tx.select().from(households).where(eq(households.number, number)).for("update");
      if (!current) throw new NotFoundException();

      const changes: Changes = {};
      for (const key of Object.keys(input) as (keyof UpdateHousehold)[]) {
        if (input[key] !== current[key]) changes[key] = { from: current[key], to: input[key] };
      }
      if (!Object.keys(changes).length) return current;

      const [updated] = await tx
        .update(households)
        .set({ ...input, updatedAt: sql`now()` })
        .where(eq(households.id, current.id))
        .returning();
      await tx
        .insert(auditLog)
        .values({ actorId, action: "update", entity: "household", entityId: current.id, changes });
      return updated!;
    });
  }
}
