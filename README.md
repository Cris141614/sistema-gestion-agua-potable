<div align="center">

<img src="docs/assets/marca/banner.png" alt="Agua Panalvia: gestión comunitaria de agua potable del COCODE de Panalvia, Agua Blanca, Jutiapa" width="100%">

<br>

[![Estado: en desarrollo](https://img.shields.io/badge/estado-en%20desarrollo-F9B42C?style=flat-square)](SPEC.md)
[![Fase 5](https://img.shields.io/badge/fase-5%20%C2%B7%20padr%C3%B3n%20y%20lecturas-2EB9C2?style=flat-square)](https://github.com/users/Cris141614/projects/7)
[![PWA offline](https://img.shields.io/badge/PWA-offline--first-41847D?style=flat-square)](SPEC.md)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-044C6D?style=flat-square)](LICENSE)

</div>

# Agua Panalvia · Sistema de Gestión de Agua Potable

Aplicación web progresiva (PWA) del **COCODE de Panalvia** (Agua Blanca, Jutiapa) para administrar el servicio comunitario de agua potable: padrón de viviendas y contadores, lecturas, facturación, pagos, saldos y reportes. La captura de lecturas en campo funcionará sin Internet y se sincronizará al recuperar la conexión.

## Qué incluye

| Módulo | Para qué |
|---|---|
| Padrón | Viviendas y contadores de la comunidad |
| Lecturas | Captura en campo, también sin Internet |
| Facturación | Facturas de cada período (tarifas confirmadas en el SPEC) |
| Pagos y saldos | Registro de pagos y estado de cuenta |
| Reportes | Resúmenes del servicio y de la cartera |

## Estado

En desarrollo, todavía sin publicar en Internet.

- **Listo:** inicio de sesión, restablecer la contraseña, viviendas, contadores, lecturas del mes con conexión, historial de cambios y calendario.
- **Falta:** uso sin Internet, facturación, pagos y reportes.

## Correr en local

Requiere [Node.js 24](https://nodejs.org).

```bash
npm install
```

La base de datos local requiere [Docker Desktop](https://www.docker.com/products/docker-desktop/) abierto. En Windows también requiere Ubuntu en WSL (`wsl --install -d Ubuntu`), porque el sistema puede bloquear el programa de Supabase para Windows:

```bash
npm run db:start
```

El backend necesita la base y un archivo `apps/api/.env` con las variables de [.env.example](.env.example). `npm run db:status` muestra los valores locales, y `CORS_ORIGIN` es `http://localhost:3000`. Queda en `http://localhost:4000/health`:

```bash
npm run dev:api
```

El frontend necesita `apps/web/.env.local`, también con las variables de [.env.example](.env.example); `NEXT_PUBLIC_API_URL` es `http://localhost:4000`. Queda en `http://localhost:3000`:

```bash
npm run dev:web
```

Para entrar hace falta [crear un usuario](docs/operaciones/usuarios.md). Las peticiones de `bruno/` se abren con [Bruno](https://www.usebruno.com).

## Documentación

| Documento | Contenido |
|---|---|
| [SPEC.md](SPEC.md) | Especificación maestra: requisitos, reglas, arquitectura y roadmap |
| [docs/](docs/README.md) | Índice de la documentación técnica |
| [Configuración de GitHub](docs/operaciones/configuracion-github.md) | Ramas, labels, GitHub Project y flujo de trabajo |

## Stack previsto

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=flat-square&logo=drizzle&logoColor=black)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?style=flat-square&logo=reactquery&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-443E38?style=flat-square&logo=react&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white)
![React Hook Form](https://img.shields.io/badge/React_Hook_Form-EC5990?style=flat-square&logo=reacthookform&logoColor=white)
![Sentry](https://img.shields.io/badge/Sentry-362D59?style=flat-square&logo=sentry&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat-square)
![Bruno](https://img.shields.io/badge/Bruno-F4AA41?style=flat-square&logo=bruno&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render&logoColor=black)

Frontend en Next.js con TypeScript, Tailwind CSS, TanStack Query, Zustand, React Hook Form, Zod e IndexedDB, desplegado en Vercel. Backend en NestJS con Drizzle ORM, desplegado en Render. Supabase para Auth, PostgreSQL y Storage. Sentry para errores, Supabase CLI en local y GitHub Actions para CI.

## Cómo se trabaja

Cada tarea es una Issue del [GitHub Project](https://github.com/users/Cris141614/projects/7). Se trabaja en una rama desde `develop` y se integra con un Pull Request. `main` recibe solo versiones estables.

## Licencia

[MIT](LICENSE)

---

<div align="center">
<img src="docs/assets/marca/logo.png" alt="Logo de Agua Panalvia" width="64"><br>
<sub>COCODE de Panalvia · Agua Blanca, Jutiapa</sub>
</div>
