import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { changesBetween } from "../db/changes.js";
import { Database } from "../db/database.js";
import { auditLog, households, meters } from "../db/schema.js";
import type { CreateMeter, UpdateMeter } from "./meters.schemas.js";

type Transaction = Parameters<Parameters<Database["orm"]["transaction"]>[0]>[0];

@Injectable()
export class MetersService {
  constructor(private readonly database: Database) {}

  create(actorId: string, number: number, { replacesId, ...input }: CreateMeter) {
    return this.database.orm.transaction(async (tx) => {
      const { householdId, installed } = await this.lock(tx, number);
      const [saved] = await tx.select().from(meters).where(eq(meters.id, input.id));
      if (saved) {
        const same = (["serial", "model", "installedOn", "notes"] as const).every(
          (key) => (input[key] ?? null) === saved[key],
        );
        if (!same || saved.householdId !== householdId) throw new ConflictException({ reason: "saved" });
        return saved;
      }

      const current = installed[0];
      if ((current?.id ?? null) !== replacesId) throw new ConflictException({ reason: "changed" });
      this.checkDate(input.installedOn, current);
      await this.checkSerial(tx, input.serial);

      if (current) {
        await tx.update(meters).set({ isActive: false, updatedAt: sql`now()` }).where(eq(meters.id, current.id));
        await tx.insert(auditLog).values({
          actorId,
          action: "update",
          entity: "meter",
          entityId: current.id,
          changes: { isActive: { from: true, to: false } },
        });
      }
      const [meter] = await tx.insert(meters).values({ ...input, householdId }).returning();
      await tx.insert(auditLog).values({ actorId, action: "create", entity: "meter", entityId: input.id, changes: {} });
      return meter!;
    });
  }

  update(actorId: string, number: number, id: string, input: UpdateMeter) {
    return this.database.orm.transaction(async (tx) => {
      const { installed } = await this.lock(tx, number);
      const [current, previous] = installed;
      // Los contadores anteriores solo se consultan
      if (current?.id !== id) throw new NotFoundException();

      const changes = changesBetween(current, input);
      if (!Object.keys(changes).length) return current;
      if (changes.installedOn) this.checkDate(input.installedOn, previous);
      if (changes.serial) await this.checkSerial(tx, input.serial, id);

      const [updated] = await tx
        .update(meters)
        .set({ ...input, updatedAt: sql`now()` })
        .where(eq(meters.id, id))
        .returning();
      await tx.insert(auditLog).values({ actorId, action: "update", entity: "meter", entityId: id, changes });
      return updated!;
    });
  }

  // El bloqueo pone en fila los cambios para que dos a la vez no repitan serie ni dejen dos contadores en uso
  private async lock(tx: Transaction, number: number) {
    await tx.execute(sql`lock table ${meters} in share row exclusive mode`);
    const [household] = await tx.select({ id: households.id }).from(households).where(eq(households.number, number));
    if (!household) throw new NotFoundException();
    const installed = await tx
      .select()
      .from(meters)
      .where(eq(meters.householdId, household.id))
      .orderBy(desc(meters.isActive), desc(meters.createdAt));
    return { householdId: household.id, installed };
  }

  // La fecha del cambio cierra el contador anterior, por eso no puede faltar ni ser mas antigua
  private checkDate(installedOn: string | null | undefined, previous?: { installedOn: string | null }) {
    if (previous && (!installedOn || (previous.installedOn && installedOn < previous.installedOn))) {
      throw new BadRequestException();
    }
  }

  private async checkSerial(tx: Transaction, serial: string | null | undefined, id?: string) {
    if (!serial) return;
    const [used] = await tx
      .select({ number: households.number })
      .from(meters)
      .innerJoin(households, eq(households.id, meters.householdId))
      .where(and(eq(meters.serial, serial), eq(meters.isActive, true), id ? ne(meters.id, id) : undefined));
    if (used) throw new ConflictException({ reason: "serial", number: used.number });
  }
}
