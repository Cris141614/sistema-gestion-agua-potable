# Agua Panalvia · Sistema de Gestión de Agua Potable

Aplicación web progresiva (PWA) del **COCODE de Panalvia** (Agua Blanca, Jutiapa) para administrar el servicio comunitario de agua potable: padrón de viviendas y contadores, lecturas, facturación, pagos, saldos y reportes. La captura de lecturas en campo funciona sin Internet y se sincroniza al recuperar la conexión.

## Estado

En organización y documentación. Todavía no hay código: primero se cierran las reglas de negocio y el diseño.

## Documentación

| Documento | Contenido |
|---|---|
| [SPEC.md](SPEC.md) | Especificación maestra: requisitos, reglas, arquitectura y roadmap |
| [docs/](docs/README.md) | Índice de la documentación técnica |
| [Configuración de GitHub](docs/operaciones/configuracion-github.md) | Ramas, labels, GitHub Project y flujo de trabajo |

## Stack previsto

Next.js, TypeScript, Tailwind CSS, Supabase (Auth, PostgreSQL y Storage), Drizzle ORM, TanStack Query, IndexedDB, Docker Compose y GitHub Actions.

## Cómo se trabaja

Cada tarea es una Issue del [GitHub Project](https://github.com/users/Cris141614/projects/7). Se trabaja en una rama desde `develop` y se integra con un Pull Request. `main` recibe solo versiones estables.

## Licencia

[MIT](LICENSE)
