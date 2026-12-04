# Sistema de Gestión de Agua Potable

## Especificación maestra de producto, arquitectura y ejecución

| Dato | Definición |
|---|---|
| Versión | 1.0 — documento inicial consolidado |
| Estado | Especificación para revisión; reglas de tarifa y operación aún por confirmar |
| Idioma de interfaz | Español |
| Contexto | Administración comunitaria de agua potable en una aldea de Guatemala |
| Escala inicial conocida | Aproximadamente 100 viviendas |
| Repositorio | `Cris141614/sistema-gestion-agua-potable` |
| Gestión del trabajo | GitHub Issues y un GitHub Project |
| Documentación | Markdown en el repositorio y notas enlazadas en Obsidian |

> **Criterio de lectura.** “Confirmado” significa que aparece en las decisiones recuperadas del proyecto o en la solicitud actual. “Propuesto” es una decisión técnica recomendada para concretar el diseño. “Pendiente” requiere respuesta de la comunidad o una decisión explícita antes de implementar la regla afectada. No se inventan tarifas, multas, credenciales ni datos de despliegue.

---

## 1. Resumen ejecutivo

El sistema digitalizará el padrón de viviendas, lecturas de contadores, facturación, pagos, saldos y reportes de una organización comunitaria de agua. El flujo principal debe poder completarse en el campo sin Internet: el usuario descarga datos de trabajo cuando tiene conexión, registra lecturas en el teléfono o tableta, conserva una cola local cifrada y sincroniza posteriormente. El usuario siempre debe poder distinguir un registro guardado en el dispositivo de uno confirmado por el servidor.

La experiencia será una aplicación web progresiva (PWA) de uso sencillo, diseñada primero para móviles y para una persona que realiza visitas domiciliarias. El sistema tendrá historial auditable y no recalculará silenciosamente facturas ya emitidas. Los cálculos usarán reglas vigentes versionadas, cuyos valores concretos deben ser aprobados por la comunidad.

### Resultados esperados

- Menos transcripción y cálculo manual.
- Historial fiable por vivienda, contador y período.
- Identificación rápida por número de vivienda, responsable o serie del contador.
- Facturas y saldos explicables y reproducibles.
- Captura offline con sincronización idempotente y manejo visible de conflictos.
- Comprobantes y reportes imprimibles.
- Acceso controlado, copias de seguridad y trazabilidad de cambios.

## 2. Alcance y límites

### Incluido en el alcance inicial

1. Inicio de sesión y administración de usuarios autorizados.
2. Padrón de viviendas, responsables y contadores.
3. Lecturas periódicas, historial y alertas de valores anómalos.
4. Configuración versionada de cargos y reglas aprobadas.
5. Cálculo, revisión y emisión de facturas por período.
6. Registro de pagos, pagos parciales si se aprueban, recibos y asignación a deuda.
7. Consulta de deudas y estados de cuenta.
8. Sincronización offline, indicador de pendientes y resolución de excepciones.
9. Reportes de lecturas, facturación, cobros y saldos.
10. Auditoría de operaciones administrativas y exportaciones autorizadas.

### Fuera de alcance hasta decisión posterior

- Cobros en línea, banca, tarjetas o integración con proveedores de pago.
- Mensajería SMS/WhatsApp automática.
- Telemetría o lectura automática de medidores.
- Aplicación nativa independiente para Android/iOS.
- Contabilidad fiscal completa o sustitución de asesoría contable.
- Definición unilateral de precios, sanciones, recargos o política de corte.
- Elección de proveedor, dominio, región, plan, presupuesto o valores de producción.

## 3. Personas usuarias y permisos

Los nombres de roles son una propuesta; la cantidad real de personas y la distribución de responsabilidades deben confirmarse.

| Rol propuesto | Capacidades |
|---|---|
| Administrador | Gestionar usuarios, viviendas, contadores, períodos, configuración y correcciones justificadas; consultar auditoría. |
| Lecturista | Consultar su lista asignada, capturar lecturas offline, añadir observaciones y sincronizar. No cambia tarifas ni confirma ajustes contables. |
| Cajero/Tesorero | Registrar y reversar pagos según permisos, emitir recibos y consultar caja/reportes financieros. |
| Consulta/Auditor | Lectura de información autorizada y reportes; sin editar. |

No se debe asumir que una sola cuenta se comparte entre varias personas. Cada operación sensible debe conservar usuario, fecha, origen y motivo cuando corresponda. El modelo final de roles se confirmará antes de activar RLS y definir la navegación.

## 4. Requisitos funcionales

### RF-01 — Acceso

- Iniciar y cerrar sesión de forma segura.
- Restablecer acceso mediante el mecanismo aprobado.
- Aplicar autorización por rol en interfaz y servidor/base de datos.
- No habilitar proveedores de login adicionales hasta aprobarlos.

### RF-02 — Viviendas y contadores

- Crear y actualizar vivienda, responsable, dirección/referencia y contactos opcionales.
- Asignar número de vivienda y uno o más contadores a lo largo del tiempo.
- Guardar marca/modelo, serie, fecha de instalación, estado y notas si se requieren.
- Mantener identificadores históricos; desactivar registros en vez de borrar datos con actividad financiera.
- Detectar números de serie duplicados y relaciones solapadas.

### RF-03 — Períodos y lecturas

- Abrir un período de lectura/facturación con fechas definidas.
- Crear una lista de trabajo con las viviendas esperadas y estado por vivienda.
- Registrar lectura, fecha/hora, contador, operador, ubicación/nota opcional y evidencia opcional.
- Mostrar lectura anterior y consumo derivado antes de guardar.
- Marcar lectura pendiente, capturada localmente, sincronizada, observada, aprobada o anulada, conforme al flujo aprobado.
- No reemplazar un dato ya sincronizado sin dejar registro de corrección.

### RF-04 — Facturas y cargos

- Calcular consumo desde lecturas válidas según unidad y regla vigentes.
- Desglosar cargos, períodos, ajustes y saldo previo.
- Guardar copia del detalle de cálculo y de la versión tarifaria utilizada.
- Permitir revisar el lote antes de emitirlo.
- Una factura emitida no cambia al editarse la tarifa futura. Una corrección crea ajuste, nota o factura sustituta según política por definir.

### RF-05 — Pagos y saldos

- Registrar fecha, importe, moneda, método, referencia y usuario cuando aplique.
- Asociar el pago con una o varias facturas mediante asignaciones explícitas.
- Emitir número de recibo único y permitir impresión/descarga.
- Mantener saldo calculado desde cargos, ajustes, pagos y asignaciones.
- No eliminar pagos asentados; una reversión conserva el original y su motivo.
- El comportamiento offline de pagos requiere la política indicada en “Decisiones pendientes”.

