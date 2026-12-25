create table public.households (
  id uuid primary key default gen_random_uuid(),
  number integer not null unique check (number > 0),
  holder_name text not null check (length(trim(holder_name)) > 0),
  reference text,
  phone text check (phone ~ '^[0-9]{8}$'),
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Solo se agregan filas; guarda los valores anteriores y nuevos de cada cambio
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid not null references public.profiles (id) on delete restrict,
  action text not null check (action in ('create', 'update')),
  entity text not null check (entity in ('household')),
  entity_id uuid not null,
  changes jsonb not null,
  created_at timestamptz not null default now()
);

create index audit_log_entity_idx on public.audit_log (entity, entity_id);

-- Sin politicas: con RLS activo, solo el backend puede leer o escribir
alter table public.households enable row level security;
alter table public.audit_log enable row level security;
