import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { changesBetween } from "../db/changes.js";
import { Database, type Transaction } from "../db/database.js";
import { auditLog, households, meterReadings, meters } from "../db/schema.js";
import { ReadingsService } from "../readings/readings.service.js";
import type { CreateMeter, UpdateMeter } from "./meters.schemas.js";

@Injectable()
export class MetersService {
  constructor(
    private readonly database: Database,
    private readonly readings: ReadingsService,
  ) {}

  create(actorId: string, number: number, { replacesId, finalReading, initialReading, ...input }: CreateMeter) {
    return this.database.orm.transaction(async (tx) => {
      const { householdId, installed } = await this.lock(tx, number);
      const [saved] = await tx.select().from(meters).where(eq(meters.id, input.id));
      if (saved) {
        const same = (["serial", "model", "installedOn", "notes"] as const).every(
          (key) => (input[key] ?? null) === saved[key],
        );
        const initial = await this.firstReading(tx, saved.id, "install");
        const sameReadings =
          initial === initialReading &&
          Boolean(replacesId) === (initial !== undefined) &&
          (replacesId ? await this.firstReading(tx, replacesId, "removal") : undefined) === finalReading;
        if (!same || !sameReadings || saved.householdId !== householdId) throw new ConflictException({ reason: "saved" });
        return saved;
      }

      const current = installed[0];
      if ((current?.id ?? null) !== replacesId) throw new ConflictException({ reason: "changed" });
      this.checkDate(input.installedOn, current);
      const isChange = Boolean(current);
      if ((finalReading !== undefined) !== isChange || (initialReading !== undefined) !== isChange) {
        throw new BadRequestException();
      }
      await this.checkSerial(tx, input.serial);

      if (current) {
        await this.readings.add(tx, actorId, { meterId: current.id, kind: "removal", value: finalReading! });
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
      if (current) await this.readings.add(tx, actorId, { meterId: input.id, kind: "install", value: initialReading! });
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

  // Lo que se escribio al cambiar el contador, aunque despues se haya corregido
  private async firstReading(tx: Transaction, meterId: string, kind: "install" | "removal") {
    const [reading] = await tx
      .select({ value: meterReadings.value })
      .from(meterReadings)
      .where(and(eq(meterReadings.meterId, meterId), eq(meterReadings.kind, kind)))
      .orderBy(asc(meterReadings.createdAt))
      .limit(1);
    return reading?.value;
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
