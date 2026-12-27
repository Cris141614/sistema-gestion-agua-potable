import { randomUUID } from "node:crypto";
import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { and, asc, eq, getTableColumns, inArray, sql } from "drizzle-orm";
import { Database, type Transaction } from "../db/database.js";
import { auditLog, type Changes, households, meterReadings, meters, profiles } from "../db/schema.js";
import { measure, openPeriod, problemWith } from "./readings.rules.js";
import type { CorrectReading, CreateReading } from "./readings.schemas.js";

type NewReading = Omit<typeof meterReadings.$inferInsert, "id" | "actorId" | "status"> & { id?: string; value: number | null };

@Injectable()
export class ReadingsService {
  constructor(private readonly database: Database) {}

  // Las viviendas activas con su lectura del mes abierto
  async list() {
    const period = openPeriod();
    const homes = await this.database.orm
      .select({
        id: households.id,
        number: households.number,
        holderName: households.holderName,
        reference: households.reference,
        sector: households.sector,
        meter: { id: meters.id, serial: meters.serial },
      })
      .from(households)
      .leftJoin(meters, and(eq(meters.householdId, households.id), eq(meters.isActive, true)))
      .where(eq(households.isActive, true))
      .orderBy(households.number);
    // Basta desde la ultima lectura de un mes anterior; lo mas antiguo no cambia el consumo de este mes
    const rows = await this.rows(sql`${meterReadings.status} in ('valid', 'review') and (
      ${meterReadings.period} is null or ${meterReadings.status} = 'review' or ${meterReadings.period} >= coalesce((
        select max(r.period) from meter_readings r join meters m on m.id = r.meter_id
        where m.household_id = ${meters.householdId} and r.status = 'valid' and r.value is not null and r.period < ${period}
      ), '-infinity'::date))`);

    return {
      period,
      households: homes.map(({ id, ...home }) => {
        const { reading, previous, candidates } = this.view(
          rows.filter(({ householdId }) => householdId === id),
          home.meter?.id,
          period,
        );
        const status = candidates.length
          ? "review"
          : reading
            ? reading.value === null
              ? "missed"
              : "read"
            : home.meter
              ? "pending"
              : "no-meter";
        return {
          ...home,
          status: status as "review" | "missed" | "read" | "pending" | "no-meter",
          previous: (reading ? reading.previous : previous)?.value ?? null,
          value: reading?.value ?? null,
          consumption: reading?.consumption ?? null,
          isInitial: reading?.isInitial ?? false,
          isDamaged: reading?.isDamaged ?? false,
          reason: reading?.value === null ? reading.reason : null,
        };
      }),
    };
  }

  async find(number: number) {
    const [household] = await this.database.orm
      .select({
        id: households.id,
        number: households.number,
        holderName: households.holderName,
        reference: households.reference,
        sector: households.sector,
        isActive: households.isActive,
        meter: { id: meters.id, serial: meters.serial },
      })
      .from(households)
      .leftJoin(meters, and(eq(meters.householdId, households.id), eq(meters.isActive, true)))
      .where(eq(households.number, number));
    if (!household) throw new NotFoundException();
    const { id, meter, ...data } = household;
    const period = openPeriod();
    const rows = await this.rows(and(eq(meters.householdId, id), inArray(meterReadings.status, ["valid", "review"])));
    return { period, household: data, meter, ...this.view(rows, meter?.id, period) };
  }

