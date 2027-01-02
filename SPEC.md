# Sistema de Gestión de Agua Potable

## Especificación maestra de producto, arquitectura y ejecución

| Dato | Definición |
|---|---|
| Versión | 1.20 — versión de prueba con datos inventados |
| Estado | Reglas de negocio principales y recibo confirmados; quedan pendientes los puntos de §5 y §21 |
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
6. Registro de pagos completos en efectivo, recibos y consulta de deuda; no se aceptan pagos parciales en la primera versión.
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

En la primera versión, el único usuario será el encargado del agua. Él realiza lecturas, cobros, administración, correcciones y consultas; puede confirmar lecturas observadas, emitir facturas y registrar pagos sin aprobación previa de otra persona. Iniciará sesión con un correo personal existente y una contraseña. El responsable técnico puede restablecerle el acceso.

Los roles de lecturista, tesorería y consulta de la tabla siguiente son posibilidades futuras, no usuarios confirmados para el alcance inicial.

| Rol futuro | Capacidades propuestas |
|---|---|
| Administrador | Gestionar viviendas, contadores, períodos, configuración y correcciones; consultar auditoría. |
| Lecturista | Capturar lecturas y sincronizar. |
| Cajero/Tesorero | Registrar pagos, emitir recibos y consultar reportes financieros. |
| Consulta/Auditor | Consultar información y reportes autorizados. |

Las operaciones conservan autoría e historial. Si se pierde o roban el teléfono del encargado, se bloquea el acceso de ese dispositivo y se avisa al responsable técnico.

## 4. Requisitos funcionales

### RF-01 — Acceso

- Iniciar y cerrar sesión de forma segura.
- Restablecer la contraseña con un enlace enviado al correo del encargado. Si pierde acceso a ese correo, el responsable técnico restablece la cuenta.
- Exigir contraseñas de 12 caracteres como mínimo, con mayúscula, minúscula, número y signo especial. Mostrar estas reglas en toda pantalla con contraseña, y mientras se escribe decir cuáles faltan y el nivel de seguridad.
- Aplicar autorización por rol en interfaz y servidor/base de datos.
- No habilitar proveedores de login adicionales hasta aprobarlos.

### RF-02 — Viviendas y contadores

- Crear y actualizar vivienda, responsable, dirección/referencia y contactos opcionales.
- **Confirmado:** hoy las casas no tienen número. El sistema asigna a cada vivienda un número fijo, del 1 en adelante, que no se edita ni se reutiliza y se conserva aunque cambie el responsable. No es el número de recibo.
- Solo el responsable es obligatorio; la interfaz lo llama titular, como el prototipo. El nombre o referencia de la casa, el sector, el teléfono y las notas son opcionales.
- **Confirmado:** cada vivienda puede llevar su sector, escrito por el encargado, para filtrar la lista.
- Cada cambio queda en el historial con autor, fecha y valores anterior y nuevo.
- **Confirmado:** el historial se ve de todas las viviendas o de una sola, con lo más reciente arriba. Se filtra por fechas, tipo de cambio y persona; el de todas las viviendas también se busca por vivienda, titular o contador, y el backend lo entrega por páginas.
- Las notas de la vivienda llevan 250 letras como máximo, que es lo que cabe en la pegatina; una más larga guardada antes de este límite se conserva y solo se acorta si se edita. Al guardar, el campo queda vacío; una nota nueva reemplaza a la anterior, que se puede editar o quitar y queda en el historial.
- Desactivar una vivienda no registra un corte de servicio.
- Asignar uno o más contadores a lo largo del tiempo. Una vivienda tiene un solo contador en uso; al cambiarlo, el anterior queda en el historial.
- **Confirmado:** la serie del contador es opcional. Si se escribe, el sistema rechaza una que ya use otro contador en uso y dice en qué vivienda está.
- La fecha de instalación es opcional en el primer contador. Al cambiarlo es obligatoria: es el día en que termina el anterior y empieza el nuevo.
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
- Una tarifa nueva no cambia facturas ni períodos ya iniciados. El encargado puede corregir una factura cerrada sin reabrir el período: antes del pago se edita con historial; después del pago se anula y se emite otra.

### RF-05 — Pagos y saldos

- Registrar fecha, importe, moneda, medio de pago y usuario. En la primera versión solo se acepta efectivo.
- Asociar el pago con una o varias facturas mediante asignaciones explícitas.
- Emitir un recibo por cobro, aunque cubra varios meses, con número correlativo mensual y código interno único; permitir impresión/descarga.
- Permitir pagar por adelantado el cargo fijo mensual de uno o varios meses.
- Permitir que el encargado edite en pantalla cualquier dato de un recibo sin pagar; se genera otro PDF, se actualizan deuda y cuadre, y se conserva el historial.
- Corregir un recibo ya pagado anulándolo y emitiendo otro con el mismo número y el total correcto; se cobra o devuelve solo la diferencia.
- Mantener saldo calculado desde cargos, ajustes, pagos y asignaciones.
- No se aceptan pagos parciales. Un excedente se devuelve después, cuando acuerde el encargado; un pago por adelantado registrado como tal no es un excedente.
- El encargado registra el motivo de una anulación o corrección cuando lo considera necesario. La política de pagos offline sigue pendiente.

