# Configuración de GitHub — Sistema de Gestión de Agua Potable

**Proyecto:** Sistema de Gestión de Agua Potable  
**Repositorio:** `Cris141614/sistema-gestion-agua-potable`  
**GitHub Project:** Sistema de Gestión de Agua Potable — Development Board  
**Rama predeterminada:** `develop`  
**Rama estable:** `main`  
**Estado del documento:** Guía de configuración y verificación  
**Versión:** 1.0

---

# 1. Objetivo

Establecer una configuración profesional de GitHub para administrar el desarrollo del sistema de agua potable.

La organización se divide en:

1. Repositorio.
2. Ramas y protección.
3. GitHub Projects.
4. Estados de tareas.
5. Campos personalizados.
6. Labels.
7. Vistas del proyecto.
8. Filtros y organización.
9. Automatizaciones.
10. Flujo de trabajo.
11. Checklist de verificación.

El objetivo es tener un entorno organizado antes de comenzar el desarrollo del software.

# 2. Información del repositorio

## 2.1 Repositorio

- [x] Repositorio creado.
- [x] Repositorio público.
- [x] Nombre: `sistema-gestion-agua-potable`.
- [x] Rama `main` creada.
- [x] Rama `develop` creada.
- [x] `develop` configurada como rama predeterminada.
- [x] Protección de `main` configurada.
- [x] Protección de `develop` configurada.

Repositorio:

https://github.com/Cris141614/sistema-gestion-agua-potable

## 2.2 Estrategia de ramas

| Rama | Responsabilidad |
|---|---|
| `main` | Versiones estables del sistema |
| `develop` | Integración del desarrollo |

Ramas de trabajo:

| Prefijo | Uso |
|---|---|
| `feature/` | Nuevas funcionalidades |
| `fix/` | Corrección de errores |
| `docs/` | Documentación |
| `refactor/` | Mejoras internas del código |
| `test/` | Pruebas |
| `chore/` | Mantenimiento |

Ejemplos:

```text
feature/user-management
feature/meter-readings
feature/billing-system
fix/invoice-calculation
docs/project-architecture
refactor/database-services
test/billing-calculations
chore/update-dependencies
```

## 2.3 Reglas de protección

Verificar:

- [ ] Bloquear force push.
- [ ] Bloquear eliminación de ramas.
- [ ] Exigir Pull Requests.
- [ ] Exigir verificaciones automáticas.
- [ ] Exigir resolución de conversaciones.
- [ ] Configurar revisiones obligatorias según el equipo disponible.
- [ ] Evitar cambios directos sobre `main`.

---

# 3. GitHub Projects

## 3.1 Nombre del proyecto

`Sistema de Gestión de Agua Potable — Development Board`

## 3.2 Objetivo del Board

Administrar todas las tareas relacionadas con:

- Análisis.
- Requisitos.
- Diseño UX/UI.
- Arquitectura.
- Base de datos.
- Frontend.
- Backend.
- Seguridad.
- DevOps.
- Testing.
- Documentación.
- Despliegue.

Las Issues serán las unidades principales de trabajo.

Los Pull Requests estarán relacionados con las Issues correspondientes.

## 3.3 Configuración general

- [ ] Project vinculado al repositorio.
- [ ] Issues incorporadas al Project.
- [ ] Vista General creada.
- [ ] Campos personalizados creados.
- [ ] Vistas adicionales creadas.
- [ ] Automatizaciones configuradas.

---

# 4. Estados del proyecto (Status)

El campo `Status` será de tipo `Single select`.

Los estados se organizarán en el siguiente orden:

| Orden | Estado | Descripción |
|---:|---|---|
| 1 | No iniciado | Tarea pendiente de comenzar |
| 2 | Listo | Tarea definida y preparada para trabajar |
| 3 | En progreso | Trabajo actualmente en desarrollo |
| 4 | En revisión | Trabajo pendiente de revisión |
| 5 | En pruebas | Funcionalidad en proceso de validación |
| 6 | En aprobación | Pendiente de aprobación final |
| 7 | Terminado | Trabajo completado y aceptado |
| 8 | Bloqueado | No puede avanzar por un impedimento |

## 4.1 Significado de cada estado

### No iniciado

La tarea existe, pero todavía no se ha comenzado.