### RF-06 — Consultas y reportes

- Buscar por vivienda, responsable, contador y período.
- Ver ficha cronológica de lecturas, facturas, pagos y ajustes.
- Generar reportes por período: lecturas realizadas/pendientes, facturas emitidas, cobros, saldos y excepciones.
- Exportar solo formatos autorizados y registrar exportaciones sensibles.
- Mostrar fecha de generación, período y filtros usados.

### RF-07 — Sincronización

- Mostrar conexión, última sincronización y cantidad de operaciones locales pendientes.
- Reintentar de forma segura y automática al recuperar conectividad.
- Mostrar errores y permitir reintento manual sin duplicar registros.
- Separar sincronización completada de validación/aprobación de negocio.

## 5. Reglas de negocio conocidas y por decidir

### Reglas estructurales confirmadas

1. El sistema se dirige a la gestión de una aldea y aproximadamente 100 viviendas.
2. La falta de cobertura suficiente exige que la captura de trabajo en campo funcione sin Internet.
3. La identificación de una visita debe facilitarse con la serie del contador y los datos de la vivienda.
4. El consumo se deriva de lectura actual menos lectura anterior cuando ambas lecturas son comparables y válidas.
5. Se contempla un derecho/cargo mensual, pero su importe, aplicabilidad y tratamiento requieren confirmación.
6. Se contemplan pagos, deudas y multas, pero no se conocen las reglas monetarias ni sancionatorias.
7. Debe existir historial, comprobantes y reportes mensuales.

### Reglas provisionales de integridad

- Una lectura pertenece a un contador y a un período/instante; no se acepta duplicar el mismo evento por reintento de red.
- Si una lectura baja respecto de la anterior, se marca como excepción. No se corrige ni se convierte a cero automáticamente.
- Cambio de contador, reinicio del medidor, rollover, lectura estimada, vivienda vacía y servicio suspendido requieren tratamiento aprobado.
- El consumo calculado conserva las lecturas de origen, unidad, regla y versión utilizadas.
- Las facturas emitidas y los pagos asentados se corrigen mediante eventos compensatorios auditables.
- Fechas de períodos y zona horaria se definen explícitamente; los documentos y recibos muestran fecha local de Guatemala si se confirma esa operación.
- Importes se almacenan como decimal exacto en la moneda acordada, nunca como punto flotante binario.

### Tabla de decisiones tarifarias pendientes

| Pregunta | Estado | Dato requerido antes de implementar |
|---|---|---|
| Moneda y precisión/redondeo | Pendiente | Moneda, decimales y regla de redondeo |
| Cargo fijo/derecho mensual | Pendiente | Importe, si aplica a toda vivienda y excepciones |
| Tarifa por consumo | Pendiente | Precio por unidad o bandas completas con límites y precios |
| Unidad del contador | Pendiente | m³, litros u otra; decimales legibles del medidor |
| Ciclo de lectura | Pendiente | Duración, fechas y tratamiento de período corto/largo |
| Lectura no disponible | Pendiente | Estimación, diferimiento, promedio u otra regla aprobada |
| Lectura menor/reinicio/rollover | Pendiente | Procedimiento y quién autoriza la corrección |
| Multa, recargo e interés | Pendiente | Causales, importes/fórmula, fechas y excepciones |
| Vencimiento y mora | Pendiente | Fecha límite y momento de aplicar consecuencia |
| Pagos parciales y orden de aplicación | Pendiente | A factura actual, deuda antigua, multas, u orden aprobado |
| Crédito, sobrepago y devolución | Pendiente | Tratamiento y autorización |
| Redondeo por factura | Pendiente | Por concepto, subtotal o total |
| Viviendas inactivas/suspendidas | Pendiente | Si siguen acumulando cargo fijo u otros conceptos |
| Corrección de factura cerrada | Pendiente | Nota de crédito/débito, sustitución y aprobación |

No ingresar tarifas o multas de ejemplo como valores reales en configuración, fixtures productivos ni facturas.

## 6. Flujos operativos

### 6.1 Preparar un período

1. Administrador abre período y confirma fechas.
2. Sistema genera la lista de viviendas/contadores activos y señala excepciones de padrón.
3. Dispositivo autorizado sincroniza asignaciones, lecturas anteriores y datos mínimos necesarios.
4. Usuario confirma que los datos se descargaron y comienza la ronda offline.

### 6.2 Visita y captura offline

1. Abrir la lista descargada y buscar por serie, vivienda o responsable.
2. Verificar visualmente vivienda/contador y lectura previa.
3. Introducir lectura actual; el sistema muestra consumo derivado y advertencias.
4. Añadir observación/evidencia opcional si la política lo autoriza.
5. Guardar localmente; mostrar estado **Pendiente de sincronizar** y confirmación inequívoca de guardado.
6. Continuar aun sin red; no bloquear la captura por timeout del servidor.

### 6.3 Sincronizar y revisar lecturas

1. Cuando haya conexión, enviar eventos locales con ID idempotente.
2. Servidor valida permisos, período, contador, rango/formato y duplicados.
3. Aceptar, rechazar con causa clara o dejar en revisión por conflicto.
4. Actualizar la cola local y conservar resultado del servidor.
5. Revisor resuelve lecturas atípicas con motivo y autoría; la original permanece en auditoría.

### 6.4 Calcular y emitir factura

1. Cerrar captura o declarar lista la ronda, dejando excepciones visibles.
2. Calcular vista previa con regla tarifaria versionada y desglose por vivienda.
3. Revisar consumos, cargos, créditos y saldos; bloquear emisión con datos incompletos según política.
4. Responsable autorizado emite lote/facturas.
5. Guardar instantánea inmutable de líneas y versión de reglas.
6. Crear comprobante imprimible y actualizar saldos derivados.

### 6.5 Registrar cobro

1. Buscar vivienda y consultar deuda por factura.
2. Introducir importe y medio de pago permitido.
3. Mostrar asignación resultante antes de confirmar.
4. Confirmar y generar recibo único.
5. Para reversión o corrección, crear operación compensatoria y guardar motivo.

### 6.6 Cierre mensual

1. Revisar viviendas sin lectura, facturas no emitidas, pagos pendientes y conflictos.
2. Conciliar total emitido, total cobrado, saldo inicial/final y ajustes.
3. Generar informe con fecha y filtros.
4. Cerrar período bajo permiso definido; conservar cambios posteriores como ajustes auditables.

## 7. PWA, interfaz y accesibilidad

### Principios UX