### RF-06 — Consultas y reportes

- Buscar por vivienda, responsable, contador y período.
- Ver ficha cronológica de lecturas, facturas, pagos y ajustes.
- Generar reportes por período: lecturas realizadas/pendientes, facturas emitidas, cobros, saldos y excepciones.
- Generar un resumen mensual y otro anual en PDF, en una hoja carta, con el contenido definido en §5.
- Exportar solo formatos autorizados y registrar exportaciones sensibles.
- Mostrar fecha de generación, período y filtros usados.

### RF-07 — Sincronización

- Mostrar conexión, última sincronización y cantidad de operaciones locales pendientes.
- Reintentar de forma segura y automática al recuperar conectividad.
- Mostrar errores y permitir reintento manual sin duplicar registros.
- Separar sincronización completada de validación/aprobación de negocio.

## 5. Reglas de negocio confirmadas y pendientes

Las reglas confirmadas en conversación con Cristofer el 2026-12-17 y el 2026-12-23 están desarrolladas en [Reglas confirmadas y pendientes](docs/requisitos/reglas-negocio.md). El registro original de la reunión está en esa misma nota. Esta sección resume las decisiones que afectan el producto y los cálculos.

### Tarifas y conexiones

- Moneda: quetzales (Q). El contador mide m³ enteros, sin decimales.
- Con servicio activo y 0 m³ se cobra Q25 de cargo fijo.
- De 1 a 5 m³, el total es Q50, incluido el cargo fijo de Q25. Cada m³ que exceda los 5 agrega Q3.50. Ejemplo: 6 m³ cuestan Q53.50 antes de multas o saldos previos.
- El total de la factura se redondea hacia abajo al múltiplo de Q0.50 anterior. Ejemplo: Q53.99 se cobra como Q53.50.
- Una conexión nueva cuesta Q1,500, se paga de una vez y el solicitante aporta los materiales.
- El encargado solo puede actualizar la tarifa después de su aprobación por el COCODE en reunión. La nueva tarifa rige desde el período mensual siguiente y no cambia períodos ya iniciados.

### Períodos, lecturas y excepciones

- El encargado lee y cobra el día 30, el 31 o el 1. Siempre corresponde al agua del mes que termina. Ejemplo: el 30 o 31 de diciembre, o el 1 de enero, se cobra diciembre. En febrero son sus dos últimos días o el 1 de marzo. El período cierra el día 3 y no se reabre.
- Si no se puede leer un contador, la lectura queda pendiente. En la siguiente lectura se cobran todos los meses pendientes, sean dos o más, y los metros se reparten por igual entre ellos; cada mes se cobra con su tarifa. Ejemplos: 8 m³ en dos meses son 4 y 4, Q50 cada mes, Q100 en total; 9 m³ en tres meses son 3, 3 y 3, Q150 en total. Un mes en que no se pudo leer no genera multa.
- Si los metros no se reparten exacto, los sobrantes van a los meses más recientes, uno por mes. Ejemplo: 11 m³ en enero y febrero son 5 y 6, Q50 y Q53.50, Q103.50 en total.
- Si la lectura actual es menor que la anterior, el sistema avisa y el encargado decide si el contador está dañado o si se anotó mal.
- **Confirmado:** una lectura se corrige con un motivo; la original queda en el historial.
- Al cambiar un contador se anotan la lectura final del anterior y la inicial del nuevo, y los metros de ambos se suman en el mes. Si la lectura de ese mes ya estaba anotada, los metros que falten pasan al siguiente. Si el anterior ya no se puede leer, el consumo de ese mes queda sin calcular.
- **Propuesto:** del día 4 al 3 del mes siguiente el sistema acepta la lectura de un solo mes, aunque los días de lectura sean el 30, el 31 y el 1. Una lectura de un mes cerrado se puede corregir, sin reabrir el mes, si no contradice a la anterior ni a la siguiente.
- **Pendiente:** cómo se cobra el mes de un cambio de contador cuando el anterior ya no se puede leer.
- El encargado determina si un contador está dañado y avisa al responsable, que tiene dos meses para cambiarlo. En esos dos meses se cobra lo mismo que el mes anterior y el recibo dice "Contador dañado".
- Si no lo cambia, desde el tercer mes se cobran Q150 fijos al mes en lugar del cobro por consumo, sin importar cuánto consuma, hasta que lo cambie. En el mes del cambio ya no se cobran los Q150.
- Una vivienda vacía paga Q25 mientras el servicio siga activo. Al registrar un corte, deja de generar el cargo mensual desde ese mismo período.

### Mora, corte y reconexión

- El último día para pagar es el 2 del mes siguiente al cobrado; desde el día 3 hay multa. Ejemplo: el agua de diciembre se paga a más tardar el 2 de enero. Por cada factura impaga se agrega Q25 el primer día 3 y otros Q25 cada día 3 de los meses siguientes mientras continúe pendiente.
- Nadie puede perdonar una multa.
- Si una factura vencida el 2 de enero sigue impaga, la orden de desconexión se emite el 3 de abril, al cumplirse tres meses desde el primer día de mora.
- La orden deja el servicio pendiente de corte. El encargado realiza el corte y lo registra; el sistema no declara el servicio cortado automáticamente.
- La reconexión cuesta Q1,000 más todas las facturas y multas pendientes.

