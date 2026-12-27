import { Injectable } from "@nestjs/common";
import { and, count, desc, eq, exists, gte, inArray, lt, or, type SQL, sql } from "drizzle-orm";
import { Database } from "../db/database.js";
import { auditLog, households, meterReadings, meters, profiles } from "../db/schema.js";
import type { HistoryFilters } from "./history.schemas.js";

// Sin tildes ni mayusculas, igual que el buscador de viviendas
const plain = (value: unknown) => sql`regexp_replace(normalize(lower(${value}), NFD), '[\\u0300-\\u036f]', '', 'g')`;
const contains = (value: unknown, text: string) => sql`strpos(${plain(value)}, ${plain(sql`${text}::text`)}) > 0`;
const startOfDay = (date: string, days = 0) => sql`(${date}::date + ${days}::int)::timestamp at time zone 'America/Guatemala'`;

const kinds: Record<NonNullable<HistoryFilters["kind"]>, SQL | undefined> = {
  created: and(eq(auditLog.entity, "household"), eq(auditLog.action, "create")),
  data: and(eq(auditLog.entity, "household"), sql`${auditLog.changes} - 'isActive' <> '{}'::jsonb`),
  status: and(eq(auditLog.entity, "household"), sql`${auditLog.changes} -> 'isActive' is not null`),
  meter: eq(auditLog.entity, "meter"),
  reading: eq(auditLog.entity, "reading"),
};

function matches(text: string) {
  return or(
    /^\d+$/.test(text) ? sql`${households.number}::text = ${text.replace(/^0+/, "")}` : undefined,
    contains(sql`concat_ws(' ', ${households.holderName}, ${households.reference})`, text),
    // Un numero corto busca la serie exacta, para no confundirla con el numero de otra vivienda
    /^\d{1,3}$/.test(text) ? eq(meters.serial, text) : contains(sql`coalesce(${meters.serial}, '')`, text),
  );
}

@Injectable()
export class HistoryService {
  constructor(private readonly database: Database) {}

  async list({ household, search, from, to, kind, actor, page, size }: HistoryFilters) {
    const { orm } = this.database;
    const ofReading = and(eq(auditLog.entity, "reading"), eq(meterReadings.id, auditLog.entityId));
    const ofMeter = and(
      inArray(auditLog.entity, ["meter", "reading"]),
      eq(meters.id, sql`coalesce(${meterReadings.meterId}, ${auditLog.entityId})`),
    );
    const ofHousehold = eq(households.id, sql`coalesce(${meters.householdId}, ${auditLog.entityId})`);
    const where = and(
      household ? eq(households.number, household) : undefined,
      search ? matches(search) : undefined,
      from ? gte(auditLog.createdAt, startOfDay(from)) : undefined,
      to ? lt(auditLog.createdAt, startOfDay(to, 1)) : undefined,
      kind && kinds[kind],
      actor ? eq(auditLog.actorId, actor) : undefined,
    );

    const [[{ total } = { total: 0 }], actors] = await Promise.all([
      orm
        .select({ total: count() })
        .from(auditLog)
        .leftJoin(meterReadings, ofReading)
        .leftJoin(meters, ofMeter)
        .innerJoin(households, ofHousehold)
        .where(where),
      orm
        .select({ id: profiles.id, name: profiles.displayName })
        .from(profiles)
        .where(exists(orm.select({ id: auditLog.id }).from(auditLog).where(eq(auditLog.actorId, profiles.id))))
        .orderBy(profiles.displayName),
    ]);
    // Si el filtro dejo menos paginas, se muestra la ultima que existe
    const current = Math.min(page, Math.max(1, Math.ceil(total / size)));
    const entries = await orm
      .select({
        id: auditLog.id,
        action: auditLog.action,
        entity: auditLog.entity,
        changes: auditLog.changes,
        createdAt: auditLog.createdAt,
        actor: profiles.displayName,
        serial: meters.serial,
        reading: { kind: meterReadings.kind, period: meterReadings.period },
        household: { number: households.number, holderName: households.holderName, reference: households.reference },
      })
      .from(auditLog)
      .innerJoin(profiles, eq(profiles.id, auditLog.actorId))
      .leftJoin(meterReadings, ofReading)
      .leftJoin(meters, ofMeter)
      .innerJoin(households, ofHousehold)
      .where(where)
      .orderBy(desc(auditLog.id))
      .limit(size)
      .offset((current - 1) * size);
    return { entries, total, page: current, actors };
  }
}
