import postgres from "postgres";
import { afterAll, expect, test } from "vitest";

const client = postgres(process.env.DATABASE_URL!);

afterAll(() => client.end());

test.each([
  "delete from public.audit_log",
  "update public.audit_log set changes = '{}'",
  "delete from public.meter_readings",
  "update public.meter_readings set value = 1",
  "delete from public.households",
  "delete from public.meters",
  "update public.user_roles set role = 'encargado'",
  "insert into public.profiles (id, display_name) values (gen_random_uuid(), 'Ana')",
  "select encrypted_password from auth.users",
  "select user_id from auth.sessions",
])("el usuario de la API no puede hacer: %s", async (statement) => {
  await expect(client.unsafe(statement)).rejects.toMatchObject({ code: "42501" });
});

test("el usuario de la API no puede cambiar las tablas ni crear otras", async () => {
  await expect(client.unsafe("alter table public.households add column extra text")).rejects.toMatchObject({
    code: "42501",
  });
  await expect(client.unsafe("create table public.extra (id int)")).rejects.toMatchObject({ code: "42501" });
});