### Responsables, pagos y correcciones

- La deuda queda asociada a la vivienda/servicio cuando cambia el responsable. El nuevo responsable debe pagarla; el cambio de responsable no tiene cobro.
- En la primera versión solo el encargado usa el sistema y solo se acepta efectivo. No se aceptan pagos parciales; se paga el total pendiente.
- Un excedente se devuelve después, en el momento que acuerde el encargado.
- El cargo fijo puede pagarse por adelantado. Ejemplo: un año de cargo fijo son 12 × Q25 = Q300. Este pago se registra como adelanto y no como excedente.
- Si un mes pagado por adelantado tiene consumo, se cobra solo la diferencia. Ejemplo: con 3 m³ el mes cuesta Q50; como Q25 ya estaban pagados, se cobran Q25.
- La multa por mora también se aplica a los meses con 0 m³. Ejemplo: tres meses atrasados con 0 m³, pagados antes de que venza el último, suman Q75 de cargo fijo y Q75 de multas, Q150 en total.
- El encargado puede corregir una factura cerrada sin reabrir el período. Antes del pago la edita en pantalla. Se conserva el valor original y el historial completo de cambios (autor, fecha y cambio realizado).
- Si el recibo ya se pagó, se anula y se emite otro con el mismo número y el total correcto. Solo se cobra o devuelve la diferencia y el anulado no suma al cuadre. Ejemplo: se cobraron Q50 y eran Q53.50; el vecino entrega Q3.50 y el recibo nuevo dice Q53.50.
- El motivo de una corrección o anulación se registra cuando el encargado lo considera necesario.
- Si se pierde o roban el teléfono, se bloquea el acceso de ese dispositivo y se avisa al responsable técnico.

### Evidencia, recibos, reportes y carga inicial

- Las fotos de contadores se toman solo en casos excepcionales, con consentimiento de los vecinos. Se conservan mientras sean necesarias para respaldar la lectura, con revisión periódica.
- Los recibos deben tener versión tamaño carta, versión pequeña equivalente al talonario actual y PDF para compartir. Llevan la firma del encargado.
- El sistema guarda los datos del recibo tal como se emitió, no el archivo PDF. El PDF se vuelve a crear a partir de esos datos cada vez que se necesita.
- La versión pequeña reproduce el talonario actual: 25 × 10 cm, con una matriz que conserva el encargado y una parte para el cliente. Siempre sale lleno desde el sistema.
- El encargado puede seguir usando su talonario físico: la pantalla muestra los datos del recibo ya calculados, en el mismo orden, para copiarlos sin imprimir.
- El PDF para enviar contiene un solo recibo, solo con la parte del cliente, y nunca datos de otra vivienda. La hoja carta horizontal con dos recibos es solo para imprimir y cortar.
- Si se pagan varios meses juntos, se emite un solo recibo con el total.
- El recibo se entrega solo después de recibir el pago. La palabra "Cancelado" marca los recibos pagados que aún no se han entregado.
- Contenido de cada campo del recibo pequeño:

| Campo | Contenido |
|---|---|
| No. (cliente) y Orden No. (matriz) | Número de recibo, con dos dígitos como mínimo: 01, 02, 10 |
| Fecha | Último día del mes cobrado; el sistema guarda aparte la fecha real del pago |
| Q. | Importe del agua sin multa |
| La cantidad de | Metros cúbicos consumidos |
| Por | Detalle del agua, la multa y el total cobrado |
| Dirección | Se imprime el campo, siempre vacío |
| Línea final | Lectura anterior y lectura actual |
| Firma | Una sola firma digital del encargado, guardada como archivo privado y nunca en el repositorio |

- El número es un correlativo que reinicia en 01 cada mes y se asigna al leer el contador, en el orden de la ruta, aunque la vivienda pague después. No identifica a la vivienda y el encargado puede cambiarlo. El sistema guarda además el mes, para que el código interno no se repita, y avisa si el número ya se usó ese mes.
- La primera lectura de un contador se registra como lectura inicial y no genera cobro.
- El cuadre suma el total cobrado, incluidas las multas, y no el importe del campo Q.
- Los reportes mensuales y anuales caben en una hoja carta e incluyen consumo total en m³, monto facturado, monto cobrado, saldo pendiente, y cantidad de casas cobradas y pendientes. El encargado los revisa y los presenta al COCODE.
- Contenido de cada resumen:

| Sección | Contenido |
|---|---|
| Cifras principales | Agua consumida, facturado, cobrado y pendiente |
| Casas (mensual) | Cobradas, pendientes y total |
| Agua del mes (mensual) | Casas, metros y dinero por consumo: 0 m³, de 1 a 5 m³ y más de 5 m³ |
| Mes por mes (anual) | Metros, agua, multas, facturado, cobrado, pendiente al cierre y casas cobradas y pendientes |
| Cuadre del saldo | Saldo anterior + agua + multas − cobrado − adelantos usados = pendiente |
| Dinero recibido | Agua del período, agua de meses atrasados y multas; aparte, conexiones nuevas, reconexiones y pagos por adelantado; al final, total en efectivo |
| Firmas | Encargado del agua y recibido por el COCODE |

