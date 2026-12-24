import { boolean, pgSchema, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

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