### Listo

La tarea tiene requisitos claros, alcance definido y criterios de aceptación.

### En progreso

Se está trabajando activamente.

### En revisión

El trabajo está terminado y necesita revisión.

Ejemplo: revisión de un Pull Request.

### En pruebas

Se está comprobando que la funcionalidad cumple los requisitos.

### En aprobación

El trabajo ya pasó las revisiones y pruebas necesarias, pero espera autorización final.

### Terminado

La tarea cumple todos sus criterios de aceptación.

### Bloqueado

Existe un impedimento que impide continuar.

Ejemplos:

- Falta una decisión administrativa.
- Existe una dependencia pendiente.
- Hay un problema técnico.
- Se necesita información adicional.

## 4.2 Reglas de transición

```text
No iniciado
     |
     v
   Listo
     |
     v
 En progreso
     |
     v
 En revisión
     |
     v
  En pruebas
     |
     v
 En aprobación
     |
     v
  Terminado
```

El estado `Bloqueado` puede utilizarse cuando una tarea no puede continuar y posteriormente regresar al estado que corresponda.

Una tarea puede volver a `En progreso` si una revisión o prueba detecta problemas.

**Importante:** cerrar una Issue no debe sustituir la validación de sus criterios de aceptación.

---

# 5. Campos personalizados (Custom Fields)

Los campos personalizados permitirán organizar las tareas sin crear etiquetas innecesarias.

## 5.1 Campo Priority

Tipo: `Single select`

| Valor | Significado |
|---|---|
| Critical | Problema crítico que necesita atención inmediata |
| High | Trabajo de alta importancia |
| Medium | Importancia normal |
| Low | Puede esperar |

Colores sugeridos:

| Valor | Color |
|---|---|
| Critical | Rojo |
| High | Naranja |
| Medium | Azul |
| Low | Gris |

## 5.2 Campo Size

Tipo: `Single select`

Representa el tamaño o esfuerzo estimado de una tarea.

| Valor | Significado | Ejemplo |
|---|---|---|
| XS | Extra pequeño | Corregir un texto |
| S | Pequeño | Agregar un campo |
| M | Mediano | Crear un módulo |
| L | Grande | Implementar facturación |
| XL | Extra grande | Sincronización offline completa |

## 5.3 Campo Phase

Tipo: `Single select`

Organiza las tareas por las fases del roadmap de `SPEC.md` §19. Si el roadmap cambia, se actualiza primero `SPEC.md` y después este campo.

| Valor | Fase |
|---|---|
| Fase 1 | Cerrar reglas de negocio |
| Fase 2 | Requisitos y diseño |
| Fase 3 | Preparar repositorio y documentación |
| Fase 4 | Base técnica y auth |
| Fase 5 | Padrón y lecturas online |
| Fase 6 | Offline-first |
| Fase 7 | Tarifas, facturas, pagos y recibos |
| Fase 8 | Reportes, auditoría y piloto |
| Fase 9 | Despliegue y operación |

## 5.4 Campo Start date

Tipo: `Date`

Fecha en que se espera comenzar una tarea o fase.

## 5.5 Campo Target date

Tipo: `Date`

Fecha objetivo para terminar una tarea.

## 5.6 Resumen de campos

| Campo | Tipo |
|---|---|
| Status | Single select |
| Priority | Single select |
| Size | Single select |
| Phase | Single select |
| Start date | Date |
| Target date | Date |

**No crear un campo Area:** las etiquetas técnicas ya cumplirán esa función.

---

# 6. Labels del repositorio

Las etiquetas se utilizarán para identificar el tipo de trabajo y las áreas afectadas.

Cada etiqueta tendrá:

- Nombre.
- Descripción.
- Color.
- Uso definido.

Los colores se expresan en HEX sin el símbolo `#` al introducirlos en GitHub.

## 6.1 Categoría: tipo de trabajo

| Label | Color HEX | Descripción |
|---|---|---|
| `feature` | `0E8A16` | Nueva funcionalidad del sistema |
| `bug` | `D73A4A` | Error o comportamiento inesperado |
| `task` | `1D76DB` | Tarea general de desarrollo |
| `documentation` | `0075CA` | Creación o modificación de documentación |
| `refactor` | `5319E7` | Mejora interna del código sin cambiar su comportamiento esperado |
| `security` | `B60205` | Trabajo relacionado con seguridad |
| `testing` | `FBCA04` | Pruebas y aseguramiento de calidad |
| `maintenance` | `C5DEF5` | Mantenimiento técnico del proyecto |