- En los resúmenes, facturado es el agua más las multas aplicadas, y cobrado es solo el agua y las multas pagadas.
- Un pago por adelantado suma al efectivo cuando se recibe y baja el saldo cuando se usa. Ejemplo: Q300 por un año suman Q300 al efectivo del mes en que se pagan y descuentan Q25 del saldo en cada mes cubierto.
- La carga inicial incluye el mes anterior y todas las deudas aún pendientes de meses más antiguos. El encargado valida viviendas, lecturas y saldos antes de iniciar cobros.

### Reglas propuestas, por confirmar

- El sistema maneja tres estados del recibo: pendiente, pagado sin entregar y entregado. Los pagados sin entregar salen además en una lista por entregar.
- La deuda anterior no cambia por una lectura menor ni por un contador dañado: se suma aparte.
- El importe que se repite durante los dos meses de contador dañado es el del agua, sin multas.
- El encargado ve una alerta con las viviendas que llevan tres meses o más con el contador dañado.
- No se cobra multa por una diferencia causada por un error del encargado.
- Un recibo que cubre varios meses ya leídos lleva el número de la lectura más reciente y, como fecha, el último día del mes más reciente. No aplica a los pagos por adelantado.
- La regla de los Q150 queda aprobada en un acta del COCODE antes de usarse.

### Elementos aún pendientes

- Número y fecha del recibo de un pago por adelantado, que no tiene lectura.
- Validar con el encargado los cálculos y el recibo pequeño, y definir la versión carta con logo.
- Definir dominio, presupuesto/hosting, respaldos y recuperación, y otros requisitos operativos antes de producción (ver §21).

No ingresar datos de vecinos ni importes de ejemplo como valores reales en configuración o facturas.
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
3. Mostrar asignación resultante antes de confirmar, incluidos los meses pagados por adelantado.
4. Confirmar y generar un solo recibo por el total.
5. Para corregir un recibo pagado, anularlo, emitir otro con el mismo número y registrar la diferencia cobrada o devuelta.

### 6.6 Cierre mensual

1. Revisar viviendas sin lectura, facturas no emitidas, pagos pendientes y conflictos.
2. Conciliar total emitido, total cobrado, saldo inicial/final y ajustes.
3. Generar informe con fecha y filtros.
4. Cerrar el período el día 3. No reabrirlo; las correcciones de facturas cerradas conservan el historial y no reabren el período.

## 7. PWA, interfaz y accesibilidad

### Principios UX

