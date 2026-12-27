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

## Crear o restablecer la contraseña

El encargado entra en **Olvidé mi contraseña** desde el inicio de sesión, recibe un enlace en su correo y escribe la contraseña nueva. Así también reemplaza la contraseña con la que se creó su cuenta.

En local no se envían correos reales; se leen en Mailpit, en `http://127.0.0.1:54324`.

Si el encargado pierde acceso a su correo, el responsable técnico cambia el correo de la cuenta en el panel, después de confirmar su identidad en persona o por teléfono.

## Desactivar una cuenta

Pierde el acceso en la siguiente petición:

```sql
update public.profiles set is_active = false
where id = (select id from auth.users where email = 'correo@example.com');
```

## En el proyecto alojado

`supabase/config.jsonc` también configura el proyecto alojado, con las diferencias de `remotes.production`. Ver [publicacion.md](publicacion.md).

Para restablecer la contraseña por correo también hay que:

- Configurar el servicio SMTP. Sin él, el plan gratuito no deja cambiar los correos.
- Quitar `email.template` de `remotes.production`, para que se publique `supabase/templates/recovery.html`, y ponerle ahí el asunto en español.
