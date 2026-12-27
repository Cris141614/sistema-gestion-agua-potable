-- Cada fila es un contador instalado en una vivienda; al cambiarlo, el anterior deja de estar activo
create table public.meters (
  id uuid primary key,
  household_id uuid not null references public.households (id) on delete restrict,
  serial text check (serial <> '' and serial = upper(serial)),
  model text,
  installed_on date,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index meters_household_idx on public.meters (household_id);
create unique index meters_active_household_key on public.meters (household_id) where is_active;
create unique index meters_active_serial_key on public.meters (serial) where is_active;

alter table public.audit_log
  drop constraint audit_log_entity_check,
  add constraint audit_log_entity_check check (entity in ('household', 'meter'));

-- Sin politicas: con RLS activo, solo el backend puede leer o escribir
alter table public.meters enable row level security;
