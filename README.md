# Terreno en venta en Puembo · Rotsy Araque

Página de un solo terreno (4.330 m², calle Abdón Moya, Puembo) con recorrido 3D, entorno 3D, plano topográfico, videos, galería y registro previo.

## Qué editar
Todo lo que cambia está en `js/config.js`:
- `whatsapp`: número con código de país, sin `+` ni espacios (593 + 9 dígitos).
- `price`, `area`, `videos` (agrega aquí el **video informativo** cuando esté listo: súbelo a `video/` o usa un enlace de YouTube `https://www.youtube.com/embed/ID`).
- `leadEndpoint`: URL para guardar los registros en Google Sheets (ver abajo).
- `mapogEmbed`: enlace de un mapa de MAPOG, si lo creas, para incrustarlo bajo el mapa 3D.

## Guardar los registros en Google Sheets
1. Crea una hoja de cálculo → Extensiones → Apps Script.
2. Pega esto y guarda:
```js
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sh.getLastRow() === 0) sh.appendRow(["Fecha","Nombre","WhatsApp","Correo","Uso","Pago","Plazo","Presupuesto","Calificación"]);
  sh.appendRow([d.fecha, d.nombre, d.telefono, d.email, d.uso, d.pago, d.plazo, d.presupuesto, d.calificacion]);
  return ContentService.createTextOutput("ok");
}
```
3. Implementar → Nueva implementación → Aplicación web → Ejecutar como: tú · Acceso: Cualquier persona.
4. Copia la URL y pégala en `leadEndpoint` de `js/config.js`.

Cada registro llega con una calificación (Caliente / Tibio / Frío) según forma de pago y plazo.

## Publicar en GitHub Pages
1. Sube esta carpeta a un repositorio de GitHub.
2. Settings → Pages → Source: *Deploy from a branch* → rama `main`, carpeta `/ (root)`.
3. En 1–2 minutos queda en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

## Créditos de datos
Imágenes satelitales © Esri · Relieve © Mapzen/AWS Terrain Tiles · Edificios y lugares © OpenStreetMap · Iconos: Flaticon UIcons.
Distancias en línea recta y delimitación sobre la foto: referenciales.
