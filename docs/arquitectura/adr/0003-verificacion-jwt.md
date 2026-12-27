# ADR 0003: Verificación del JWT y acceso a la base desde el backend

- **Estado:** Aceptado
- **Fecha:** 2026-12-23
- **Issue:** #40

## Contexto

El ADR 0001 decide que NestJS verifica el JWT de Supabase y es el único que accede a PostgreSQL. Falta elegir con qué librerías y cómo se cierra el acceso por defecto.

## Decisión

- **jose** verifica la firma, el emisor, la audiencia y el vencimiento del JWT con las llaves públicas de Supabase. Solo se acepta el algoritmo ES256.
- **postgres** es el conector que usa Drizzle para PostgreSQL.
- Toda ruta exige sesión, cuenta activa y rol `encargado`, salvo las marcadas con `@Public`.
- El rol y el estado de la cuenta se leen de la base en cada petición, no del token. Así, desactivar una cuenta tiene efecto de inmediato.
- También se comprueba en cada petición que la sesión del token siga abierta en `auth.sessions`. Sin esto, un token robado serviría hasta una hora después de cerrar la sesión o cambiar la contraseña.
- Las tablas tienen RLS sin políticas y sin permisos para el navegador.

## Consecuencias

- El proyecto de Supabase alojado debe firmar con una llave ES256; el secreto compartido antiguo (HS256) no funciona.
- Cada petición privada hace dos consultas pequeñas a la base. Con un solo usuario no es un problema.
- El backend se conecta con el usuario `backend`, de permisos mínimos (Issue #69). No lee las tablas de Supabase Auth: la función `is_session_open` solo le responde si una sesión sigue abierta.

## Alternativas consideradas

- **Verificar con `supabase-js`:** agrega Storage y Realtime, que el backend no usa para esto. Se descarta.
- **Guardar el rol dentro del token:** evita la consulta, pero un cambio de rol tarda hasta que el token vence. Se descarta.
