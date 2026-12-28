# CLAUDE.md — Sistema de Gestión de Agua Potable

Contexto y reglas para Claude al trabajar en este repositorio. Léelo completo antes de proponer cambios.

## Qué es

PWA para que una organización comunitaria de una aldea de Guatemala (~100 viviendas) administre padrón de viviendas, contadores, lecturas, facturas, pagos, saldos y reportes. La captura de lecturas en campo debe funcionar sin Internet y sincronizar después sin duplicar registros.

## Identidad

- Producto: **Agua Panalvia**, gestión comunitaria de agua potable.
- Organización: **COCODE de Panalvia** (Consejo Comunitario de Desarrollo) · Panalvia, Agua Blanca, Jutiapa.
- Prototipo: [Figma · Agua Panalvia — Prototipo de gestión](https://www.figma.com/design/EyVxdssuZI0e6BRxBmqJgb). Escritorio con barra lateral fija y hojas tipo libreta, móvil para trabajo de campo, tema claro y oscuro.
- Cada pantalla debe quedar igual al prototipo, en claro y oscuro. Si una pantalla no existe en Figma, sigue el mismo estilo; si un dato contradice `SPEC.md`, se copia el diseño con el dato correcto. Las secciones que aún no existen aparecen en el menú como "Pronto".
- Mejoras sobre el prototipo, aprobadas por Cristofer: letra cursiva predeterminada, hoja crema con rayas, notas como pegatinas de papel con cinta (utilidad `pegatina`), hoja que gira de lado al cambiar de página y botón de tema claro u oscuro. Los enlaces para volver llevan `transitionTypes={["volver"]}`.
- Tipografía: una sola letra en toda la aplicación, con los tamaños `--text-*` de `globals.css`. Caveat es la predeterminada y cada persona puede elegir otra con el botón "Letra" (`letras.ts` y `[data-letra]` en `globals.css`). Nunca pongas una letra fija en una pantalla, y comprueba que cada una quepa con las cinco.
- Renglones cada 32 px: el contenido va dentro de `renglones`, los textos sueltos usan `en-renglon` y las filas miden múltiplos de 32. En computadora, cada pantalla cabe sin desplazarse desde 1366 x 650.
- Paleta del logo: Azul Panalvia `#044C6D`, Río `#065F78`, Turquesa `#2EB9C2`, Valle `#41847D`, Verde claro `#A2CBA8`, Sol `#F9B42C`, Crema `#FCF9EF`. Los colores de interfaz salen de las variables `claro/*` y `oscuro/*` del archivo de Figma.

## Fuentes de verdad

| Documento | Para qué |
|---|---|
| `SPEC.md` | Especificación maestra: requisitos, reglas, arquitectura, roadmap y pendientes. Manda sobre todo lo demás. |
| `docs/operaciones/configuracion-github.md` | Ramas, labels, GitHub Project, vistas, automatizaciones y flujo de Issues. |
| `docs/README.md` | Índice de la documentación. |

`SPEC.md` marca cada punto como **Confirmado**, **Propuesto** o **Pendiente**. No trates lo propuesto como decidido ni lo pendiente como resuelto. Si una petición contradice `SPEC.md`, dilo antes de actuar.

## Estado actual

- Etapa: **padrón y lecturas online (Fase 5).** Padrón de viviendas, contadores y lecturas del mes listos en la versión `v0.1.0`. En curso, la versión de prueba (`docs/operaciones/publicacion.md`); sigue el uso sin Internet (Fase 6). La Fase 4 dejó esqueleto, CI, usuarios, roles, autenticación de la API, inicio de sesión y restablecimiento de la contraseña.
- Hecho: repositorio, ramas `main`/`develop` protegidas, labels, GitHub Project con campos/vistas/automatizaciones, Issue #1 de ejemplo, logo, nombre y prototipo en Figma.
- Integraciones activas en GitHub: GitGuardian (secretos) y CodeRabbit (revisión de PR). GitHub Actions corre en cada push y PR. CodeQL y Dependency Review corren en cada PR, y Dependabot propone actualizaciones cada semana. `develop` y `main` exigen `Codigo`, `Base de datos`, `Dependencias` y CodeQL. Pendiente: Sentry.
- Tarifas, mora y recibo confirmados (`SPEC.md` §5). Bloqueante para facturación: confirmar las reglas propuestas y los pendientes de `SPEC.md` §5.
- Actualiza esta sección al cerrar cada etapa.

## Cómo trabajar con Cristofer

- Responde en español, paso a paso, directo y conciso.
- Un paso a la vez: propone el siguiente paso, explica en una línea por qué va ahí y espera confirmación antes de pasar al otro.
- Entrega archivos completos y listos para usar, no fragmentos sueltos.
- Cristofer ejecuta Git y GitHub. Claude redacta Issues, commits y PRs y da los comandos: uno por bloque y con comillas simples.
- Es también un proyecto de aprendizaje: cuando introduzcas una herramienta o patrón nuevo, explica brevemente qué resuelve.

## Reglas que no se rompen

- **No inventes valores de negocio:** tarifas, cargos fijos, multas, moneda, unidad del contador, fechas de ciclo ni políticas de mora. Si faltan, usa un marcador claro y agrégalo a pendientes.
- **Sin datos reales** de vecinos (nombres, teléfonos, deudas, recibos) en código, seeds, Issues, capturas ni Figma.
- **Datos de prueba sin tildes ni caracteres especiales**, solo ASCII, para que cualquier motor los acepte.
- **Secretos fuera de Git.** `service_role` y `DATABASE_URL` solo en el backend y CI. El frontend no tiene secretos ni se conecta a la base. `.env.example` lleva nombres con valores vacíos.
- **Dinero en `numeric` exacto**, nunca `float`.
- **Facturas, pagos y recibos son inmutables:** se corrigen con eventos compensatorios auditables, nunca editando o borrando.
- **Nada de "última escritura gana"** para lecturas, facturas o pagos. Los reintentos usan el mismo `event_id` idempotente.
- **Recargar con F5 nunca duplica:** todo formulario que crea registros envía un UUID propio y el backend lo guarda una sola vez (ejemplo: `use-draft.ts` y `HouseholdsService.create`).
- **No agregues** RabbitMQ, Redis, multi-tenant, microservicios ni dependencias fuera del stack sin un ADR aprobado.
- **No cambies de proveedor** de hosting (Vercel, Render, Supabase) sin un ADR. Dominio, región y planes de pago siguen pendientes.

## Estilo

- **Comentarios en código:** una sola línea que explique qué hace o por qué. Nada de comentarios especulativos ni de relleno.
- **Documentación:** solo notas que expliquen algo que realmente importe.
- **Sin emojis ni iconos** en código, documentación, Issues, PRs ni README. Excepción: los logos de tecnologías en los badges del README.

## Stack

Confirmado: Next.js + TypeScript (solo frontend), NestJS + TypeScript (backend), Tailwind CSS, Supabase (Auth, PostgreSQL, Storage), Drizzle ORM (solo backend), TanStack Query, Zustand (estado de interfaz), Zod, React Hook Form, IndexedDB para offline, Sentry, Supabase CLI en local, GitHub Actions, CodeRabbit.

Hosting: Vercel (frontend), Render (backend) y Supabase, en planes gratuitos al inicio.

Toda ruta de la API exige sesión y rol `encargado` salvo las marcadas con `@Public` (`docs/arquitectura/adr/0003-verificacion-jwt.md`). Toda tabla nueva activa RLS y le da al usuario `backend` solo los permisos que usa; las pruebas corren con ese usuario. La API valida cada entrada con un esquema Zod en `@Body` y `@Param`, y los cambios de datos maestros se anotan en `audit_log` dentro de la misma transacción. En el frontend, `apps/web/src/proxy.ts` exige sesión en todas las páginas y pone la CSP; las peticiones a la API pasan por `apps/web/src/lib/api.ts`. Las páginas con sesión van en `apps/web/src/app/(sistema)/`. Los campos de formulario usan `apps/web/src/app/field.tsx`, con React Hook Form y Zod; `maxLength`, `reject` y `count` topan lo que se escribe.

Toda la lógica de negocio vive en el backend. El frontend muestra datos y llama a la API. Decisión en `docs/arquitectura/adr/0001-backend-nestjs.md`.

Pruebas: Vitest + Testing Library, y Playwright para E2E (`apps/web/e2e/`). Bruno para probar la API a mano (`bruno/`).

Migraciones: solo SQL en `supabase/migrations/`; Drizzle no genera las suyas.

## Flujo Git y GitHub

1. Cada tarea es una Issue creada con las plantillas de `.github/ISSUE_TEMPLATE/` (Tarea o Bug).
2. Rama desde `develop` actualizado: `feature/`, `fix/`, `docs/`, `refactor/`, `test/` o `chore/` + tema en inglés en kebab-case.
3. Commits con Conventional Commits, en inglés y en imperativo: `docs: add product specification`.
4. PR hacia `develop` con la plantilla de `.github/PULL_REQUEST_TEMPLATE.md` y `Closes #n`. `main` y `develop` solo reciben cambios por PR.
5. De `develop` a `main` solo versiones estables, con merge commit.

Labels: una de tipo + una o varias de área. Prioridad y estado van en los campos `Priority` y `Status` del Project, no en labels. No existe campo `Area`.

## Estructura

```text
.
├─ .github/
│  ├─ ISSUE_TEMPLATE/
│  ├─ workflows/
│  └─ PULL_REQUEST_TEMPLATE.md
├─ apps/
│  ├─ web/
│  └─ api/
├─ bruno/
├─ scripts/
├─ supabase/
├─ .env.example
├─ render.yaml
├─ package.json
├─ CLAUDE.md
├─ README.md
├─ SPEC.md
├─ LICENSE
└─ docs/
   ├─ README.md
   ├─ arquitectura/
   │  └─ adr/
   └─ operaciones/
      └─ configuracion-github.md
```

La estructura objetivo completa está en `SPEC.md` §11. Crea cada carpeta cuando reciba su primer archivo real; no uses `.gitkeep` para adelantar carpetas vacías.

## Comandos

Requiere Node.js 24. Los comandos `db:*` requieren Docker abierto y, en Windows, Ubuntu en WSL (`scripts/supabase.mjs`).

| Comando | Para qué |
|---|---|
| `npm install` | Instalar dependencias |
| `npm run dev:web` | Frontend en `http://localhost:3000` |
| `npm run dev:api` | Aplica las migraciones que falten y enciende el backend en `http://localhost:4000`; requiere `db:start` |
| `npm run db:start` y `npm run db:stop` | Supabase local |
| `npm run lint` | Revisar estilo |
| `npm run typecheck` | Revisar tipos |
| `npm run db:status` | Direcciones y claves de Supabase local |
| `npm run db:reset` | Borrar la base local y aplicar las migraciones |
| `npm test` | Pruebas que no necesitan la base |
| `npm run test:integration` | Pruebas de la API contra Supabase local; requiere `db:start` |
| `npm run test:e2e` | Pruebas en un navegador real; compila el frontend y el backend, y requiere `db:start`. Usa Edge en Windows y Google Chrome en Linux y macOS |
| `npm run build` | Compilar |
