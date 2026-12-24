# Crear y desactivar usuarios

Nadie puede registrarse solo. El responsable técnico crea cada cuenta en Supabase; los pasos son iguales en local y en el proyecto alojado.

En local, el panel está en `http://127.0.0.1:54323` después de `npm run db:start`.

## Crear al encargado

1. En **Authentication**, **Users**, **Add user**, escribir el correo y una contraseña, y marcar **Auto Confirm User**. La contraseña debe tener 12 caracteres como mínimo, con mayúscula, minúscula, número y signo especial.
2. En **SQL Editor**, cambiar el correo y ejecutar:

```sql
with nuevo as (
  insert into public.profiles (id, display_name)
  select id, 'Encargado' from auth.users where email = 'correo@example.com'
  returning id
)
insert into public.user_roles (user_id, role)
select id, 'encargado' from nuevo;
```

## Desactivar una cuenta

Pierde el acceso en la siguiente petición:

```sql
update public.profiles set is_active = false
where id = (select id from auth.users where email = 'correo@example.com');
```

## En el proyecto alojado

`supabase/config.jsonc` solo configura Supabase local. En el panel del proyecto alojado hay que desactivar el registro público, exigir las mismas reglas de contraseña y usar llaves de firma ES256.
