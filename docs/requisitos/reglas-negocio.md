---
tipo: reglas-negocio
estado: parcialmente-validado
fuente: respuestas-cocode-2026-12-04
---

# Reglas confirmadas y pendientes

Esta nota reúne reglas confirmadas por Cristofer y los elementos que aún dependen de evidencia o revisión. Las decisiones se confirmaron en conversación el 2026-12-17 y el 2026-12-23; las del 23 reemplazan a las anteriores cuando difieren. El registro original está en [[respuestas-cocode-2026-12-04]] y la especificación general en [SPEC.md](../../SPEC.md).

## Tarifa mensual y consumo

**Respuesta registrada:** el contador mide en m³; hay un cargo fijo mensual de Q25 para todas las viviendas; de 1 a 5 m³ se cobran Q50, incluidos los Q25 fijos; al superar 5 m³, cada m³ vale Q3.50.

**Regla confirmada por Cristofer el 2026-12-17:** con el servicio activo y 0 m³ de consumo, se cobran Q25 por el cargo fijo mensual.

**Regla confirmada por Cristofer el 2026-12-17:** los primeros 5 m³ cuestan Q50 en total, incluido el cargo fijo. Cada m³ que exceda los 5 agrega Q3.50. Ejemplo confirmado: 6 m³ cuestan Q53.50 antes de multas y deudas previas.

**Regla confirmada por Cristofer el 2026-12-17:** los contadores se leen en m³ enteros, sin decimales.
**Regla confirmada por Cristofer el 2026-12-17:** el total se redondea hacia abajo al múltiplo de Q0.50 anterior. Ejemplo confirmado: Q53.99 se cobra como Q53.50.

## Evidencia fotográfica

**Regla confirmada por Cristofer el 2026-12-17:** las fotos de contadores se toman solo en casos excepcionales y con consentimiento de los vecinos. Se conservan mientras sean necesarias para respaldar la lectura, con revisión periódica.

## Usuarios y aprobaciones

**Regla confirmada por Cristofer el 2026-12-17:** al inicio, solo el encargado del agua usa el sistema para leer contadores, cobrar, administrar y consultar reportes. Puede confirmar lecturas observadas, emitir facturas, registrar pagos y corregir operaciones sin aprobación previa de otra persona. Inicia sesión con un correo personal existente. Si se pierde o roban su teléfono, se bloquea el acceso de ese dispositivo y se avisa al responsable técnico.

**Regla confirmada por Cristofer el 2026-12-23:** si el encargado olvida la contraseña, la restablece con un enlace enviado a su correo. Si pierde acceso al correo, el responsable técnico restablece la cuenta.

## Cambios de tarifa

**Regla confirmada por Cristofer el 2026-12-17:** el encargado solo puede cambiar la tarifa después de que el COCODE la apruebe en reunión. La tarifa nueva se aplica desde el siguiente período mensual y no modifica períodos ya iniciados.

## Conexiones nuevas

**Regla confirmada por Cristofer el 2026-12-17:** una conexión nueva cuesta Q1,500, se paga de una vez y el solicitante aporta todos los materiales.

## Mora, multas y corte

**Respuesta registrada:** el pago vence el día 2; desde el día 3 hay una multa de Q25 que se acumula cada mes sin pagar. A los tres meses sin pago se emite orden de desconexión. La reconexión cuesta Q1,000. Nadie puede perdonar una multa.

**Regla confirmada por Cristofer el 2026-12-17:** por cada factura que siga pendiente, se agrega una multa de Q25 el primer día 3 y otra multa de Q25 cada día 3 de los meses siguientes mientras continúe impaga.

**Regla confirmada por Cristofer el 2026-12-17:** si una factura venció el 2 de enero y continúa impaga, la orden de desconexión se emite el 3 de abril, al cumplirse tres meses desde el primer día de mora.

