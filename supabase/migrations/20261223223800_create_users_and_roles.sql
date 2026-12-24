-- Ninguna tabla nueva queda abierta al navegador
alter default privileges in schema public revoke all on tables from anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  display_name text not null check (length(trim(display_name)) > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete restrict,
  role text not null check (role in ('encargado')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- Sin politicas: con RLS activo, solo el backend puede leer o escribir
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
