# Documentación

Documentación técnica oficial del proyecto. Si se edita en Obsidian, los cambios llegan aquí mediante Pull Request para que quede historial.

## Documentos actuales

| Documento | Contenido |
|---|---|
| [SPEC.md](../SPEC.md) | Especificación maestra del producto |
| [requisitos/reglas-negocio.md](requisitos/reglas-negocio.md) | Reglas de negocio confirmadas y elementos pendientes de evidencia |
| [requisitos/respuestas-cocode-2026-12-04.md](requisitos/respuestas-cocode-2026-12-04.md) | Registro original de respuestas del COCODE |
| [operaciones/configuracion-github.md](operaciones/configuracion-github.md) | Configuración de GitHub y flujo de trabajo |
| [arquitectura/adr/0001-backend-nestjs.md](arquitectura/adr/0001-backend-nestjs.md) | ADR 0001: backend en NestJS, hosting y seguridad |
| [arquitectura/adr/0002-respaldos-google-drive.md](arquitectura/adr/0002-respaldos-google-drive.md) | ADR 0002: respaldos cifrados en Google Drive |
| [arquitectura/adr/0003-verificacion-jwt.md](arquitectura/adr/0003-verificacion-jwt.md) | ADR 0003: verificación del JWT y acceso a la base |
| [operaciones/usuarios.md](operaciones/usuarios.md) | Crear y desactivar usuarios |
| [operaciones/publicacion.md](operaciones/publicacion.md) | Publicar la versión de prueba en Supabase, Render y Vercel |

## Dónde está cada tema en SPEC.md

| Tema | Sección |
|---|---|
| Alcance y límites | §2 |
| Roles y permisos | §3 |
| Requisitos funcionales | §4 |
| Reglas de negocio confirmadas y pendientes | §5 y [nota de reglas](requisitos/reglas-negocio.md) |
| Flujos operativos | §6 |
| PWA, interfaz y pantallas | §7 |
| Arquitectura | §8 |
| Offline y sincronización | §9 |
| Modelo de datos | §10 |
| Estructura del repositorio | §11 |
| Entorno local | §12 |
| Seguridad y privacidad | §13 |
| Hosting y despliegue | §16 |
| Pruebas | §15 |
| Roadmap | §19 |
| Decisiones pendientes | §21 |

## Carpetas previstas

Se crean cuando reciben su primer documento, según `SPEC.md` §11:

| Carpeta | Contenido |
|---|---|
| `requisitos/` | Requisitos funcionales y no funcionales, reglas de negocio, decisiones pendientes |
| `ux-ui/` | Inventario de pantallas, flujos y sistema visual |
| `arquitectura/` | Arquitectura general, offline, modelo de datos y `adr/` |
| `diagramas/` | Fuentes Mermaid y enlaces a diagrams.net |
| `seguridad/` | Amenazas, privacidad y políticas |
| `operaciones/` | GitHub, CI/CD, respaldos y despliegue |
| `manuales/` | Manuales de lecturista, tesorería y administración |
