# Mapa de la aplicación

## Punto de entrada

- `src/main.jsx` monta React.
- `src/App.jsx` resuelve las cinco rutas públicas sin agregar un router externo.
- Los estilos compartidos y la capa dark-mode están en `src/styles/css.js`.

## Publicación incremental

El registro único vive en `src/data/modules.js`. Cada entrada define `id`,
`slug`, `title`, `subtitle`, `route`, `icon` y `status`.

Estados admitidos:

- `coming_soon`: muestra una pantalla amable de preparación.
- `active`: habilita el reproductor o visor correspondiente.
- `hidden`: no aparece en el Hub y no publica la ruta.

`PREVIEW_ACTIVE_MODULES` es solo para pruebas locales; debe quedar vacío al
publicar módulos pendientes.

## Contenidos

- `bautismo.js`, `presbiterio.js`, `rosario.js` y `viacrucis.js` alimentan el
  reproductor por escenas.
- Cada escena admite `audioUrl`, `imageUrl`, `title`, `subtitle` y `body`.
- `triptico.js` mantiene cuatro zonas de cámara con tiempos y transform-origin.
- La imagen de prueba `/triptico-preview.svg` permite validar el movimiento sin
  depender de un material final.
- `src/data/validation.js` valida catálogo, escenas, medios, tiempos y cámara.
  El comando `npm run check:data` también se ejecuta dentro del build.

## Robustez de audio, rutas y errores

- Los audios se descargan a Blob antes de reproducirse para mantener el seek
  fiable sin depender de HTTP Range/206. Cada cambio de escena aborta la carga
  anterior y limpia el elemento.
- El Worker reescribe las recargas directas de la SPA a `index.html` sin alterar
  assets estáticos.
- `GlobalErrorBoundary` ofrece una recuperación global con botón de retorno al
  inicio si React encuentra un error inesperado.

## Cierre

`src/components/FeedbackScreen.jsx` conserva la despedida de dos fases y la
calificación por estrellas. El envío queda apagado mientras
`src/config/runtime.js` tenga `FEEDBACK_ENDPOINT = ""`.

## Medios del proyecto anterior

Los 122 archivos multimedia y las dos notas heredadas se aíslan fuera de
`public/`, dentro de `legacy-media/`, para que no se copien a `dist/` y no entren
en Git. La aplicación nueva no importa ninguno de estos archivos.
