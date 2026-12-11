# Changelog

Todos los cambios notables de Pay Notifier se documentan aquí.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el
proyecto usa [versionado semántico](https://semver.org/lang/es/).

## [Unreleased]

### Cambiado

- **Inicio**: ahora solo muestra los cobros de hoy — el último en la tarjeta
  destacada y hasta cinco más debajo. Los cobros de días anteriores quedan en
  **Historial**.

### Corregido

- **Inicio**: el nombre del remitente en la tarjeta del último cobro ya no se
  corta con puntos suspensivos; si no entra en una línea, baja a una segunda.
- **Inicio** e **Historial**: los cobros se muestran siempre del más reciente al
  más antiguo, incluso al abrir la app con varias notificaciones pendientes de
  procesar.

## [1.1.6] - 2026-12-06

### Agregado

- **Ajustes → Acceso a notificaciones**: muestra si el permiso está concedido y si el
  `NotificationListenerService` está realmente enlazado, con un indicador
  **Conectado**, **Desconectado** o **Desactivado**.
- Botón **Conectar** cuando el permiso está concedido pero el servicio quedó desconectado:
  ejecuta `requestRebind()` y comprueba el resultado antes de avisar.
- Aviso en **Inicio** cuando el servicio está desconectado; al tocarlo lleva a Ajustes.

### Cambiado

- El aviso de Inicio ahora distingue entre permiso desactivado y servicio desconectado.

## [1.1.5] - 2026-11-22

### Cambiado

- **Inicio**: la tarjeta del último cobro ahora usa un fondo verde claro con el
  monto y el nombre del depositante mucho más grandes, para poder leer el cobro
  sin depender de la notificación de voz.
- **Historial**: la tarjeta de resumen pasa a tres cifras compactas (hoy, 7 días
  y total), de modo que ambas pantallas tengan una identidad visual distinta.
- Los importes se ajustan al ancho de pantalla para no cortarse en móviles
  pequeños.

## [1.1.4] - 2026-11-19

### Corregido

- Deduplicación nativa: el ID pendiente incluye `postedTime` y la clave de la
  notificación, para que dos cobros iguales recibidos en momentos distintos no se
  reemplacen ni se dejen de anunciar con la app cerrada.
- Claves de deduplicación en la base de datos: las referencias ahora se combinan
  con banco y remitente, y las notificaciones sin referencia usan el ID nativo,
  evitando que cobros legítimos se descarten por reutilizar una referencia.

## [1.1.3] - 2026-11-14

### Cambiado

- Nuevo icono de la app: moneda verde con el símbolo “Bs”, sobre fondo verde
  profundo, con capas adaptativas y versión monocromática para Android.
- Se agregó `expo-splash-screen` con una pantalla de inicio a juego.

## [1.1.2] - 2026-11-13

### Agregado

- Pantalla **Desarrollado por** con datos del desarrollador, correo de contacto y
  una sección de donaciones voluntarias con un número de cuenta BNB de ejemplo.
- Botón para copiar el número de cuenta al portapapeles, con confirmación visual.
- Acceso a esa pantalla desde **Ajustes → Desarrollado por: Ismael Jancko**.

### Cambiado

- El anuncio por voz ahora usa el stream de notificaciones (`USAGE_NOTIFICATION`), por lo que
  respeta el volumen de notificaciones, el modo silencio y No molestar.
- El retardo antes del anuncio es configurable en Ajustes: 0.5 s, 1 s o 1.5 s (1 s por defecto).
- **Inicio** ahora muestra el último cobro recibido (monto, quién pagó, banco, día, hora y
  referencia) y los cobros anteriores. El resumen de hoy, 7 días y total pasó a **Historial**.
- **Inicio** avisa cuando el acceso a notificaciones está desactivado, con acceso directo a los
  ajustes del sistema.

## [1.1.0] - 2026-11-08

### Agregado

- Anuncio por voz del monto recibido (“20 bolivianos recibidos”) mediante
  `TextToSpeech` nativo, con la app abierta o cerrada.
- Ajuste **Anunciar cobros por voz** en Ajustes, activado por defecto, y botón
  **Probar voz**.
- Aviso en Ajustes cuando falta un motor de voz o una voz en español.
- La versión mostrada en Ajustes ahora se lee de `app.json` en lugar de estar
  escrita a mano.

### Cambiado

- El anuncio espera ~0.5 s desde que el banco publica la notificación para no
  pisar su sonido. El retardo se compensa con `postedTime`, así que no se suman
  esperas si el sistema entrega la notificación tarde.

### Corregido

- Las filas de Ajustes usaban `colors.card`, que no existe en la paleta; ahora
  usan `colors.surface` y respetan el tema claro/oscuro.

## [1.0.0] - 2026-11-06

### Agregado

- Detección automática de cobros desde notificaciones de bancos y billeteras
  bolivianas, con la app abierta o cerrada.
- Soporte para BNB, BMSC, Banco Unión, Banco Bisa, BCP Bolivia, Banco Económico,
  BancoSol, Yape, Yasta, Altoke, ZAS, Tigo Money y YOLO.
- Registro de monto en bolivianos, quién paga, banco o billetera y hora.
- Inicio con resumen y últimos cobros, e historial agrupado por día.
- Deduplicación por `source_key` para que un mismo cobro no se registre dos veces.
- Tema claro/oscuro y datos locales sin backend.

### Corregido

- Detección de cobros de Yasta cuando el monto aparece antes de “Bs”.
- Crash cuando el módulo nativo de notificaciones no está incluido en el build.
- Ajustes de compilación para EAS.

[1.1.5]: https://github.com/ismaelbob/pay-notifier/compare/v1.1.4...v1.1.5
[1.1.4]: https://github.com/ismaelbob/pay-notifier/compare/v1.1.3...v1.1.4
[1.1.3]: https://github.com/ismaelbob/pay-notifier/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/ismaelbob/pay-notifier/compare/v1.1.0...v1.1.2
[1.1.0]: https://github.com/ismaelbob/pay-notifier/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/ismaelbob/pay-notifier/releases/tag/v1.0.0