- Mobile-first, español claro y etiquetas familiares para la comunidad.
- Una acción principal visible por pantalla; controles grandes y formularios breves.
- Lectura numérica legible, teclado numérico y confirmación visual de los dígitos introducidos.
- Evitar exigir memoria: mostrar nombre, vivienda, serie y lectura previa durante captura.
- Guardado local confirmado aunque no exista conexión.
- Indicadores persistentes para “sin conexión”, “pendiente”, “sincronizando”, “sincronizado” y “requiere atención”.
- Errores explicados con acción siguiente; no usar solo colores para expresar estados.
- Contraste, foco, navegación por teclado y objetivos táctiles adecuados.
- Confirmar antes de emitir, revertir, cerrar período o efectuar una acción irreversible.

### Inventario de pantallas y prototipos Figma

Organizar el archivo Figma en páginas: `00 Fundamentos`, `01 Wireframes`, `02 UI`, `03 Componentes`, `04 Prototipos`, `05 Estados y accesibilidad`.

| Grupo | Pantallas/estados a diseñar |
|---|---|
| Acceso | Inicio de sesión; recuperación; sesión expirada; error de acceso |
| Inicio | Dashboard del período; resumen de lectura/cobro; alertas y sincronización |
| Ronda de lectura | Elegir período; lista asignada; búsqueda; ficha de vivienda/contador; captura; confirmación; observación; modo offline; cola local |
| Sincronización | Sin conexión; sincronizando; sincronizada; reintento; conflicto; rechazo con solución |
| Padrón | Lista, filtros, alta/edición, ficha e historial, gestión/cambio de contador |
| Facturación | Resumen del período; vista previa; detalle de cálculo; revisión de excepciones; confirmación/emisión; factura imprimible |
| Cobros | Deudas; registrar pago; asignar pago; confirmación; recibo imprimible; historial; reversión con motivo |
| Reportes | Seleccionar período/filtros; vista del reporte; exportar/imprimir; estado sin datos |
| Administración | Usuarios/roles; parámetros tarifarios versionados; períodos; auditoría; configuración de dispositivo |
| Componentes | Campos, tablas, tarjetas, diálogo, banner offline, estados vacíos, validaciones, botones, paginación |

### Prototipos interactivos prioritarios

1. Ronda de lectura offline completa, incluyendo búsqueda de vivienda y recuperación de conectividad.
2. Revisión y aprobación de una lectura atípica.
3. Vista previa, aprobación y emisión de factura.
4. Consulta de deuda, aplicación de pago y emisión de recibo.
5. Dashboard y conciliación/cierre mensual.

Usar datos ficticios claramente identificados en Figma. No copiar nombres, teléfonos, deudas ni datos reales de vecinos en prototipos compartidos.

## 8. Arquitectura

### Decisiones confirmadas

- PWA con TypeScript y Tailwind CSS.
- Frontend en Next.js, solo interfaz: no guarda secretos ni se conecta a la base de datos.
- Backend en NestJS: toda la lógica de negocio, permisos, acceso a datos y secretos. Ver [ADR 0001](docs/arquitectura/adr/0001-backend-nestjs.md).
- Supabase Auth, PostgreSQL y Storage.
- Drizzle ORM en el backend para esquema y consultas.
- TanStack Query para caché y estado de servidor en el cliente.
- Zustand para el estado de la interfaz en el cliente.
- Zod para validación y React Hook Form para formularios.
- Sentry para monitoreo de errores en frontend y backend.
- Hosting inicial: Next.js en Vercel, NestJS en Render y Supabase alojado (§16).
- Docker Compose para el entorno local del proyecto.
- GitHub para repositorio y flujo de desarrollo; CodeRabbit para revisión asistida de Pull Requests.
- Mermaid, diagrams.net y Obsidian para mantener documentación visual y escrita; Figma para UX/UI.

### Límites de confianza

```mermaid
flowchart LR
  U[Operador en teléfono/tableta] --> PWA[Next.js PWA en Vercel]
  PWA --> SW[Service Worker: shell y recursos]
  PWA --> IDB[IndexedDB: datos de campo y outbox]
  PWA -->|inicio de sesión| AUTH[Supabase Auth]
  PWA -->|HTTPS; Bearer JWT| API[NestJS en Render]
  API -->|verifica JWT| AUTH
  API --> ORM[Drizzle]
  ORM --> DB[(Supabase PostgreSQL)]
  API --> ST[Supabase Storage]
  DB --> RLS[RLS como defensa en profundidad]
  PWA --> SEN[Sentry]
  API --> SEN
  GH[GitHub Actions] --> CI[Lint, tipos, pruebas, build y análisis]
  CR[CodeRabbit] --> PR[Revisión de Pull Request]
```

**Regla de seguridad:** el navegador nunca recibe `service_role` ni `DATABASE_URL` y no se conecta a PostgreSQL. Solo usa la clave pública de Supabase para iniciar sesión. Toda lectura o escritura de datos pasa por la API de NestJS, que verifica el JWT y el rol y valida la entrada con Zod. Si en el futuro se permite que el navegador lea directo de Supabase, debe ser con clave pública, JWT de usuario y RLS probada, y registrarse en un ADR.

### Componentes

- **Next.js + TypeScript (frontend):** rutas, layout, componentes y llamadas a la API. Sin lógica de negocio ni secretos.
- **NestJS + TypeScript (backend):** API REST con módulos por dominio, reglas de facturación, permisos, sincronización y auditoría.
- **Tailwind CSS:** estilos y tokens de diseño.
- **Supabase Auth:** identidad y sesión; emite el JWT que valida el backend.
- **Supabase PostgreSQL:** fuente de verdad online.
- **Supabase Storage:** fotos de perfil y evidencia opcional, con buckets privados (§13).
- **Drizzle ORM:** tipado de esquema y consultas, solo en el backend.
- **TanStack Query:** caché de datos del servidor, invalidación, estados de carga y reintento.
- **Zustand:** estado de la interfaz, como filtros, ruta de lectura seleccionada y estado de conexión. No guarda datos del servidor ni la cola offline.
- **IndexedDB:** datos mínimos necesarios para la ronda, lecturas locales y cola de salida.
- **Service Worker/manifest:** shell instalable y recursos estáticos; no tratar el cache como fuente de verdad financiera.
- **Zod:** esquemas compartidos entre frontend y backend en `packages/shared`.
- **React Hook Form:** formularios con validación Zod.
- **Sentry:** errores de frontend y backend, con las reglas de privacidad de §13.
- **Vitest/Testing Library y Playwright (propuestos):** pruebas unitarias, de interfaz y end-to-end.

### Compatibilidad SPA/PWA

