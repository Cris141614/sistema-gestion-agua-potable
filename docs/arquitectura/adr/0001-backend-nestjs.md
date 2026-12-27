# ADR 0001: Backend en NestJS y Next.js solo como frontend

- **Estado:** Aceptado
- **Fecha:** 2026-12-04
- **Issue:** #10

## Contexto

La primera versión de la SPEC ponía la lógica de servidor dentro de Next.js, con Server Actions o Route Handlers. Se quiere que toda la lógica de negocio, los permisos y los secretos vivan en un servicio separado del frontend, con límites claros entre lo que corre en el navegador y lo que corre en el servidor.

## Decisión

- **Frontend:** Next.js con TypeScript y Tailwind, solo interfaz. Usa la clave pública de Supabase para iniciar sesión y llama a la API del backend. No tiene secretos ni acceso a la base de datos.
- **Backend:** NestJS con TypeScript. Expone una API REST, verifica el JWT de Supabase y concentra reglas de negocio, permisos, sincronización offline, auditoría y acceso a datos con Drizzle.
- **Compartido:** esquemas Zod y tipos en `packages/shared`, usados por los formularios (React Hook Form) y por la validación del backend.
- **Estado en el cliente:** TanStack Query para datos del servidor, Zustand para estado de interfaz e IndexedDB para datos offline y la cola de salida.
- **Monitoreo:** Sentry en frontend y backend.
- **Hosting inicial:** Vercel para el frontend, Render para el backend y Supabase para Auth, PostgreSQL y Storage, en planes gratuitos.

## Consecuencias

- Los secretos y la lógica quedan fuera del navegador por diseño, no por disciplina.
- Hay dos aplicaciones que construir, probar y desplegar, en un monorepo con `apps/web`, `apps/api` y `packages/shared`.
- El backend debe configurar CORS para el dominio del frontend, rate limit y verificación del JWT.
- Render Free duerme el backend tras 15 minutos sin uso; la primera petición tarda cerca de un minuto. La sincronización offline lo tolera porque reintenta.
- Supabase Free no tiene respaldos automáticos; hay que programar respaldos propios antes de producción.
- Vercel Hobby es solo para uso no comercial; confirmar que aplica antes de producción.

## Alternativas consideradas

- **Lógica dentro de Next.js (Server Actions o Route Handlers):** un solo despliegue y menos configuración, pero mezcla frontend y backend en la misma aplicación. Se descarta por preferencia de separación clara.