**Regla confirmada por Cristofer el 2026-12-17:** la orden deja el servicio pendiente de corte. El encargado realiza el corte y lo registra en el sistema.
**Regla confirmada por Cristofer el 2026-12-17:** para reconectar se cobran Q1,000 más todas las facturas y multas pendientes.

## Lecturas faltantes o anómalas

**Respuesta registrada:** las lecturas se hacen al inicio del mes, los días 1 y 2. Si no se puede leer el contador, queda pendiente y se cobran dos meses en la siguiente lectura. Si la lectura es menor que la anterior, se cobran Q50. Un contador dañado debe cambiarse; si no se cambia, se aplica una multa mensual de Q150.

**Regla confirmada por Cristofer el 2026-12-23:** el encargado lee y cobra el día 30, el 31 o el 1, siempre por el agua del mes que termina. El último día para pagar es el 2 y desde el 3 hay multa. El período cierra el día 3 y no se reabre.

**Regla confirmada por Cristofer el 2026-12-23:** si un mes no se pudo leer, en la siguiente lectura se cobran los dos meses y se reparten los metros. Ejemplo: 8 m³ son 4 y 4, Q100 en total. El mes en que no se pudo leer no genera multa.

**Regla confirmada por Cristofer el 2026-12-23:** con dos o más meses sin lectura se aplica lo mismo: los metros se reparten por igual entre todos los meses. Ejemplo: 9 m³ en tres meses son 3, 3 y 3, Q150 en total.

**Regla confirmada por Cristofer el 2026-12-23:** si los metros no se reparten exacto, los sobrantes van a los meses más recientes. Ejemplo: 11 m³ en enero y febrero son 5 y 6, Q103.50 en total.

**Regla confirmada por Cristofer el 2026-12-23:** si la lectura actual es menor que la anterior, el sistema avisa y el encargado decide si el contador está dañado o si se anotó mal.

**Regla confirmada por Cristofer el 2026-12-17:** el encargado del agua determina si un contador está dañado.

**Regla confirmada por Cristofer el 2026-12-23:** el responsable tiene dos meses para cambiar el contador dañado; en ellos se cobra lo mismo que el mes anterior y el recibo dice "Contador dañado". Desde el tercer mes se cobran Q150 fijos, sin importar el consumo, hasta que lo cambie.

**Regla confirmada por Cristofer el 2026-12-17:** al cambiar el contador, no se cobra la multa de Q150 durante ese mismo mes.

## Viviendas y deuda previa

**Respuesta registrada:** una vivienda vacía y con el servicio cortado no paga; no hay cobro por traspaso, pero el nuevo responsable debe pagar la deuda del anterior.

**Regla confirmada por Cristofer el 2026-12-17:** una vivienda deja de generar el cargo mensual desde el mismo período en que el encargado registra el corte.
**Regla confirmada por Cristofer el 2026-12-17:** la deuda permanece asociada a la vivienda/servicio cuando cambia el responsable y el nuevo responsable debe pagarla. No se cobra por el cambio de responsable.
**Regla confirmada por Cristofer el 2026-12-17:** una vivienda vacía paga el cargo fijo de Q25 mientras el servicio permanezca activo.

## Pagos y correcciones

**Respuesta registrada:** solo se acepta efectivo y pago completo; cualquier exceso se devuelve; el encargado puede anular un pago o corregir una factura por cualquier motivo que considere.

**Regla confirmada por Cristofer el 2026-12-17:** el efectivo es el único medio de pago aceptado.

**Regla confirmada por Cristofer el 2026-12-17:** no se aceptan pagos parciales; se paga el total pendiente.
**Regla confirmada por Cristofer el 2026-12-17:** el excedente pagado se devuelve después, en el momento que acuerde el encargado.
**Regla confirmada por Cristofer el 2026-12-23:** el cargo fijo puede pagarse por adelantado, por ejemplo 12 meses por Q300. Si un mes adelantado tiene consumo, se cobra solo la diferencia.

