# Guest Book de Mexico Luxe Stays

Villa Aqua y Kasa Kefi comparten `guestbook/guide-v2.html`, `assets/js/guestbook-v2.js` y `assets/css/guestbook-v2.css`. Los datos se editan en `guestbook/villa-aqua.json` o `guestbook/kasa-kefi.json`. En despliegues existentes, las variables `GUESTBOOK_AQUA_SLUG` y `GUESTBOOK_KEFI_SLUG` apuntan a cada villa.

## Probar en local

```sh
GUESTBOOK_AQUA_SLUG=guestbook-aqua-local-testing-012345 \
GUESTBOOK_KEFI_SLUG=guestbook-kefi-local-testing-012345 node serve.mjs
```

Abre `http://localhost:3000/guestbook-aqua-local-testing-012345?lang=es` o `http://localhost:3000/guestbook-kefi-local-testing-012345?lang=en`. Para probar los formularios, revisa el borrador en WhatsApp y cierra la ventana.

## Contactos y PDF privados

Se configuran como variables de entorno en Vercel, fuera del repositorio:

- `GUESTBOOK_AQUA_STAFF_CONTACTS`: JSON con `concierge` y `emergency` (se muestra como Manager), cada uno con `name` y `phone`. El teléfono de `concierge` también se usa en el botón Concierge. Sin esta variable, la guía muestra solo el WhatsApp general.
- `GUESTBOOK_AQUA_WIFI` y `GUESTBOOK_KEFI_WIFI`: JSON con `network` y `password`. Sin ambos datos, el recuadro de WiFi no aparece.
- `GUESTBOOK_AQUA_PDF_URLS` y `GUESTBOOK_KEFI_PDF_URLS`: JSON con el `id` de cada menú y su URL https. Los menús sin URL no se muestran.

## Preparar una reserva

1. Crea un JSON de trabajo fuera del repositorio. Usa las propiedades opcionales `mainGuest`, `checkIn`, `checkOut`, `rooms`, `guestCount`, `adults`, `children`, `allergies`, `reference` y `events`. Las fechas usan `AAAA-MM-DD` y los recuentos son números. Si se facilita `reference`, se añade a los borradores de WhatsApp para que el concierge pueda identificar la reserva.
2. En `events`, cada elemento lleva `date` y `title`. También admite `time` en formato local de 24 horas (`HH:MM`) y `detail`. Para `title`, `detail` y `allergies` se puede usar un texto común o un objeto con claves `es` y `en`.
3. Ejecuta `node scripts/guestbook-booking.mjs villa-aqua /ruta/privada/reserva.json`, o sustituye `villa-aqua` por `kasa-kefi`. El comando incorpora un registro cifrado al JSON de la villa y imprime el identificador del registro y devuelve un código aleatorio. Comparte el código o añádelo tras `#?res=` al final de la URL privada de la villa. Se necesita HTTPS en el sitio y se admite `localhost` para pruebas.

El código, el enlace de reserva y su QR dan acceso a los mismos datos. Compártelos con el huésped autorizado. Guarda únicamente el registro cifrado en el repositorio. Para retirar una reserva del sitio, elimina su registro del JSON y publica esa versión. Una persona que ya tenga el registro cifrado y su código puede conservar el acceso a esa copia.

## Generar QR en macOS

Con Swift disponible, genera el SVG localmente pasando la URL por la entrada estándar. Para QR privados, guarda los archivos fuera del repositorio con permisos de usuario.

```sh
umask 077
read -r URL_GUESTBOOK
printf '%s\n' "$URL_GUESTBOOK" | swift scripts/guestbook-qr.swift > /ruta/privada/reserva.svg
unset URL_GUESTBOOK
```

Pega el enlace de villa para el QR general o el enlace con fragmento para el QR de una reserva. Los SVG representan enlaces de acceso y se entregan por los mismos canales.

## Mantener el contenido

- Las tarifas numéricas usan `price.amount`, `price.currency` y una condición ES/EN opcional en `price.qualifier`. Para porcentajes, usa `price.rate` como fracción. Cada villa tiene su tasa en `extras.vatRate`.
- El teléfono general usa `whatsapp`. `contacts.concierge` admite un teléfono distinto y `contacts.emergency` define la llamada de emergencias.
- Incrementa `rulesVersion` cuando cambien las reglas. La aceptación anterior deja de aplicarse y solo se conserva en el navegador.

## Pendiente · Reservas automáticas desde Hostaway

Usar Hostaway como fuente de reservas para Villa Aqua y Kasa Kefi. Ampliar la integración existente en Vercel para eliminar la carga manual y consultar la reserva vigente al abrir el Guest Book. Los JSON de villa guardan el contenido de la guía y los formularios siguen abriendo WhatsApp.

- Recibir avisos de alta y actualización de Hostaway. Para cada reserva confirmada, generar un enlace privado y guardarlo en un campo de la reserva. Configurar el mensaje de llegada para incluir ese campo cuando tenga valor.
- Al abrir el enlace, validar que corresponde a la villa y a una reserva activa. Mostrar nombre del huésped principal, fechas y recuentos disponibles. Un cambio de fechas debe reflejarse en el mismo enlace y una cancelación debe retirar el acceso a la reserva.
- Confirmar dónde se registran las habitaciones asignadas, las alergias y los eventos con hora. Mostrar estos datos cuando existan en los campos acordados.
- Probar una confirmación, un cambio de fechas y una cancelación con una reserva de prueba antes de activar el envío a huéspedes.

Referencias de Hostaway para los [avisos de reserva](https://api.hostaway.com/documentation) y los [campos personalizados en mensajes](https://support.hostaway.com/hc/en-us/articles/360002563714-Listings-and-Reservations-Manage-Custom-Fields).

## Pendiente · Reglas y recámaras de Kasa Kefi

- Pedir las instrucciones de uso de la alberca, las fogatas y la chimenea de etanol, junto con sus horarios o restricciones.

## Contenido de Extras y salida de Kasa Kefi

- Las fichas de desayuno, chef privado, spa, catas y otras experiencias están en Extras. El pedido de pre-stock se prepara con el formulario y se abre en WhatsApp. El PDF de las reglas para perros se enlaza con `GUESTBOOK_KEFI_PDF_URLS` (`pet-rules`).
- El depósito vigente es de 500 USD, confirmado en PAG-03. Kefi acepta efectivo al llegar y normalmente utiliza una retención en tarjeta. PAG-06 fija la liberación de la retención en 15 días. Queda por confirmar dónde se dejan las llaves y a quién se avisa al salir.

## Pendiente de confirmar · Villa Aqua

- Tarifas de horas extra de chef y mayordomo.
- Precio del late check-out hasta las 5:00 PM: Travefy indica 500 USD en unos itinerarios y 600 USD en otro.
- Horario de housekeeping: la guía dice de 9:00 AM a 4:00 PM y Travefy, de 9:00 AM a 3:00 PM.
- Inicio del horario de silencio: la guía y el machote en español dicen 11:00 PM; el machote en inglés, 10:00 PM.
- Planos de la villa para la asignación de habitaciones.
