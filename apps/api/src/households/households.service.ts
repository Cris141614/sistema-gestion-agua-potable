import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq, getTableColumns, inArray, or, sql } from "drizzle-orm";
import { Database } from "../db/database.js";
import { changesBetween } from "../db/changes.js";
import { auditLog, households, meters, profiles } from "../db/schema.js";
import type { CreateHousehold, UpdateHousehold } from "./households.schemas.js";

@Injectable()
export class HouseholdsService {
  constructor(private readonly database: Database) {}

  list() {
    return this.database.orm
      .select({ ...getTableColumns(households), meter: { id: meters.id, serial: meters.serial } })
      .from(households)
      .leftJoin(meters, and(eq(meters.householdId, households.id), eq(meters.isActive, true)))
      .orderBy(households.number);
  }

  find(number: number) {
    // Una sola foto de la base evita mezclar datos viejos con un historial mas nuevo
    return this.database.orm.transaction(
      async (tx) => {
        const [household] = await tx.select().from(households).where(eq(households.number, number));
        if (!household) throw new NotFoundException();

        const installed = await tx
          .select()
          .from(meters)
          .where(eq(meters.householdId, household.id))
          .orderBy(desc(meters.isActive), desc(meters.createdAt));
        const ids = installed.map(({ id }) => id);
        const history = await tx
          .select({
            id: auditLog.id,
            action: auditLog.action,
            entity: auditLog.entity,
            serial: meters.serial,
            changes: auditLog.changes,
            createdAt: auditLog.createdAt,
            actor: profiles.displayName,
          })
          .from(auditLog)
          .innerJoin(profiles, eq(profiles.id, auditLog.actorId))
          .leftJoin(meters, eq(meters.id, auditLog.entityId))
          .where(
            or(
              and(eq(auditLog.entity, "household"), eq(auditLog.entityId, household.id)),
              and(eq(auditLog.entity, "meter"), inArray(auditLog.entityId, ids)),
            ),
          )
          .orderBy(desc(auditLog.id));
        return { ...household, meters: installed, history };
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

      const changes = changesBetween(current, input);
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