- Mobile-first, español claro y etiquetas familiares para la comunidad.
- Una acción principal visible por pantalla; controles grandes y formularios breves.
- En todo formulario, cada campo muestra un ejemplo o sus reglas, y el error aparece debajo del campo y dice qué corregir. Todo campo de contraseña tiene un botón para mostrarla u ocultarla.
- Cada campo acepta solo el tipo de dato que espera: un nombre no admite números ni una lectura admite letras. El formulario avisa del error y el backend rechaza el dato aunque el formulario falle.
- **Confirmado:** un campo no deja escribir más de su límite ni caracteres que no espera, y avisa si recortó lo pegado. La contraseña no se recorta; si es muy larga, lo dice el error.
- **Confirmado:** la fecha del encabezado abre un calendario con los días de lectura y cobro (30, 31 y 1; en febrero, sus dos últimos días y el 1 de marzo), el último día para pagar (2) y el cierre (3). Cada día se puede pasar a Google Calendar con un enlace que solo lleva título y fecha; el sistema no se conecta a la cuenta de Google.
- **Confirmado:** cada persona elige el tipo de letra de toda la aplicación entre Cursiva (predeterminada), Clara, Apuntes, Arial y Times New Roman. La elección se guarda en el equipo.
- **Confirmado:** recargar la página o repetir un guardado nunca duplica un registro. Cada formulario que crea registros genera un UUID, lo repite en cada intento y conserva lo escrito si la página se recarga; el backend guarda cada UUID una sola vez y, si llega con datos distintos, responde conflicto sin cambiar nada.
- Lectura numérica legible, teclado numérico y confirmación visual de los dígitos introducidos.
- Evitar exigir memoria: mostrar nombre, vivienda, serie y lectura previa durante captura.
- Guardado local confirmado aunque no exista conexión.
- Indicadores persistentes para “sin conexión”, “pendiente”, “sincronizando”, “sincronizado” y “requiere atención”.
- Errores explicados con acción siguiente; no usar solo colores para expresar estados.
- Contraste, foco, navegación por teclado y objetivos táctiles adecuados.
- Confirmar antes de emitir, revertir, cerrar período o efectuar una acción irreversible.
- **Confirmado:** la interfaz parece una libreta de papel: la misma letra en toda la aplicación, cursiva si no se elige otra, textos sobre los renglones de una hoja crema, anotaciones como pegatinas con cinta y una hoja que gira de lado al cambiar de página. En computadora, las pantallas caben sin desplazarse siempre que se pueda. Sin animación si el dispositivo pide menos movimiento.
- **Confirmado:** un botón cambia entre tema claro y oscuro. La elección se conserva en ese dispositivo; sin elección, se usa el tema del dispositivo.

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
- Entorno local con npm y Supabase CLI. Docker Compose queda como opción futura (§12).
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
- **Vitest y Testing Library:** pruebas unitarias y de interfaz.
- **Playwright (confirmado):** pruebas end-to-end en un navegador real, en `apps/web/e2e/`.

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
- Los documentos financieros confirmados conservan su valor original y versiones auditables. El encargado puede corregir una factura cerrada sin reabrir el período, según §5; el sistema registra autor, fecha y cambios. Los pagos asentados se corrigen mediante reversión auditada.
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
| `households` | número único asignado por el sistema, responsable, nombre o referencia, sector y teléfono opcionales, estado, notas. |
| `meters` | vivienda, serie única entre los activos, marca o modelo, fecha de instalación, notas y estado. Cada fila es un contador instalado en una vivienda; su vigencia termina el día en que se instala el siguiente. |
| `billing_periods` | nombre/código, fechas, estado y marcas de apertura/cierre. |
| `reading_assignments` | período, vivienda/contador, responsable asignado y estado de ronda. |
| `meter_readings` | contador, tipo (mensual, inicial o final de un cambio), mes, valor entero en m³, contador dañado, estado (válida, por revisar, reemplazada o descartada), lectura que reemplaza, motivo, observación, actor y fecha. El consumo se calcula de las lecturas válidas y no se guarda. |
| `tariff_versions` | versión, vigencia, moneda, estado y aprobación. Solo valores aprobados; no poblar con precios inventados. |
| `tariff_rules` | versión, tipo de cargo o tramo, límites y fórmula/importe; restricciones que eviten solapes. |
| `invoices` | vivienda, período, número único, estado, totales, versión tarifaria, fecha de emisión y snapshot. |
| `invoice_lines` | factura, concepto, cantidad/unidad, precio/regla, subtotal y referencia al cálculo. |
| `payments` | vivienda, importe, moneda, fecha, método/referencia, actor, estado y reversión enlazada. |
| `payment_allocations` | pago, factura, importe; soporta asignaciones explícitas y parciales si se aprueban. |
| `meter_damage_reports` | contador, fecha del aviso, fecha límite y fecha del cambio; define qué meses pagan Q150. |
| `receipts` | vivienda, pago cuando exista, mes, número correlativo, estado, versión, snapshot de lo impreso y recibo al que reemplaza; cada edición crea una versión nueva. |
| `advance_payments` | pago, vivienda, mes cubierto e importe; se descuenta de la factura de ese mes al emitirla. |
| `adjustments` | vivienda/factura, tipo, importe, motivo, aprobación y actor; append-only o versionado. |
| `attachments` | ruta privada, tipo, tamaño, hash, entidad/propietario y metadatos; política de acceso. |
| `sync_events` | `event_id` único, actor, dispositivo opaco, tipo, recibido, resultado y código de conflicto; evitar guardar payload sensible redundante. |
| `audit_log` | actor, acción, entidad, referencia, motivo, timestamp; acceso restringido y retención definida. |

### Restricciones a definir en la migración inicial

- Unicidad de número de vivienda.
- Unicidad de mes y número de recibo entre los recibos vigentes.
- Unicidad de vivienda y mes entre los pagos por adelantado vigentes; los revertidos se conservan en el historial.
- Unicidad de serie activa de contador y vigencias no solapadas.
- Un evento de lectura idempotente por su `id` y una sola lectura válida por contador y mes. Si dos personas anotan números distintos, se conservan los dos hasta que una elija cuál vale, con motivo.
- `CHECK` para importes no negativos cuando aplique, importes positivos y estados válidos.
- Restricciones para que la asignación de pagos no exceda el monto disponible salvo política explícita.
- Índices por número de vivienda, serie, responsable, período, estado y fecha de movimientos.
- Claves foráneas y borrado restringido en registros históricos.
- Índices/consultas con filtro de tenant si en el futuro hay más de una comunidad. La primera versión no debe introducir multi-tenant sin requisito confirmado.

### Normalización y snapshots

Los datos maestros (viviendas, contadores, usuarios, versiones de tarifa) se separan de eventos (lecturas, pagos, ajustes) y documentos (facturas/líneas). Las líneas y snapshot de factura conservan los valores aplicados al emitir, aunque cambien datos maestros o tarifas futuras. No duplicar saldos editables como única verdad: calcularlos de movimientos o mantener proyección derivada reconciliable.

## 11. Estructura del repositorio

