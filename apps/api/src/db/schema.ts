import {
  bigint,
  boolean,
  date,
  integer,
  jsonb,
  pgSchema,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// Tabla de Supabase Auth; aqui solo se consulta
export const sessions = pgSchema("auth").table("sessions", { id: uuid().primaryKey() });

export const profiles = pgTable("profiles", {
  id: uuid().primaryKey(),
  displayName: text("display_name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const userRoles = pgTable(
  "user_roles",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id),
    role: text({ enum: ["encargado"] }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.role] })],
);

export const households = pgTable("households", {
  id: uuid().primaryKey().defaultRandom(),
  number: integer().notNull().unique(),
  holderName: text("holder_name").notNull(),
  reference: text(),
  sector: text(),
  phone: text(),
  notes: text(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const meters = pgTable("meters", {
  id: uuid().primaryKey(),
  householdId: uuid("household_id")
    .notNull()
    .references(() => households.id),
  serial: text(),
  model: text(),
  installedOn: date("installed_on"),
  notes: text(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const meterReadings = pgTable("meter_readings", {
  id: uuid().primaryKey(),
  meterId: uuid("meter_id")
    .notNull()
    .references(() => meters.id),
  kind: text({ enum: ["install", "monthly", "removal"] }).notNull(),
  period: date(),
  value: integer(),
  isDamaged: boolean("is_damaged").notNull().default(false),
  status: text({ enum: ["valid", "review", "replaced", "discarded"] }).notNull().default("valid"),
  replacesId: uuid("replaces_id"),
  reason: text(),
  note: text(),
  actorId: uuid("actor_id")
    .notNull()
    .references(() => profiles.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Changes = Record<string, { from: unknown; to: unknown }>;

export const auditLog = pgTable("audit_log", {
  id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  actorId: uuid("actor_id")
    .notNull()
    .references(() => profiles.id),
  action: text({ enum: ["create", "update"] }).notNull(),
  entity: text({ enum: ["household", "meter", "reading"] }).notNull(),
  entityId: uuid("entity_id").notNull(),
  changes: jsonb().$type<Changes>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
