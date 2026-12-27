-- Los roles son de todo el servidor y siguen ahi aunque se borre la base
do $$
begin
  if not exists (select from pg_roles where rolname = 'backend') then
    -- Sin contrasena no puede entrar; se le pone a mano en cada proyecto alojado
    create role backend nologin bypassrls;
  end if;
end
$$;

-- Permite usar sus permisos desde la conexion local de postgres
grant backend to postgres;

-- Unico dato de Supabase Auth que la API necesita; se ejecuta con los permisos de postgres
create function public.is_session_open(session_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select from auth.sessions where id = session_id) $$;

revoke execute on function public.is_session_open from public, anon, authenticated, service_role;
grant execute on function public.is_session_open to backend;

grant usage on schema public to backend;
grant select on public.profiles, public.user_roles to backend;
grant select, insert, update on public.households, public.meters to backend;
-- Lo registrado no se borra ni se edita; una lectura solo cambia de estado
grant select, insert on public.audit_log, public.meter_readings to backend;
grant update (status) on public.meter_readings to backend;