Next.js se usará con una interfaz cliente rica que se comporta como SPA y con capacidades PWA. La autenticación, permisos y operaciones críticas permanecen en el backend NestJS. El service worker cachea el shell, estilos, fuentes y recursos seguros. Las páginas autenticadas y respuestas con datos personales no se cachean indiscriminadamente en Cache Storage.

## 9. Estrategia offline y sincronización

### Datos locales

Guardar solo lo indispensable para la ronda actual: identificadores estables, nombre/referencia necesaria, serie de contador, lectura anterior pertinente, asignación/estado y período descargado. Las lecturas nuevas se guardan como eventos con UUID, fecha local, operador y versión de formulario. Limitar retención en dispositivo y ofrecer cierre de sesión/borrado local controlado.

### Bandeja de salida (outbox)

Cada operación local incluye, como mínimo:

```text
event_id (UUID, idempotency key)
entity_type / entity_id
operation_type
payload_version
period_id / meter_id
client_created_at
actor_id (si está disponible offline, derivado de la sesión descargada)
base_server_version o updated_at conocido
sync_state: pending | sending | synced | needs_review | rejected
attempt_count / last_error_code
```

### Protocolo

1. Descargar un paquete acotado, autorizado y versionado al iniciar la jornada.
2. Guardar cada captura local en una transacción de IndexedDB y luego actualizar la UI.
3. Al detectar conectividad, enviar lotes pequeños con `event_id` idempotente.
4. Servidor valida usuario/rol, período, referencias y reglas; registra una respuesta por evento.
5. Reintentos usan el mismo ID. Una respuesta ya procesada devuelve el resultado existente.
6. El cliente marca `synced` solo con acuse del servidor. Errores recuperables conservan la cola; errores de negocio pasan a `needs_review`/`rejected` con explicación.
7. Descargar cambios/estado canónico y actualizar caché; no asumir que “online” significa sincronización completa.

### Conflictos

- **No usar “última escritura gana”** para lecturas, facturas ni pagos.
- Lecturas distintas para el mismo contador/período se conservan como eventos separados y requieren revisión según regla aprobada.
- Una edición concurrente de datos no financieros puede usar control optimista (`version`/`updated_at`) y mostrar comparación antes de sobrescribir.
- Facturas, recibos y pagos son inmutables después de confirmar; usar eventos de corrección/reversión.
- Si usuario/permiso expiró durante trabajo offline, conservar en el dispositivo, no elevar privilegios y solicitar reautenticación/revisión al sincronizar.
- La hora del dispositivo es informativa; el servidor agrega `received_at` y mantiene ambas marcas.

### Límite de seguridad y continuidad

Una PWA offline no puede proteger secretos como un dispositivo administrado ni verificar en tiempo real la revocación de acceso. Definir bloqueo local, PIN/biometría del dispositivo cuando disponible, caducidad del paquete offline, logout y borrado remoto cuando el dispositivo se conecte. Confirmar política de dispositivos compartidos y pérdida/robo antes de producción.

## 10. Modelo de datos (borrador lógico)

Convenciones: PK UUID; timestamps UTC; importes `numeric` exactos; claves foráneas; `created_at`, `created_by`, `updated_at` según entidad; registros financieros auditables. La zona horaria de presentación se configura aparte. El esquema final se revisa con reglas reales y normalización hasta 3FN donde corresponda.

| Entidad | Campos/relaciones principales |
|---|---|
| `profiles` | `id` enlazado a Supabase Auth; nombre visible; estado. No guardar credenciales. |
| `user_roles` | usuario, rol, alcance/estado; cambios auditados. |
| `households` | código de vivienda único, responsable, referencia, contactos opcionales, estado, notas. |
| `meters` | serie única cuando activa, tipo/unidad, estado y metadatos. |
| `household_meters` | vivienda, contador, vigencia desde/hasta; evita perder historia de sustituciones. |
| `billing_periods` | nombre/código, fechas, estado y marcas de apertura/cierre. |
| `reading_assignments` | período, vivienda/contador, responsable asignado y estado de ronda. |
| `meter_readings` | contador, período, valor decimal, lectura anterior de referencia, captura/origen, actor, marcas de cliente/servidor, estado y motivo de corrección. |
| `tariff_versions` | versión, vigencia, moneda, estado y aprobación. Solo valores aprobados; no poblar con precios inventados. |
| `tariff_rules` | versión, tipo de cargo o tramo, límites y fórmula/importe; restricciones que eviten solapes. |
| `invoices` | vivienda, período, número único, estado, totales, versión tarifaria, fecha de emisión y snapshot. |
| `invoice_lines` | factura, concepto, cantidad/unidad, precio/regla, subtotal y referencia al cálculo. |
| `payments` | recibo único, vivienda, importe, moneda, fecha, método/referencia, actor, estado y reversión enlazada. |
| `payment_allocations` | pago, factura, importe; soporta asignaciones explícitas y parciales si se aprueban. |
| `adjustments` | vivienda/factura, tipo, importe, motivo, aprobación y actor; append-only o versionado. |
| `attachments` | ruta privada, tipo, tamaño, hash, entidad/propietario y metadatos; política de acceso. |
| `sync_events` | `event_id` único, actor, dispositivo opaco, tipo, recibido, resultado y código de conflicto; evitar guardar payload sensible redundante. |
| `audit_log` | actor, acción, entidad, referencia, motivo, timestamp; acceso restringido y retención definida. |

### Restricciones a definir en la migración inicial

- Unicidad de código de vivienda y número de recibo.
- Unicidad de serie activa de contador y vigencias no solapadas.
- Un evento de lectura idempotente por `event_id`; política de varias lecturas candidatas por período a confirmar.
- `CHECK` para importes no negativos cuando aplique, importes positivos y estados válidos.
- Restricciones para que la asignación de pagos no exceda el monto disponible salvo política explícita.
- Índices por código de vivienda, serie, responsable, período, estado y fecha de movimientos.
- Claves foráneas y borrado restringido en registros históricos.
- Índices/consultas con filtro de tenant si en el futuro hay más de una comunidad. La primera versión no debe introducir multi-tenant sin requisito confirmado.

### Normalización y snapshots

Los datos maestros (viviendas, contadores, usuarios, versiones de tarifa) se separan de eventos (lecturas, pagos, ajustes) y documentos (facturas/líneas). Las líneas y snapshot de factura conservan los valores aplicados al emitir, aunque cambien datos maestros o tarifas futuras. No duplicar saldos editables como única verdad: calcularlos de movimientos o mantener proyección derivada reconciliable.

## 11. Estructura del repositorio