**Regla confirmada por Cristofer el 2026-12-23:** si se pagan varios meses juntos, se emite un solo recibo con el total.

**Regla confirmada por Cristofer el 2026-12-23:** tres meses atrasados con 0 m³, pagados antes de que venza el último, suman Q150: Q75 de cargo fijo y Q75 de multas.

**Regla confirmada por Cristofer el 2026-12-17:** el encargado registra un motivo al anular un pago o corregir una factura solo si lo considera necesario.
**Regla confirmada por Cristofer el 2026-12-23:** después del cierre del día 3 se puede corregir una factura cerrada sin reabrir el período. Si no se ha pagado, se edita en pantalla. Si ya se pagó, el recibo se anula y sale otro con el mismo número y el total correcto; se cobra o devuelve solo la diferencia.

**Regla confirmada por Cristofer el 2026-12-17:** toda corrección conserva la versión original y un historial completo que registra quién hizo el cambio, cuándo y qué corrigió.

## Comprobantes y reportes

**Regla confirmada por Cristofer el 2026-12-17:** se requieren recibos tamaño carta, una versión pequeña equivalente al talonario actual y PDF para compartir.

**Regla confirmada por Cristofer el 2026-12-23:** el recibo pequeño reproduce el talonario actual, de 25 × 10 cm, y siempre sale lleno desde el sistema. El contenido de cada campo está en SPEC §5.

**Regla confirmada por Cristofer el 2026-12-23:** el número de recibo es un correlativo que reinicia en 01 cada mes y se asigna al leer el contador, en el orden de la ruta, con dos dígitos como mínimo. El encargado puede cambiarlo y no identifica a la vivienda.

**Regla confirmada por Cristofer el 2026-12-23:** el encargado puede editar en pantalla cualquier dato de un recibo sin pagar. Se genera otro PDF, se actualizan deuda y cuadre, y queda historial.

**Regla confirmada por Cristofer el 2026-12-23:** el recibo se entrega solo después del pago. "Cancelado" marca los recibos pagados que aún no se han entregado.

**Regla confirmada por Cristofer el 2026-12-23:** la primera lectura de un contador no genera cobro.

**Regla confirmada por Cristofer el 2026-12-23:** el encargado puede copiar los datos de la pantalla a su talonario físico sin imprimir. El PDF para enviar lleva un solo recibo, solo con la parte del cliente, y nunca datos de dos vecinos; la hoja carta con dos recibos es solo para imprimir y cortar.

**Regla confirmada por Cristofer el 2026-12-23:** el resumen mensual y el anual caben en una hoja carta e incluyen también la cantidad de casas cobradas y pendientes.

**Regla confirmada por Cristofer el 2026-12-23:** el resumen muestra las conexiones nuevas, las reconexiones y los pagos por adelantado en líneas aparte del agua y las multas, y termina con el total en efectivo. El contenido completo está en SPEC §5.

**Regla confirmada por Cristofer el 2026-12-17:** los recibos llevan la firma del encargado del agua.

**Regla confirmada por Cristofer el 2026-12-17:** los reportes mensuales y anuales incluyen consumo total en m³, monto facturado, monto cobrado y saldo pendiente. El encargado revisa los reportes y los presenta al COCODE.

## Carga inicial

**Regla confirmada por Cristofer el 2026-12-17:** al iniciar el sistema se carga el mes anterior y todas las deudas que continúen pendientes de meses más antiguos. El encargado valida las viviendas, lecturas y saldos iniciales antes de comenzar a cobrar.

## Ejemplos para validar cálculos

Dos recibos reales coinciden con la tarifa confirmada: 14 m³ son Q81.50, y 3 m³ con una multa son Q75.

**Pendiente:** confirmar las reglas propuestas y los elementos pendientes de SPEC §5.

## Criterio de uso

Las reglas marcadas como confirmadas son la definición de negocio acordada para el proyecto. Los puntos marcados como pendientes se resuelven antes de implementar las partes que afectan.
