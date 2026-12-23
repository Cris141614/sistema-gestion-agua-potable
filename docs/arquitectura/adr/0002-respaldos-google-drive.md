# ADR 0002: Respaldos cifrados en Google Drive

- **Estado:** Aceptado
- **Fecha:** 2026-12-23
- **Issue:** #26

## Contexto

Supabase Free no hace respaldos automáticos y da 500 MB de base de datos y 1 GB de Storage. El historial de recibos debe conservarse y poder recuperarse si algo se borra o falla, sin agregar costos al inicio.

## Decisión

- **Recibos:** la base de datos guarda los datos de cada recibo tal como se emitió. El PDF no se guarda; se vuelve a crear cuando se necesita.
- **Fotos:** las de perfil y las de contadores en casos excepcionales se guardan en Supabase Storage.
- **Respaldo:** una copia cifrada de la base y las fotos se sube a Google Drive cada semana y al cerrar cada mes, con una cuenta nueva, usada solo para el sistema.

## Consecuencias

- Los 15 GB gratuitos se comparten con Gmail y Google Fotos; por eso la cuenta es exclusiva del sistema.
- Si se pierde la clave de cifrado, las copias no se pueden abrir. La clave se guarda fuera de Drive y del repositorio.
- Un cambio en el diseño del recibo no debe alterar los anteriores, así que cada recibo guarda también la versión del diseño con que se emitió.
- Falta definir retención, responsables, prueba de restauración y la forma técnica de subir las copias.

## Alternativas consideradas

- **Google Drive como lugar principal de los recibos:** separa los archivos de los datos y complica permisos y correcciones. Se descarta.
- **Guardar cada PDF en Supabase Storage:** ocupa espacio con algo que se puede volver a crear. Se descarta.
- **Plan de pago de Supabase:** incluye respaldos diarios, pero agrega un costo mensual. Se puede reconsiderar más adelante.