  async create(actorId: string, number: number, input: CreateReading) {
    await this.database.orm.transaction(async (tx) => {
      const { household, rows } = await this.lock(tx, number);
      const saved = await this.saved(tx, input.id);
      if (saved) {
        const same = (["meterId", "period", "value", "isDamaged", "note"] as const).every((key) => input[key] === saved[key]);
        if (!same || (input.value === null && input.reason !== saved.reason) || saved.replacesReading) {
          throw new ConflictException({ reason: "saved" });
        }
        return;
      }

      if (input.period !== openPeriod()) throw new ConflictException({ reason: "period" });
      if (!household.isActive || household.meterId !== input.meterId) throw new ConflictException({ reason: "changed" });
      const candidates = rows.filter(({ status }) => status === "review");
      if (candidates.some(({ period }) => period !== input.period)) throw new ConflictException({ reason: "review" });
      const current = rows.find(({ status, period }) => status === "valid" && period === input.period);
      const taken = current && current.value !== null ? [current] : candidates;
      // Quien no pudo leer no contradice a quien si leyo, y dos personas pueden anotar el mismo numero
      if (taken.length && input.value === null) throw new ConflictException({ reason: "read" });
      // Si el contador se cambio despues de leerlo, los metros del nuevo se cuentan el mes siguiente
      if (taken.some(({ meterId }) => meterId !== input.meterId)) throw new ConflictException({ reason: "read" });
      if (taken.some(({ value }) => value === input.value)) {
        // Guarda su id para que un reintento tardio no abra otra revision
        await tx.insert(meterReadings).values({ ...input, kind: "monthly", actorId, status: "discarded" });
        return;
      }
      if (taken.length) {
        await this.check(tx, { ...input, kind: "monthly", createdAt: new Date() });
        // Se conservan las dos lecturas hasta que alguien decida cual vale
        if (current) await tx.update(meterReadings).set({ status: "review" }).where(eq(meterReadings.id, current.id));
        await this.insert(tx, actorId, { ...input, kind: "monthly" }, "create", "review");
        return;
      }
      // Repetir el mismo motivo no agrega nada
      if (current && input.value === null && input.reason === current.reason) return;
      if (current) await tx.update(meterReadings).set({ status: "replaced" }).where(eq(meterReadings.id, current.id));
      await this.add(tx, actorId, { ...input, kind: "monthly", replacesId: current?.id });
    });
    return this.find(number);
  }

  async correct(actorId: string, number: number, id: string, input: CorrectReading) {
    await this.database.orm.transaction(async (tx) => {
      const { rows } = await this.lock(tx, number);
      const saved = await this.saved(tx, input.id);
      if (saved) {
        const same = (["value", "isDamaged", "reason", "note"] as const).every((key) => input[key] === saved[key]);
        if (!same || saved.replacesId !== id) throw new ConflictException({ reason: "saved" });
        return;
      }

      const original = rows.find((row) => row.id === id);
      if (!original) throw new ConflictException({ reason: "changed" });
      if (original.status === "review") throw new ConflictException({ reason: "review" });
      // Sin lectura no hay nada que corregir, salvo la final de un contador que no se pudo leer
      if (original.value === null && original.kind === "monthly") throw new ConflictException({ reason: "changed" });
      await tx.update(meterReadings).set({ status: "replaced" }).where(eq(meterReadings.id, id));
      const { meterId, kind, period } = original;
      await this.add(tx, actorId, { ...input, meterId, kind, period, replacesId: id }, original.value);
    });
    return this.find(number);
  }

  async choose(actorId: string, number: number, id: string, reason: string) {
    await this.database.orm.transaction(async (tx) => {
      const { rows } = await this.lock(tx, number);
      const chosen = rows.find((row) => row.id === id);
      if (!chosen) throw new ConflictException({ reason: "changed" });
      if (chosen.status === "valid") return;
      await this.check(tx, chosen);
      const others = rows.filter((row) => row.status === "review" && row.id !== id).map((row) => row.id);
      if (others.length) await tx.update(meterReadings).set({ status: "discarded" }).where(inArray(meterReadings.id, others));
      await tx.update(meterReadings).set({ status: "valid" }).where(eq(meterReadings.id, id));
      await this.audit(tx, actorId, "update", id, {
        status: { from: "review", to: "valid" },
        value: { from: null, to: chosen.value },
        reason: { from: null, to: reason },
      });
    });
    return this.find(number);
  }