Monorepo con dos aplicaciones, frontend y backend, y un paquete compartido para esquemas Zod y tipos. La herramienta de workspaces se elige al iniciar la Fase 4.

```text
sistema-gestion-agua-potable/
├─ .github/
│  ├─ ISSUE_TEMPLATE/
│  ├─ PULL_REQUEST_TEMPLATE.md
│  ├─ workflows/                 # CI y análisis
│  ├─ CODEOWNERS                  # si hay responsables definidos
│  └─ dependabot.yml
├─ docs/
│  ├─ README.md
│  ├─ requisitos/
│  │  ├─ requisitos-funcionales.md
│  │  ├─ requisitos-no-funcionales.md
│  │  ├─ reglas-de-negocio.md
│  │  └─ decisiones-pendientes.md
│  ├─ ux-ui/
│  │  ├─ inventario-pantallas.md
│  │  ├─ flujos.md
│  │  └─ sistema-visual.md
│  ├─ arquitectura/
│  │  ├─ arquitectura-general.md
│  │  ├─ offline-sync.md
│  │  ├─ modelo-datos.md
│  │  └─ adr/                     # decisiones arquitectónicas
│  ├─ diagramas/                  # Mermaid y enlaces a fuentes editables
│  ├─ seguridad/
│  ├─ operaciones/
│  └─ manuales/
├─ apps/
│  ├─ web/                        # Next.js, solo frontend
│  │  ├─ public/
│  │  │  ├─ icons/
│  │  │  └─ manifest.webmanifest
│  │  ├─ src/
│  │  │  ├─ app/                  # rutas y layouts
│  │  │  │  ├─ (auth)/
│  │  │  │  └─ (app)/
│  │  │  ├─ components/
│  │  │  │  ├─ ui/
│  │  │  │  └─ shared/
│  │  │  ├─ features/             # pantallas y hooks por dominio
│  │  │  ├─ lib/
│  │  │  │  ├─ api/               # cliente HTTP hacia el backend
│  │  │  │  ├─ auth/              # sesión de Supabase
│  │  │  │  ├─ offline/           # IndexedDB, outbox, sync
│  │  │  │  └─ formatting/
│  │  │  ├─ stores/               # Zustand
│  │  │  └─ styles/
│  │  ├─ Dockerfile
│  │  ├─ next.config.ts
│  │  └─ package.json
│  └─ api/                        # NestJS, backend
│     ├─ src/
│     │  ├─ modules/
│     │  │  ├─ auth/
│     │  │  ├─ households/
│     │  │  ├─ meters/
│     │  │  ├─ readings/
│     │  │  ├─ billing/
│     │  │  ├─ payments/
│     │  │  ├─ reports/
│     │  │  ├─ sync/
│     │  │  └─ administration/
│     │  ├─ common/               # guards, filtros y rate limit
│     │  ├─ db/                   # Drizzle
│     │  └─ main.ts
│     ├─ test/
│     ├─ Dockerfile
│     ├─ drizzle.config.ts
│     └─ package.json
├─ packages/
│  └─ shared/                     # esquemas Zod y tipos compartidos
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/
│  ├─ seed.sql                     # datos ficticios locales únicamente
│  └─ tests/                       # políticas SQL/RLS
├─ tests/
│  └─ e2e/                         # Playwright
├─ scripts/
├─ .env.example                    # nombres de variables, nunca secretos
├─ .gitignore
├─ docker-compose.yml
├─ package.json                    # workspaces
├─ README.md
└─ SPEC.md
```

### Convenciones

- Organizar por dominio: `features` en el frontend y `modules` en el backend. El cálculo de facturación vive en un servicio del backend testeable, sin depender de la interfaz.
- Validar de nuevo en el backend toda entrada que llega del navegador, con los mismos esquemas Zod.
- Mantener esquemas/migraciones SQL versionados. Supabase CLI gestiona el stack local y sus migraciones; Drizzle aporta tipado y consultas al backend. Elegir una única fuente de verdad de migraciones al iniciar. **Recomendación:** migraciones SQL de Supabase como artefacto canónico y Drizzle alineado con ese esquema; no mantener dos historiales divergentes.
- Separar archivos de producción, secretos y datos reales del código y de fixtures.

## 12. Entorno local y Docker Compose

Docker Compose levanta el frontend, el backend y utilidades locales. Supabase local se inicia con Supabase CLI, que gestiona sus propios contenedores Docker y servicios asociados (PostgreSQL, Auth, Storage y herramientas locales). No duplicar el mismo PostgreSQL/Auth en otro Compose sin una decisión explícita.

### Servicios previstos

| Servicio | Función | Persistencia/secretos |
|---|---|---|
| `web` | Next.js en modo desarrollo; build de imagen reutilizable. | Código montado en desarrollo; variables locales fuera de Git. |
| `api` | NestJS en modo desarrollo. | Código montado en desarrollo; secretos locales fuera de Git. |
| Stack Supabase local | Auth, PostgreSQL, Storage y servicios de desarrollo, administrados por `supabase start`. | Volúmenes locales del CLI; datos ficticios. |
| Opcional `mailpit` | Capturar correos de confirmación/reset durante desarrollo si el flujo lo necesita. | Solo desarrollo. |
| Opcional `test` | Lint, tipos, pruebas/build en CI o local. | Sin datos/secretos de producción. |

Redis, RabbitMQ/“Core Rabbit” u otros brokers **no están acordados ni son necesarios** para el MVP descrito. La mención previa “Core Rabbit” se interpreta como **CodeRabbit** (herramienta de revisión de PR), confirmado en la solicitud. No agregar RabbitMQ: una cola local persistente en IndexedDB y una outbox en PostgreSQL bastan para la escala conocida hasta que se justifique un trabajador asíncrono.

### Compose de referencia (esqueleto, sin valores secretos)

```yaml
services:
  web:
    build:
      context: .
      dockerfile: apps/web/Dockerfile
      target: development
    working_dir: /repo/apps/web
    command: npm run dev -- --hostname 0.0.0.0
    ports:
      - "3000:3000"
    env_file:
      - apps/web/.env.local
    volumes:
      - .:/repo
      - web_node_modules:/repo/node_modules

  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile
      target: development
    working_dir: /repo/apps/api
    command: npm run start:dev
    ports:
      - "4000:4000"
    env_file:
      - apps/api/.env
    volumes:
      - .:/repo
      - api_node_modules:/repo/node_modules

volumes:
  web_node_modules:
  api_node_modules:
```