Monorepo con dos aplicaciones, frontend y backend, y un paquete compartido para esquemas Zod y tipos. Usa npm workspaces y Node.js 24.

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
│  │  ├─ e2e/                     # Playwright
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
│     ├─ drizzle.config.ts
│     └─ package.json
├─ packages/
│  └─ shared/                     # esquemas Zod y tipos compartidos
├─ bruno/                         # peticiones para probar la API a mano
├─ supabase/
│  ├─ config.jsonc
│  ├─ migrations/
│  ├─ seed.sql                     # datos ficticios locales únicamente
│  └─ tests/                       # políticas SQL/RLS
├─ scripts/
├─ .env.example                    # nombres de variables, nunca secretos
├─ .gitignore
├─ package.json                    # workspaces
├─ README.md
└─ SPEC.md
```

### Convenciones

- Organizar por dominio: `features` en el frontend y `modules` en el backend. El cálculo de facturación vive en un servicio del backend testeable, sin depender de la interfaz.
- Validar de nuevo en el backend toda entrada que llega del navegador, con los mismos esquemas Zod.
- Mantener esquemas/migraciones SQL versionados. Supabase CLI gestiona el stack local y sus migraciones; Drizzle aporta tipado y consultas al backend. Las migraciones SQL de `supabase/migrations/` son la única fuente de verdad; Drizzle se alinea con ese esquema y no genera su propio historial.
- Separar archivos de producción, secretos y datos reales del código y de fixtures.

## 12. Entorno local

El frontend y el backend corren directo con npm. Supabase local corre en Docker y lo administra Supabase CLI con los comandos `db:*`.

| Parte | En local | En la nube |
|---|---|---|
| Frontend | `npm run dev:web` | Vercel |
| Backend | `npm run dev:api` | Render |
| Base de datos, Auth y Storage | `npm run db:start` | Supabase |

En Windows, los comandos `db:*` usan la versión de Linux de Supabase CLI desde Ubuntu en WSL, porque Smart App Control bloquea la de Windows por no tener firma digital.

Docker Compose es opcional y se deja para después: conviene si se suma otra persona al desarrollo o si el despliegue llega a necesitar una imagen. Si se agrega, no debe duplicar el PostgreSQL ni el Auth de Supabase local.

Redis, RabbitMQ/“Core Rabbit” u otros brokers **no están acordados ni son necesarios** para el MVP descrito. La mención previa “Core Rabbit” se interpreta como **CodeRabbit** (herramienta de revisión de PR), confirmado en la solicitud. No agregar RabbitMQ: una cola local persistente en IndexedDB y una outbox en PostgreSQL bastan para la escala conocida hasta que se justifique un trabajador asíncrono.

Las URL y claves locales de Supabase no son credenciales de producción. Los archivos `.env` no se incluyen en Git.

### Variables de entorno (nombres ilustrativos)

Frontend (`apps/web`), solo valores públicos:

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_TEST_VERSION=        # true muestra el aviso de prueba
NEXT_PUBLIC_SENTRY_DSN=
```

Backend (`apps/api`), nunca llegan al navegador:

```text
SUPABASE_URL=
DATABASE_URL=
CORS_ORIGIN=                     # dominio del frontend
TRUST_PROXY=                     # proxies de Render
SENTRY_DSN=
```

Agregar únicamente las variables que el diseño de auth/acceso necesite. `.env.example` contiene nombres y notas, con valores vacíos o placeholders que no parezcan credenciales reales.

## 13. Seguridad y privacidad

### Autenticación y API

- Supabase Auth emite el JWT. El frontend inicia sesión directo con Supabase Auth usando la clave pública.
- La sesión se guarda en cookies `Secure` y `SameSite=Lax` del dominio del frontend, manejadas por `@supabase/ssr`. No son `HttpOnly` porque el cliente necesita leer el token para enviarlo al backend; no se guardan tokens en `localStorage`.
- El token de acceso dura poco y el cliente de Supabase lo renueva solo con el refresh token, que se rota en cada uso. Tras recargar la página, el cliente recupera la sesión desde la cookie.
- En cada petición, el cliente de API toma el token vigente de la sesión y lo envía en `Authorization: Bearer`. NestJS lo verifica con las llaves públicas de Supabase (JWKS) y revisa cuenta activa y rol en cada endpoint. Toda ruta es privada salvo las marcadas como públicas. Ver [ADR 0003](docs/arquitectura/adr/0003-verificacion-jwt.md).
- El registro público está desactivado; las cuentas se crean según [usuarios.md](docs/operaciones/usuarios.md).
- Como el token es legible desde JavaScript, la defensa contra XSS es obligatoria: Content Security Policy estricta, sin `dangerouslySetInnerHTML` con datos de usuario y dependencias revisadas.
- Si la cola offline sincroniza con un token vencido, espera a que la sesión se renueve con conexión; no se descartan eventos.
- CORS solo acepta el dominio del frontend; nunca `*`.
- Recuperación de cuenta: Supabase Auth envía un enlace de un solo uso al correo del encargado. El enlace vence en una hora y se gasta al presionar Guardar, no al abrirlo. La pantalla no revela si un correo tiene cuenta. El correo integrado de Supabase es solo para pruebas, así que producción necesita un servicio SMTP propio. El restablecimiento manual lo hace el responsable técnico desde el panel de Supabase.
- Al cambiar la contraseña se cierran las demás sesiones. El backend comprueba en cada petición que la sesión siga abierta, así que un token de una sesión cerrada deja de servir de inmediato.
- Con la sesión abierta, Supabase exige la contraseña actual para cambiarla; solo el enlace del correo permite hacerlo sin ella.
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
- Las fotos de contadores solo se guardan en casos excepcionales y con consentimiento; se conservan mientras respalden la lectura, con revisión periódica.

### Datos y operación