  // Agrega una lectura valida despues de revisarla; quien llama ya bloqueo los contadores
  async add(tx: Transaction, actorId: string, input: NewReading, corrected?: number | null) {
    const reading = { id: randomUUID() as string, isDamaged: false, period: null, createdAt: new Date(), ...input };
    await this.check(tx, reading);
    await this.insert(tx, actorId, reading, corrected === undefined ? "create" : "update", "valid", corrected);
  }

  private async check(tx: Transaction, reading: Parameters<typeof problemWith>[0]) {
    const others = await tx
      .select()
      .from(meterReadings)
      .where(and(eq(meterReadings.meterId, reading.meterId), inArray(meterReadings.status, ["valid", "review"])));
    // Un contador con lecturas por revisar no se puede cambiar
    if (reading.kind === "removal" && others.some(({ status }) => status === "review")) {
      throw new ConflictException({ reason: "review" });
    }
    const problem = problemWith(
      reading,
      others.filter(({ status }) => status === "valid"),
    );
    if (problem) throw new ConflictException(problem);
  }

  private async insert(
    tx: Transaction,
    actorId: string,
    reading: NewReading & { id: string },
    action: "create" | "update",
    status: "valid" | "review",
    before: number | null = null,
  ) {
    await tx.insert(meterReadings).values({ ...reading, actorId, status });
    const { value, reason, note, isDamaged } = reading;
    await this.audit(tx, actorId, action, reading.id, {
      value: { from: before, to: value },
      ...(reason && { reason: { from: null, to: reason } }),
      ...(note && { note: { from: null, to: note } }),
      ...(isDamaged && { isDamaged: { from: false, to: true } }),
      ...(status === "review" && { status: { from: null, to: status } }),
    });
  }

  private audit(tx: Transaction, actorId: string, action: "create" | "update", entityId: string, changes: Changes) {
    return tx.insert(auditLog).values({ actorId, action, entity: "reading", entityId, changes });
  }

  // El mismo bloqueo de MetersService pone en fila las lecturas y los cambios de contador
  private async lock(tx: Transaction, number: number) {
    await tx.execute(sql`lock table ${meters} in share row exclusive mode`);
    const [household] = await tx
      .select({ id: households.id, isActive: households.isActive, meterId: meters.id })
      .from(households)
      .leftJoin(meters, and(eq(meters.householdId, households.id), eq(meters.isActive, true)))
      .where(eq(households.number, number));
    if (!household) throw new NotFoundException();
    const rows = await this.rows(
      and(eq(meters.householdId, household.id), inArray(meterReadings.status, ["valid", "review"])),
      tx,
    );
    return { household, rows };
  }

  private async saved(tx: Transaction, id: string) {
    const [saved] = await tx.select().from(meterReadings).where(eq(meterReadings.id, id));
    if (!saved) return;
    // Una correccion tambien reemplaza a otra, pero siempre con motivo y con lectura
    return { ...saved, replacesReading: saved.replacesId !== null && saved.value !== null && saved.reason !== null };
  }

  private rows(where: ReturnType<typeof and>, db: Database["orm"] | Transaction = this.database.orm) {
    return db
      .select({ ...getTableColumns(meterReadings), householdId: meters.householdId, actor: profiles.displayName })
      .from(meterReadings)
      .innerJoin(meters, eq(meters.id, meterReadings.meterId))
      .innerJoin(profiles, eq(profiles.id, meterReadings.actorId))
      .where(where)
      .orderBy(
        asc(meters.createdAt),
        sql`array_position(array['install', 'monthly', 'removal'], ${meterReadings.kind})`,
        asc(meterReadings.period),
        asc(meterReadings.createdAt),
      );
  }

  private view(rows: Awaited<ReturnType<ReadingsService["rows"]>>, meterId: string | undefined, period: string) {
    const { entries, next } = measure(rows.filter(({ status }) => status === "valid"));
    const { previous, carried, consumptionOf } = next(meterId);
    return {
      previous,
      carried,
      reading: entries.find((entry) => entry.period === period) ?? null,
      candidates: rows
        .filter(({ status }) => status === "review")
        .map((row) => ({ ...row, consumption: consumptionOf(row) })),
      readings: entries,
    };
  }
}