El contexto de build es la raíz del repositorio para que cada aplicación resuelva `packages/shared` y el `package.json` de workspaces. Este ejemplo es solo una base a adaptar al Dockerfile, sistema operativo y versión de runtime elegidos. La URL y claves locales de Supabase se obtienen del entorno local; no son credenciales de producción. Evitar publicar puertos de base de datos fuera de `localhost`, usar versiones fijadas y no incluir `.env.local` en Git. Supabase debe estar iniciado con CLI antes de usar la app.

### Variables de entorno (nombres ilustrativos)

Frontend (`apps/web`), solo valores públicos:

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_SENTRY_DSN=
```

Backend (`apps/api`), nunca llegan al navegador:

```text
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=       # solo si una operación admin realmente la requiere
DATABASE_URL=
CORS_ORIGIN=                     # dominio del frontend
SENTRY_DSN=
```

Agregar únicamente las variables que el diseño de auth/acceso necesite. `.env.example` contiene nombres y notas, con valores vacíos o placeholders que no parezcan credenciales reales.

## 13. Seguridad y privacidad

### Autenticación y API

- Supabase Auth emite el JWT. El frontend inicia sesión directo con Supabase Auth usando la clave pública.
- La sesión se guarda en cookies `Secure` y `SameSite=Lax` del dominio del frontend, manejadas por `@supabase/ssr`. No son `HttpOnly` porque el cliente necesita leer el token para enviarlo al backend; no se guardan tokens en `localStorage`.
- El token de acceso dura poco y el cliente de Supabase lo renueva solo con el refresh token, que se rota en cada uso. Tras recargar la página, el cliente recupera la sesión desde la cookie.
- En cada petición, el cliente de API toma el token vigente de la sesión y lo envía en `Authorization: Bearer`. NestJS lo verifica con las llaves públicas de Supabase (JWKS) y revisa rol y permisos en cada endpoint.
- Como el token es legible desde JavaScript, la defensa contra XSS es obligatoria: Content Security Policy estricta, sin `dangerouslySetInnerHTML` con datos de usuario y dependencias revisadas.
- Si la cola offline sincroniza con un token vencido, espera a que la sesión se renueve con conexión; no se descartan eventos.
- CORS solo acepta el dominio del frontend; nunca `*`.
- Inicio de sesión: como va directo a Supabase Auth, su límite se configura en los rate limits de Auth del proyecto de Supabase, con CAPTCHA si hay abuso.
- API: rate limit con `@nestjs/throttler`, más estricto en sincronización y subida de archivos.
- Cabeceras de seguridad con Helmet. Los errores no muestran trazas ni detalles internos.
- Toda entrada se valida con Zod en el backend, aunque ya se haya validado en el formulario.
- Revalidar rol, propiedad y estado del período en cada acción crítica; la ocultación de botones no es autorización.

### Archivos en Storage

- Buckets privados para fotos de perfil y evidencia opcional.
- Máximo 5 MB por archivo y solo JPG, PNG o WebP. El límite se configura en el bucket y se verifica en el backend.
- Las imágenes se comprimen en el dispositivo antes de subirlas, con un objetivo cercano a 300 KB, para no agotar el almacenamiento del plan gratuito.
- Se muestran con URLs firmadas de vida corta, nunca públicas.
- No guardar foto de recibos o lecturas salvo necesidad y consentimiento aprobados, con retención definida.

### Datos y operación

- RLS habilitada en tablas expuestas por API de Supabase, con pruebas negativas y positivas por rol, como defensa en profundidad.
- `service_role`, `DATABASE_URL` y demás secretos solo en el backend y CI, con alcance mínimo.
- Cifrado TLS en tránsito y cifrado en reposo provisto por la infraestructura; confirmar copias de seguridad y restauración.
- Auditoría de cambios tarifarios, emisión, pagos, reversos, roles y exportaciones.
- No incluir nombres, teléfonos, credenciales, recibos o bases reales en repositorio, Issues, telemetría ni Figma.
- Definir minimización, conservación, eliminación, acceso/corrección y respuesta a incidentes antes de uso comunitario.
- CodeQL, Dependabot y escaneo de secretos (GitGuardian o alternativa aprobada) en GitHub.
- Sentry en frontend y backend, con filtrado de datos personales y retención configurada. No enviar a Sentry payloads, tokens, fotos, nombres ni datos financieros identificables.

### Revisión automatizada y CI

- **CodeRabbit** revisa PRs y aporta comentarios; no reemplaza la aprobación humana ni CI.
- GitHub Actions: instalar dependencias con lockfile, lint, verificación TypeScript, unit/integration, pruebas RLS cuando corresponda y build.
- CodeQL y revisión de dependencias/secretos como checks separados.
- Proteger `main` y `develop` con checks requeridos, PR, conversación resuelta y bloqueo de force-push/eliminación según política acordada.
- Las revisiones requeridas se ajustan al tamaño del equipo real; no exigir un segundo aprobador si no existe.
- Sentry se activa al configurar proyecto, entorno, DSN, privacidad y responsables.

### Secuencia de trabajo Git

```text
Issue lista en GitHub Project
        ↓
feature/... desde develop
        ↓
commit convencional y PR enlazado a Issue
        ↓
Actions + CodeRabbit + revisión
        ↓
merge a develop
        ↓
validación integrada / versión candidata
        ↓
