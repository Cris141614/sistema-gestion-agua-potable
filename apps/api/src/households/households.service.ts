import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq, getTableColumns, isNotNull, sql } from "drizzle-orm";
import { Database } from "../db/database.js";
import { changesBetween } from "../db/changes.js";
import { auditLog, households, meterReadings, meters } from "../db/schema.js";
import type { CreateHousehold, UpdateHousehold } from "./households.schemas.js";

@Injectable()
export class HouseholdsService {
  constructor(private readonly database: Database) {}

  list() {
    const last = this.database.orm
      .selectDistinctOn([meterReadings.meterId], {
        meterId: meterReadings.meterId,
        value: meterReadings.value,
        createdAt: meterReadings.createdAt,
      })
      .from(meterReadings)
      .where(and(eq(meterReadings.status, "valid"), isNotNull(meterReadings.value)))
      .orderBy(meterReadings.meterId, sql`${meterReadings.period} desc nulls last`)
      .as("last_reading");
    return this.database.orm
      .select({
        ...getTableColumns(households),
        meter: { id: meters.id, serial: meters.serial },
        lastReading: { value: last.value, createdAt: last.createdAt },
      })
      .from(households)
      .leftJoin(meters, and(eq(meters.householdId, households.id), eq(meters.isActive, true)))
      .leftJoin(last, eq(last.meterId, meters.id))
      .orderBy(households.number);
  }

  async find(number: number) {
    const [household] = await this.database.orm.select().from(households).where(eq(households.number, number));
    if (!household) throw new NotFoundException();
    const installed = await this.database.orm
      .select()
      .from(meters)
      .where(eq(meters.householdId, household.id))
      .orderBy(desc(meters.isActive), desc(meters.createdAt));
    return { ...household, meters: installed };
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
