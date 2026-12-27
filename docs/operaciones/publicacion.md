# Publicar la versión de prueba

La versión de prueba usa **solo datos inventados**. Se actualiza sola con cada versión que llega a `main`.

| Parte | Proveedor | Región | Configuración |
|---|---|---|---|
| Base de datos y Auth | Supabase | East US (North Virginia) | Panel, según esta guía |
| Backend | Render | Virginia | [render.yaml](../../render.yaml) |
| Frontend | Vercel | Washington, D.C. (predeterminada) | [apps/web/vercel.json](../../apps/web/vercel.json) |

Las contraseñas y claves se escriben solo en el panel de cada proveedor y se guardan en un gestor de contraseñas. No van en Git, Issues ni mensajes.

## 1. Supabase

1. Crear el proyecto con el plan gratuito y poner su código en `remotes.production` de `supabase/config.jsonc`. El código es la primera parte de su dirección, `https://REFERENCIA.supabase.co`.
2. En **Project Settings**, **Integrations**, conectar este repositorio con **Working directory** `.`, rama de producción `main` y **Deploy to production** activado. **Automatic branching** queda apagado: es de pago.
3. Publicar una versión en `main`. Supabase crea las tablas y aplica los ajustes: registro público cerrado, contraseña de 12 caracteres, conexión cifrada obligatoria y API de datos apagada.
4. En **SQL Editor**, ponerle una contraseña propia y larga, solo con letras y números, al usuario del backend:

```sql
alter role backend with login password 'CONTRASENA_DEL_BACKEND';
```

5. En **JWT Keys**, comprobar que la llave de firma en uso sea ES256.
6. Crear la cuenta de prueba según [usuarios.md](usuarios.md).

## 2. Render

1. Crear un **Blueprint** con este repositorio y la rama `main`.
2. Escribir los valores que pide:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | La cadena de **Connect**, **Session pooler**, en Supabase, con tres cambios: el usuario `postgres` pasa a `backend`, la contraseña es la del backend y al final se agrega `?sslmode=verify-full&sslrootcert=supabase-ca.crt` |
| `SUPABASE_URL` | `https://REFERENCIA.supabase.co` |
| `CORS_ORIGIN` | La dirección del frontend en Vercel, sin barra al final |

3. Abrir la dirección del servicio con `/health` al final. Debe responder `{"status":"ok"}`.

`supabase-ca.crt` son los certificados raíz públicos de Supabase, para comprobar que la conexión llega a su servidor.

## 3. Vercel

1. Importar el repositorio con **Root Directory** en `apps/web`.
2. En **Environments**, **Production**, comprobar que la rama sea `main`.
3. Agregar las variables para **Production** y publicar:

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://REFERENCIA.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | La clave **publishable** de Supabase, nunca la **secret** |
| `NEXT_PUBLIC_API_URL` | La dirección del servicio en Render |
| `NEXT_PUBLIC_TEST_VERSION` | `true` |

4. Poner la dirección del frontend en `CORS_ORIGIN` de Render y en `auth.site_url` de `remotes.production`.

Estos valores quedan dentro de la página al compilar: después de cambiar uno hay que volver a publicar.

## 4. Comprobar

- Entrar desde el teléfono, crear una vivienda inventada y anotar una lectura.
- Instalar la aplicación: en Android, menú de Chrome, **Instalar aplicación**; en iPhone, Safari, **Compartir**, **Agregar a inicio**.

## Cuando un cambio trae una migración

Al llegar a `main`, Supabase la aplica y Render espera a que pase el CI para publicar el backend. Las migraciones deben servir también al backend anterior, que sigue encendido durante esos minutos. Si la de Supabase falla, se ve en su panel y hay que corregirla con otra migración.

## Límites conocidos

- Supabase deja hasta 30 intentos seguidos de entrar por conexión y ese máximo no se puede bajar. La versión local no aplica este límite.
- Render duerme el servicio tras 15 minutos sin uso; la primera carga tarda cerca de un minuto.
- Supabase pausa el proyecto tras 7 días sin actividad. Se reactiva en su panel.
- Sin servicio SMTP, **Olvidé mi contraseña** no envía el correo al encargado. El responsable técnico la cambia en el panel.
- No hay respaldos: por eso no se guardan datos reales.