## 6.2 Categoría: áreas del sistema

| Label | Color HEX | Descripción |
|---|---|---|
| `frontend` | `1D76DB` | Interfaz y componentes del usuario |
| `backend` | `0052CC` | Lógica de negocio y servicios del servidor |
| `database` | `5319E7` | PostgreSQL, esquema, consultas y migraciones |
| `authentication` | `D93F0B` | Autenticación, sesiones y gestión de usuarios |
| `offline-sync` | `0E8A16` | Almacenamiento local y sincronización offline |
| `billing` | `B60205` | Facturación y cálculo de tarifas |
| `meter-readings` | `006B75` | Lecturas y administración de contadores |
| `payments` | `5319E7` | Registro y administración de pagos |
| `reports` | `0052CC` | Reportes, estadísticas y exportaciones |
| `ux-ui` | `E99695` | Experiencia de usuario y diseño visual |
| `devops` | `1D76DB` | Automatización, CI/CD y despliegues |
| `infrastructure` | `6A737D` | Infraestructura y servicios externos |

## 6.3 Categoría: colaboración

Se conservarán estas etiquetas predeterminadas:

| Label | Color existente | Descripción |
|---|---|---|
| `good first issue` | `7057FF` | Tarea sencilla para comenzar |
| `help wanted` | `008672` | Se necesita ayuda adicional |
| `question` | `D876E3` | Necesita aclaración o información |
| `duplicate` | `CFD3D7` | Issue duplicada |
| `invalid` | `E4E669` | Solicitud o incidencia no válida |
| `wontfix` | `FFFFFF` | Trabajo que no se realizará |

## 6.4 Etiquetas predeterminadas existentes

En la consulta realizada al repositorio se encontraron inicialmente:

- `accessibility`
- `bug`
- `documentation`
- `duplicate`
- `enhancement`
- `good first issue`
- `help wanted`
- `invalid`
- `question`
- `wontfix`

Se recomienda:

- Conservar `bug`.
- Conservar `documentation`.
- Conservar `good first issue`.
- Conservar `help wanted`.
- Conservar `question`.
- Conservar `duplicate`.
- Conservar `invalid`.
- Conservar `wontfix`.
- Evaluar conservar `accessibility` si se utilizará.
- Utilizar `feature` como etiqueta propia para nuevas funcionalidades, en lugar de duplicar su uso con `enhancement`.

No eliminar etiquetas que todavía estén asignadas a Issues sin revisar primero su utilización.

## 6.5 Reglas de uso de Labels

Una Issue normalmente tendrá:

- Una etiqueta de tipo de trabajo.
- Una o varias etiquetas de área.

Ejemplo:

Issue: Implementar registro de lecturas.

```text
feature
meter-readings
frontend
backend
```

No utilizar etiquetas de prioridad porque Priority ya existe como campo personalizado.

Tampoco utilizar etiquetas para representar estados porque Status ya cumple esa función.

---

# 7. Vistas del GitHub Project

Se crearán cinco vistas independientes que utilizarán los mismos elementos del Project.

## 7.1 Vista General

Nombre: `General`

Diseño: `Board`

Configuración:

| Opción | Valor |
|---|---|
| Diseño | Board |
| Columna por | Status |
| Carriles de natación | Ninguno |
| Ordenar por | Manual |
| Suma de campo | Contar |
| Cortar por | Ninguno |

Campos visibles:

- Título.
- Asignados.
- Estado.
- Priority.
- Labels.
- Size.
- Phase.

Objetivo:

Visualizar el progreso completo del desarrollo.

Esta será la vista principal del proyecto.

## 7.2 Vista Backlog

Nombre: `Backlog`

Diseño: `Table`

Configuración:

| Opción | Valor |
|---|---|
| Diseño | Table |
| Filtro | Status = No iniciado, Listo |
| Ordenar por | Priority |

Campos visibles:

- Título.
- Estado.
- Priority.
- Size.
- Phase.
- Asignados.
- Labels.

Objetivo:

Organizar las tareas que todavía no han comenzado y decidir cuáles se trabajarán próximamente.

## 7.3 Vista Roadmap

Nombre: `Roadmap`

Diseño: `Roadmap`

Configuración:

- Agrupar o visualizar según Phase.
- Utilizar Start date.
- Utilizar Target date.
- Mostrar fechas de trabajo.
- Consultar el avance de las fases.

Objetivo:

Visualizar la planificación general del proyecto y sus fechas.

Nota: si la vista Roadmap no permite agrupar directamente por Phase, se configurará mediante los campos de fecha y se utilizará Phase como campo visible o filtro.

## 7.4 Vista Bugs

Nombre: `Bugs`

Diseño: `Table`

Configuración:

- Filtrar por etiqueta `bug`.
- Mostrar Status.
- Mostrar Priority.
- Mostrar Assignees.
- Mostrar Labels.
- Mostrar Target date.

Objetivo:

Administrar errores, incidencias y correcciones.

## 7.5 Vista My Work

Nombre: `My Work`

Diseño: `Board`

Configuración:

| Opción | Valor |
|---|---|
| Diseño | Board |
| Columna por | Status |
| Carriles de natación | Ninguno |
| Ordenar por | Manual |
| Suma de campo | Contar |
| Cortar por | Ninguno |

Campos visibles:

- Título.
- Asignados.
- Estado.
- Priority.
- Labels.

Filtro:

```text
assignee:@me
```

Objetivo:

Mostrar únicamente las tareas asignadas al usuario actual.

Importante: una Issue sin responsable asignado no aparecerá en My Work.

---

# 8. Resumen de las vistas

| Vista | Diseño | Filtro principal | Objetivo |
|---|---|---|---|
| General | Board | Ninguno | Control general |
| Backlog | Table | No iniciado, Listo | Tareas pendientes |
| Roadmap | Roadmap | Según planificación | Fases y fechas |
| Bugs | Table | Label: bug | Corrección de errores |
| My Work | Board | Assignee: @me | Trabajo personal |

Todas las vistas pertenecen al mismo Project.

No se deben crear Projects independientes para cada vista.

---

# 9. Automatizaciones

Ruta:

`GitHub Project → Settings → Workflows`

Configurar las siguientes automatizaciones disponibles.

| Evento | Acción |
|---|---|
| Item added to project | Status = No iniciado |
| Issue closed | Status = Terminado |
| Issue reopened | Status = En progreso |

La automatización `Issue closed` no distingue el motivo del cierre. Si una Issue se cierra como duplicada o no planificada, quítala o archívala del Project a mano para que no cuente como trabajo terminado.

También configurar, si está disponible:

- Incorporación automática de Issues del repositorio al Project.
- Incorporación de Pull Requests al Project.

## 9.1 Reglas importantes

- No aprobar automáticamente tareas.
- No marcar como terminadas tareas que no cumplen sus criterios.
- Revisar las automatizaciones después de activarlas.
- No sobrescribir manualmente un estado de revisión o pruebas sin una razón.

---

# 10. Convenciones para crear Issues

Cada Issue debe tener una descripción clara.

Plantilla recomendada:

```markdown
## Descripción

Explicar qué se necesita realizar.

## Objetivo

¿Qué se quiere conseguir?

## Alcance

- Función 1
- Función 2
- Función 3

## Criterios de aceptación

- [ ] Criterio 1
- [ ] Criterio 2
- [ ] Criterio 3

## Dependencias

Indicar si depende de otra tarea.

## Referencias

Agregar documentación, diagramas o diseños relacionados.
```

## 10.1 Ejemplo de Issue

Título:

`Implementar registro de lecturas de contadores`

Labels:

```text
feature
meter-readings
frontend
backend
```

Campos:

```text
Status: No iniciado
Priority: High
Size: M
Phase: Fase 5
```

Criterios de aceptación:

- [ ] Identificar la vivienda mediante número de serie.
- [ ] Mostrar lectura anterior.
- [ ] Permitir introducir lectura actual.
- [ ] Validar el consumo.
- [ ] Guardar el registro.
- [ ] Evitar lecturas duplicadas.

El funcionamiento offline va en una Issue aparte de la Fase 6.

---

# 11. Flujo de trabajo de desarrollo

