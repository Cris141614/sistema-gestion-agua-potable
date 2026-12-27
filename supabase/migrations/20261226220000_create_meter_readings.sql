-- Una lectura no se edita: al corregirla se agrega otra y la original cambia de estado
create table public.meter_readings (
  id uuid primary key,
  meter_id uuid not null references public.meters (id) on delete restrict,
  -- install y removal son la lectura inicial y la final de un cambio de contador
  kind text not null check (kind in ('install', 'monthly', 'removal')),
  -- Primer dia del mes que se lee
  period date check (extract(day from period) = 1),
  -- Metros cubicos enteros; vacio cuando no se pudo leer
  value integer check (value between 0 and 9999999),
  is_damaged boolean not null default false,
  status text not null default 'valid' check (status in ('valid', 'review', 'replaced', 'discarded')),
  replaces_id uuid unique references public.meter_readings (id) on delete restrict,
  reason text,
  note text,
  actor_id uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  check ((kind = 'monthly') = (period is not null)),
  check (value is not null or kind = 'removal' or (kind = 'monthly' and reason is not null)),
  check (not is_damaged or (kind = 'monthly' and value is not null))
);

create unique index meter_readings_valid_key on public.meter_readings (meter_id, kind, period) nulls not distinct
  where status = 'valid';
create index meter_readings_meter_idx on public.meter_readings (meter_id);

alter table public.audit_log
  drop constraint audit_log_entity_check,
  add constraint audit_log_entity_check check (entity in ('household', 'meter', 'reading'));

-- Sin politicas: con RLS activo, solo el backend puede leer o escribir
alter table public.meter_readings enable row level security;