- RLS habilitada en tablas expuestas por API de Supabase, con pruebas negativas y positivas por rol, como defensa en profundidad.
- El backend entra a PostgreSQL con el usuario `backend`: no puede borrar ni cambiar tablas, no lee contraseñas y solo agrega registros al historial y a las lecturas, que nada más cambian de estado.
- `service_role`, `DATABASE_URL` y demás secretos solo en el backend y CI, con alcance mínimo.
- Cifrado TLS en tránsito y cifrado en reposo provisto por la infraestructura; respaldos según §16.
- Auditoría de cambios tarifarios, emisión, pagos, reversos, roles y exportaciones.
- No incluir nombres, teléfonos, credenciales, recibos o bases reales en repositorio, Issues, telemetría ni Figma.
- Definir minimización, conservación, eliminación, acceso/corrección y respuesta a incidentes antes de uso comunitario.
- CodeQL, Dependabot y escaneo de secretos (GitGuardian o alternativa aprobada) en GitHub.
- Sentry en frontend y backend, con filtrado de datos personales y retención configurada. No enviar a Sentry payloads, tokens, fotos, nombres ni datos financieros identificables.

### Revisión automatizada y CI

- **CodeRabbit** revisa PRs y aporta comentarios; no reemplaza la aprobación humana ni CI.
- GitHub Actions corre en cada push y PR: dependencias con lockfile, lint, TypeScript, pruebas, build y arranque de la base con sus migraciones. Las pruebas RLS se agregan con la primera política.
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
| Respaldos cifrados | Google Drive, con una cuenta solo para el sistema | Gratuito, 15 GB |

**Confirmado:** antes del uso sin Internet se publica una versión de prueba, solo con datos inventados, para que el encargado la instale y opine. Cada versión que llega a `main` se publica sola. Los pasos están en [publicacion.md](docs/operaciones/publicacion.md). **Propuesto:** las tres partes en Virginia, la región más cercana que comparten.

Límites de los planes gratuitos, revisados en diciembre de 2026:

- **Render Free:** el servicio se duerme tras 15 minutos sin tráfico y tarda cerca de un minuto en despertar. La sincronización offline reintenta, así que no se pierden datos, pero la primera carga puede ser lenta.
- **Supabase Free:** el proyecto se pausa tras 7 días sin actividad y no incluye respaldos automáticos, por lo que se necesitan respaldos propios programados. Storage tiene 1 GB en total.
- **Vercel Hobby:** solo para uso personal no comercial. Confirmar que un sistema comunitario que registra cobros entra en esa condición antes de producción.

### Respaldos

Decisión en [ADR 0002](docs/arquitectura/adr/0002-respaldos-google-drive.md).

- Se hace una copia automática cada semana y otra al cerrar cada mes. Incluye la base de datos y las fotos de Storage.
- La copia se cifra antes de subirla, porque contiene datos de los vecinos. La cuenta y la carpeta no se comparten con nadie más.
- Google Drive es solo respaldo; el sistema no lee ni escribe ahí su información diaria.

Pendiente para producción: dominio, región, entornos, responsables y cuándo pasar a planes de pago. De los respaldos falta definir cuánto tiempo se conservan, quién guarda la clave de cifrado, quién restaura, la prueba de restauración y cómo evitar la pausa de Supabase.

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

- Reglas de negocio principales confirmadas y registradas en §5 y `docs/requisitos/reglas-negocio.md`.
- Reglas del recibo tipo talonario confirmadas.
- Pendiente: confirmar las reglas propuestas de §5 y validar con el encargado los cálculos y el recibo.
- Criterio de salida: ejemplos revisados y diferencias resueltas antes de implementar facturación y comprobantes.

### Fase 2 — Requisitos y diseño

- Convertir RF/decisiones pendientes en Issues y criterios de aceptación.
- Dibujar contexto, flujo de lectura, facturación y pago.
- Crear wireframes y prototipos Figma de los cinco flujos prioritarios.
- Validar prototipo con el encargado del agua antes de desarrollo.

### Fase 3 — Preparar repositorio y documentación

- Confirmar protección de ramas, GitHub Project, campos, labels y vistas.
- Añadir estructura, README, plantillas, política de secretos y ADR inicial.
- Acordar lint, formatter, versionado y checks obligatorios.

### Fase 4 — Base técnica y auth

- Crear el monorepo con Next.js/Tailwind y NestJS, PWA inicial y entorno local con Supabase CLI.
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

### Antes de validar facturación y recibos

1. Confirmar las reglas propuestas y los elementos pendientes de §5.
2. Validar con el encargado los cálculos y el recibo pequeño, y definir la versión carta con logo.
3. Definir el tratamiento offline de pagos antes de habilitar registro de pagos sin conexión.

### Antes de producción

4. Confirmar dominio, presupuesto y planes de hosting; los proveedores previstos están en §16.
5. Completar la política de respaldos de §16: retención, clave de cifrado, prueba de restauración, disponibilidad y responsable de recuperación.
6. Acordar política de privacidad, soporte, capacitación e incidentes con la comunidad.
7. Elegir el servicio SMTP y el remitente de los correos de acceso. No documentar en el repositorio la dirección del encargado.
8. Convertir pendientes prioritarios en Issues del board con criterios de aceptación.