El proceso de trabajo será:

1. Crear Issue.
2. Asignar responsable.
3. Asignar labels.
4. Definir Priority.
5. Definir Size.
6. Asignar Phase.
7. Cambiar Status a Listo.
8. Crear rama desde develop.
9. Desarrollar la funcionalidad.
10. Crear Pull Request hacia develop.
11. Ejecutar CI.
12. Revisar el código.
13. Realizar pruebas.
14. Obtener aprobación.
15. Fusionar los cambios.
16. Cerrar la Issue cuando se cumplan los criterios de aceptación.

Ejemplo:

```text
Issue #12
    |
    v
feature/meter-readings
    |
    v
Desarrollo
    |
    v
Pull Request → develop
    |
    v
CI + revisión
    |
    v
Pruebas
    |
    v
Aprobación
    |
    v
Merge
    |
    v
Issue terminada
```

Las versiones estables se integrarán mediante Pull Request de `develop` hacia `main`.

---

# 12. Checklist final de configuración

## Repositorio

- [ ] Repositorio público.
- [ ] `main` protegida.
- [ ] `develop` protegida.
- [ ] `develop` como rama predeterminada.
- [ ] Force push bloqueado.
- [ ] Eliminación de ramas protegidas bloqueada.
- [ ] Pull Requests requeridos.

## GitHub Project

- [ ] Project creado.
- [ ] Nombre correcto.
- [ ] Repositorio vinculado.
- [ ] Campo Status configurado.
- [ ] Campo Priority configurado.
- [ ] Campo Size configurado.
- [ ] Campo Phase configurado.
- [ ] Campo Start date configurado.
- [ ] Campo Target date configurado.

## Estados

- [ ] No iniciado.
- [ ] Listo.
- [ ] En progreso.
- [ ] En revisión.
- [ ] En pruebas.
- [ ] En aprobación.
- [ ] Terminado.
- [ ] Bloqueado.

## Labels

- [ ] Etiquetas de tipo de trabajo.
- [ ] Etiquetas de áreas técnicas.
- [ ] Etiquetas de colaboración.
- [ ] Colores HEX correctos.
- [ ] Descripciones configuradas.
- [ ] Etiquetas duplicadas revisadas.

## Vistas

- [ ] General.
- [ ] Backlog.
- [ ] Roadmap.
- [ ] Bugs.
- [ ] My Work.
- [ ] Filtros configurados.
- [ ] Campos visibles configurados.
- [ ] Agrupaciones configuradas.

## Automatizaciones

- [ ] Nueva Issue → No iniciado.
- [ ] Issue cerrada → Terminado.
- [ ] Issue reabierta → En progreso.
- [ ] Incorporación automática de Issues revisada.
- [ ] Incorporación de Pull Requests revisada.

## Organización

- [ ] Plantilla de Issues.
- [ ] Plantilla de Pull Requests.
- [ ] Convenciones de nombres.
- [ ] Flujo de ramas.
- [ ] Criterios de aceptación.

---

# 13. Orden de trabajo recomendado

Para completar la configuración sin olvidar nada:

1. Revisar estados.
2. Revisar campos personalizados.
3. Crear etiquetas.
4. Configurar la vista General.
5. Configurar Backlog.
6. Configurar Roadmap.
7. Configurar Bugs.
8. Configurar My Work.
9. Configurar automatizaciones.
10. Crear plantillas de Issues y Pull Requests.
11. Verificar las reglas de protección.
12. Comprobar que todo funciona.

---

# 14. Resultado esperado

Al finalizar esta configuración, el repositorio y GitHub Project estarán preparados para administrar profesionalmente el desarrollo del sistema de agua potable.

Se tendrá:

- Un repositorio organizado.
- Dos ramas principales protegidas.
- Un tablero central de desarrollo.
- Estados claros.
- Prioridades y tamaños.
- Fases del proyecto.
- Etiquetas técnicas.
- Vistas especializadas.
- Automatizaciones.
- Flujo de trabajo mediante Issues y Pull Requests.

**Siguiente etapa:** crear la estructura oficial de carpetas y documentos Markdown del proyecto, organizar el README principal y preparar la documentación técnica en Obsidian.

La programación comenzará cuando la organización y documentación inicial estén listas.