PR de release a main
```

## 15. Pruebas y criterios de calidad

No se declara ninguna prueba ejecutada por este documento. Para la implementación, cubrir:

### Pruebas unitarias

- Cálculo de consumo y casos atípicos.
- Motor de tarifas con bandas y redondeo cuando se aprueben valores/reglas.
- Aplicación de pagos y saldos.
- Validadores y transiciones de estado.
- Serialización/deserialización de outbox e idempotencia.

### Integración

- Repositorios/servicios contra Supabase local.
- RLS con usuario permitido, rol incorrecto, sesión ausente y acceso cruzado.
- Migración desde base vacía y datos ficticios.
- Reintento de un evento ya procesado, conflicto, error de red y sesión expirada.
- Factura emitida conserva snapshot al actualizar una versión de tarifa.

### E2E y uso real

- Capturar lecturas en modo avión, cerrar/recargar app y verificar persistencia local.
- Recuperar red, sincronizar y verificar una sola lectura en servidor.
- Resolver lectura duplicada/menor con motivo y trazabilidad.
- Completar vista previa/emisión y registrar pago según permisos.
- Imprimir/descargar reporte y recibo.
- Probar en teléfonos objetivo, viewport pequeño, conectividad inestable y dispositivo compartido.

### Criterios de aceptación transversales

- Nunca se pierde una captura local tras refresh/crash normal del navegador mientras el almacenamiento siga disponible; comunicar límites de almacenamiento del dispositivo.
- Un reintento no duplica lectura, pago, factura ni recibo.
- Usuario ve claramente qué está pendiente y qué confirmó el servidor.
- Ningún rol accede a acciones no autorizadas por manipular la UI/API.
- Una factura y un pago pueden explicarse desde su registro y auditoría.
- Los errores financieros no se silencian ni corrigen automáticamente.

## 16. CI/CD y despliegue

### Pipeline sugerido

1. PR: formato/lint, TypeScript, pruebas, build, análisis de dependencias/secretos y CodeQL.
2. PR con migración: validar migración en Supabase local y, si aplica, pruebas RLS.
3. Merge a `develop`: desplegar solo a un entorno de pruebas si se elige proveedor y hay autorización configurada.
4. Release aprobada: aplicar migraciones revisadas y desplegar producción mediante aprobación manual, copias y plan de reversión.

### Hosting

| Parte | Proveedor | Plan inicial |
|---|---|---|
| Frontend Next.js | Vercel | Hobby |
| Backend NestJS | Render | Free |
| Auth, PostgreSQL y Storage | Supabase | Free |

Límites de los planes gratuitos, revisados en diciembre de 2026:

- **Render Free:** el servicio se duerme tras 15 minutos sin tráfico y tarda cerca de un minuto en despertar. La sincronización offline reintenta, así que no se pierden datos, pero la primera carga puede ser lenta.
- **Supabase Free:** el proyecto se pausa tras 7 días sin actividad y no incluye respaldos automáticos, por lo que se necesitan respaldos propios programados. Storage tiene 1 GB en total.
- **Vercel Hobby:** solo para uso personal no comercial. Confirmar que un sistema comunitario que registra cobros entra en esa condición antes de producción.

Pendiente: dominio, región, entornos, respaldos, retención, responsables y cuándo pasar a planes de pago.

No usar datos reales en desarrollo/CI. Las credenciales se crean desde el proveedor y se guardan en secretos del entorno correspondiente; jamás se pegan en este documento ni en GitHub Issues.

## 17. Documentación y Obsidian

Mantener una copia oficial de documentación técnica en `docs/` junto al código y enlazarla desde un vault de Obsidian. Si Obsidian es la ubicación de edición diaria, sincronizar cambios al repositorio mediante PR para que exista historial revisable. No mantener dos versiones divergentes del mismo requisito.

Vault sugerido:

```text
Sistema-Agua-Potable/
├─ 00-Inicio/                # índice, glosario, acuerdos y pendientes
├─ 01-Requisitos/            # funcionales, no funcionales, negocio
├─ 02-UX-UI/                 # Figma, flujos, pantallas y accesibilidad
├─ 03-Arquitectura/          # ADR, componentes, offline, seguridad
├─ 04-Datos/                 # ERD, diccionario, migraciones y RLS
├─ 05-Diagramas/             # Mermaid y archivos/link a diagrams.net
├─ 06-Desarrollo/            # entorno, convenciones y testing
├─ 07-GitHub-DevOps/         # branches, board, CI/CD, operaciones
├─ 08-Manuales/              # lecturista, tesorería, administración
├─ 09-Planificacion/         # roadmap, riesgos, backlog
└─ assets/                   # exportaciones aprobadas; sin datos personales
```

### Herramientas visuales recomendadas

- **Figma:** wireframes, biblioteca UI y prototipos clicables.
- **diagrams.net:** diagramas visuales UML, ERD, arquitectura e infraestructura; guardar fuentes editables en el repositorio cuando sea posible.
- **Mermaid:** diagramas versionables en Markdown/Obsidian/GitHub.
- **Obsidian:** navegación y conocimiento del proyecto; no sustituye el historial Git.

## 18. Inventario de diagramas

| Diagrama | Contenido y propósito | Herramienta/fuente |
|---|---|---|
| Contexto/C4 nivel 1 | Personas, PWA, Supabase y servicios externos | Mermaid/diagrams.net |
| Contenedores/C4 nivel 2 | Navegador, Next.js, NestJS, Auth, PostgreSQL, Storage y dispositivo local | Mermaid/diagrams.net |
| Componentes | Features, servicios de dominio, repositorios, sync y adaptadores | Mermaid |
| Casos de uso UML | Administrador, lecturista, tesorero y consulta; acciones permitidas | diagrams.net |
| Actividad BPMN/UML | Preparar ronda, visita, excepciones, facturar y cerrar período | diagrams.net |
| Secuencia offline-sync | Guardar en IndexedDB, outbox, API, deduplicación y respuesta | Mermaid |
| Secuencia facturación | Vista previa, validación, emisión y snapshot de cargos | Mermaid |
| ERD | Entidades, claves, cardinalidad e historial contador-vivienda | Mermaid/diagrams.net |
| Estados | Ciclo de lectura, factura, pago y período; separar cada máquina de estados | diagrams.net |
| Despliegue | Navegador, hosting, Supabase y GitHub Actions | diagrams.net |
| CI/CD | PR, checks, revisión, merge y release | Mermaid |
| Amenazas/datos | Límites de confianza, PII, secretos, offline y riesgos | diagramas + registro escrito |

Mantener diagramas coherentes con el esquema y documentar fecha/versión. Mermaid es conveniente para flujo/arquitectura versionada; diagrams.net para UML visual; Figma para comportamiento de pantallas, no como fuente del modelo de datos.

## 19. Roadmap e implementación

Orden recomendado para reducir retrabajo:

### Fase 1 — Cerrar reglas de negocio

- Validar ciclo mensual, unidad, moneda, bandas, cargos, multas, vencimiento, excepciones, recibos y cierre.
- Confirmar roles, dispositivos, responsables, formularios actuales y tratamiento de datos.
- Criterio de salida: tabla tarifaria y reglas firmadas/aprobadas por autoridad comunitaria.

### Fase 2 — Requisitos y diseño

- Convertir RF/decisiones pendientes en Issues y criterios de aceptación.
- Dibujar contexto, flujo de lectura, facturación y pago.
- Crear wireframes y prototipos Figma de los cinco flujos prioritarios.
- Validar prototipo con lecturista/tesorería antes de desarrollo.

### Fase 3 — Preparar repositorio y documentación

- Confirmar protección de ramas, GitHub Project, campos, labels y vistas.
- Añadir estructura, README, plantillas, política de secretos y ADR inicial.
- Acordar lint, formatter, versionado y checks obligatorios.

### Fase 4 — Base técnica y auth

- Crear el monorepo con Next.js/Tailwind y NestJS, PWA inicial y entorno Compose + Supabase CLI.
- Definir esquema/migraciones canónicas, sesión Auth, roles, RLS y pruebas.
- Criterio de salida: login, permisos probados y migración local reproducible.

### Fase 5 — Padrón y lecturas online

- CRUD autorizado de viviendas/contadores, lista de período e historial.
- Captura online, validación, observaciones y auditoría.
- Probar casos de contador cambiado, lectura baja y dato incompleto.

### Fase 6 — Offline-first

- Service worker, IndexedDB, paquete de trabajo, outbox, indicador de estado e idempotencia.
- Sincronización/reintentos/conflictos y pruebas en dispositivos objetivo.
- No avanzar a piloto hasta validar persistencia, deduplicación y privacidad del dispositivo.

### Fase 7 — Tarifas, facturas, pagos y recibos

- Implementar motor puro con reglas aprobadas, versionado, preview, emisión, asignaciones y compensaciones.
- Validar resultados de ejemplo aprobados por tesorería mediante casos esperados independientes.

### Fase 8 — Reportes, auditoría y piloto

- Dashboard, reportes imprimibles, conciliación, control de acceso y restauración.
- Piloto con datos de prueba o conjunto controlado autorizado; conciliación paralela con el proceso vigente.
- Ajustar UX y documentar manuales.

### Fase 9 — Despliegue y operación

- Seleccionar proveedor/región/dominio/backup y responsables.
- Preparar producción, secretos, monitorización, recuperación y soporte.
- Migración inicial revisada, capacitación, plan de reversión y aprobación comunitaria antes del uso oficial.

## 20. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Reglas ambiguas provocan cobros incorrectos | No activar cálculo real hasta aprobar reglas; mostrar desglose y casos de ejemplo. |
| Pérdida o doble envío offline | IndexedDB transaccional, outbox, UUID idempotente, acuse del servidor y pruebas de reconexión. |
| Varias lecturas contradictorias | No aplicar last-write-wins; cola de revisión, autoría y corrección auditada. |
| Dispositivo compartido/perdido | Paquete mínimo, bloqueo, caducidad, borrado local controlado y política aprobada. |
| Cambio retroactivo de tarifa | Versiones vigentes y snapshot de factura; ajuste compensatorio autorizado. |
| Exposición de PII/finanzas | RLS, mínimos privilegios, almacenamiento privado, registros sin payload sensible y retención definida. |
| Dependencia de una persona | Documentar operaciones, respaldos, permisos alternos y capacitación. |
| Cobertura de red intermitente | Funciones críticas locales, indicador claro, lotes pequeños y errores recuperables. |
| Despliegue sin recuperación probada | Ensayo de restauración antes de producción y responsable asignado. |

## 21. Decisiones pendientes priorizadas

### Bloqueantes para cálculo y facturación

1. Tarifas completas: cargo fijo, bandas/umbrales/precio, unidad, vigencia y redondeo.
2. Multas, recargos/intereses, causales, vencimiento, excepciones y autoridad que aprueba.
3. Moneda, pagos parciales, crédito/sobrepago y orden de asignación.
4. Frecuencia y fechas del ciclo; lectura estimada, contador nuevo/cambiado/roto, rollover y servicio inactivo.
5. Correcciones de factura emitida y período cerrado.

### Bloqueantes para operación offline/seguridad

6. Quiénes usarán el sistema, roles y si varios usuarios capturan el mismo período.
7. Teléfonos/tabletas, dispositivos compartidos, bloqueo, pérdida y retención de datos offline.
8. Evidencia fotográfica: necesidad, consentimiento, almacenamiento y retención.
9. Política de aprobación de lecturas/facturas/pagos, auditoría y anulaciones.

### Necesarios antes de producción

10. Región, dominio, presupuesto para planes de pago y responsable operativo; los proveedores están en §16.
11. Backup/PITR, retención, restauración, disponibilidad y recuperación.
12. Proceso de importación inicial del padrón e historial, permisos y conciliación.
13. Política de privacidad/comunidad, soporte, capacitación e incidentes.
14. Configuración de correo y recuperación de Auth. Sentry está confirmado y sus reglas de datos están en §13.
15. Confirmar si “Core Rabbit” significaba CodeRabbit; se ha tomado como CodeRabbit por tu aclaración actual. RabbitMQ no forma parte de la arquitectura inicial.

## 22. Glosario

| Término | Significado |
|---|---|
| Vivienda | Unidad de servicio/cliente del padrón; validar nombre comunitario final. |
| Contador/medidor | Dispositivo físico asociado al servicio y sus lecturas. |
| Lectura | Valor observado del contador en un momento/período. |
| Consumo | Diferencia válida entre lecturas comparables, según unidad/regla. |
| Factura | Documento de cargos para una vivienda y período, con snapshot auditable. |
| Outbox | Cola local/servidor de operaciones pendientes de transmitir/procesar. |
| Idempotencia | Reintentar una misma operación sin duplicar su efecto. |
| RLS | Políticas de PostgreSQL que filtran filas por usuario/rol. |
| ADR | Registro breve de una decisión técnica, su motivo y consecuencias. |

## 23. Primeros pasos concretos

Antes de empezar a programar:

1. Completar y aprobar la tabla de tarifas/multas y las reglas de excepción.
2. Confirmar roles, dispositivos y política offline.
3. Convertir los pendientes prioritarios en Issues del board, asignar fase/prioridad y criterios de aceptación.
4. Crear los flujos y prototipos Figma de lectura offline, sincronización, factura y pago; validarlos con quienes los operarán.
5. Confirmar la estructura `docs/`, migraciones canónicas y decisiones de seguridad mediante ADR.
6. Iniciar el esqueleto Next.js + NestJS + Supabase CLI/Compose solo después de que requisitos bloqueantes estén resueltos.

**Criterio para autorizar la primera factura de prueba:** reglas aprobadas y versionadas, lecturas de entrada conocidas, cálculo verificable por dos vías, permisos probados, y salida explicada línea por línea. La puesta en producción requiere además backup restaurable, privacidad y responsables definidos.

---

## Referencias internas

- Repositorio: [Cris141614/sistema-gestion-agua-potable](https://github.com/Cris141614/sistema-gestion-agua-potable)
- GitHub Project: `Sistema de Gestión de Agua Potable — Development Board`
- Prototipos: añadir enlace al archivo Figma cuando se cree.
- Diagramas editables: versionar en `docs/diagramas/` y enlazar los tableros compartidos.

---

## Historial del documento

| Versión | Cambio |
|---|---|
| 1.0 | Consolidación de requisitos recuperados y solicitud actual; acuerdos, propuestas y pendientes separados. |
| 1.1 | Backend separado en NestJS, hosting, seguridad de API y Storage, Zustand y Sentry (ADR 0001). |