### Mejoras pedidas para después

Pedidas por Cristofer el 2026-12-25. Cada una necesita su Issue antes de programarse.

9. Agregar fechas propias al calendario, como el límite para cambiar un contador dañado, con su enlace a Google Calendar.
10. Entrar con Google o con Apple, solo para cuentas que ya existen en el sistema.
11. Verificación en dos pasos con una aplicación como Google Authenticator.
12. Correo de restablecer la contraseña con el diseño de Agua Panalvia, enviado desde un servicio gratuito y oficial que no llegue a spam (punto 7).
13. Caché con Redis, solo si hay un problema de velocidad medido y con un ADR aprobado.
14. Aceptar los términos y el aviso de privacidad la primera vez que se entra, con la fecha y la versión aceptada. El COCODE aprueba el texto.
15. Eliminar la cuenta desde Configuración, con la contraseña y sin dejar el sistema sin encargado. **Confirmado:** se borran correo, nombre, foto y acceso, y los movimientos quedan a nombre de "Usuario eliminado".
16. Permitir solo 3 intentos de entrar cada 5 minutos por conexión. Supabase Auth deja hasta 30 seguidos y no permite bajarlo: falta decidir cómo hacerlo antes de usar datos reales.
17. Versiones con SemVer, tag y release en `main`: `v0.1.0` al terminar las lecturas y `v1.0.0` cuando el COCODE use el sistema.

Pedidas por Cristofer el 2026-12-27, tras usar la versión de prueba en su teléfono:

18. Rediseñar la experiencia en el teléfono: más fácil de usar y mejor acomodada. Incluye mostrar en el menú inferior el número amarillo de lecturas pendientes, que hoy solo aparece en la computadora.
19. Mantener la base de datos en 3FN y con RLS en cada tabla nueva, y revisarlo antes de agregar facturas y pagos.
20. Rapidez y crecimiento: índices según las consultas reales, vistas para resúmenes y reportes, y tareas automáticas donde ahorren trabajo. **Propuesto:** triggers solo para proteger datos, como impedir que se cambie una factura emitida; los cálculos y las reglas siguen en el backend (ADR 0001).
21. GitHub Secrets cuando una tarea automática los necesite, como el respaldo semanal cifrado (§16). Las claves del backend siguen en Render.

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

1. Confirmar las reglas propuestas y los elementos pendientes de §5.
2. Validar con el encargado los cálculos y el recibo pequeño.
3. Acordar pagos offline y dispositivos para el uso inicial.
4. Convertir los pendientes prioritarios en Issues del board, asignar fase/prioridad y criterios de aceptación.
5. Crear los flujos y prototipos Figma de lectura offline, sincronización, factura y pago; validarlos con el encargado.
6. Confirmar decisiones de seguridad mediante ADR.
7. Iniciar el esqueleto Next.js + NestJS + Supabase CLI cuando los pendientes bloqueantes estén resueltos.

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
| 1.2 | Reglas confirmadas de tarifa, mora, lecturas, pagos, usuarios, recibos, reportes y carga inicial; pendientes reorganizados. |
| 1.3 | Recibo tipo talonario, numeración mensual, pago por adelantado, fechas de lectura y pago, contador dañado, mes sin lectura y corrección de recibos pagados. |
| 1.4 | Contenido del resumen mensual y anual, cuadre del saldo y total en efectivo. |
| 1.5 | Recibos guardados como datos y respaldos cifrados en Google Drive (ADR 0002). |
| 1.6 | npm workspaces, Node.js 24, Vitest y migraciones SQL de Supabase confirmados; CI en cada push. |
| 1.7 | Recuperación de cuenta y cobro de varios meses sin lectura, con reparto de los metros sobrantes. |
| 1.8 | Tablas de usuarios y roles, verificación del JWT (ADR 0003), registro público desactivado y Bruno para probar la API. |
| 1.9 | Docker Compose pasa a opción futura; en Windows, Supabase CLI corre desde WSL. |
| 1.10 | Pantalla de login, reglas de contraseña, ayudas en los formularios y Playwright confirmado para las pruebas E2E. |
| 1.11 | Restablecimiento de la contraseña por correo y cierre inmediato de las sesiones. |
| 1.12 | Padrón de viviendas con número fijo asignado por el sistema e historial de cambios. |
| 1.13 | Estilo de libreta aprobado y tema claro u oscuro. |
| 1.14 | Recargar la página o repetir un guardado no duplica registros. |
| 1.15 | Contadores de cada vivienda, con serie opcional e historial de cambios. |
| 1.16 | Historial de todas las viviendas y de cada una, con filtros y por páginas; notas de la vivienda de 250 letras como máximo. |
| 1.17 | Calendario con los días de lectura, pago y cierre, tipo de letra a elección y campos que no admiten más de su límite. |
| 1.18 | Lecturas del mes sin decimales, con consumo, correcciones, dos lecturas por revisar y lectura final e inicial al cambiar un contador. |
| 1.19 | Versión de prueba antes del uso sin Internet, usuario de la base con permisos mínimos y aplicación instalable. |
| 1.20 | Mejoras pedidas tras usar la versión de prueba: teléfono, base de datos, rapidez y secretos. |
