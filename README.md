# Capilla de Santo Domingo

Aplicación web React/Vite, pensada para acceso por QR, con una interfaz oscura,
alto contraste, tipografía grande y controles táctiles aptos para adultos
mayores.

## Desarrollo local

```bash
npm install
npm run dev
```

La dirección local predeterminada es `http://localhost:5173`.

## Rutas

- `/` — Hub con los cinco módulos.
- `/modulo/bautismo` — guía de escenas del Bautismo.
- `/modulo/presbiterio` — guía de escenas del Presbiterio.
- `/modulo/rosario` — guía por misterios.
- `/modulo/viacrucis` — guía de las catorce estaciones.
- `/triptico` — visor de paneo/zoom sincronizado con audio.
- `/cierre` — despedida y calificación.

Los módulos se publican de forma incremental desde
`src/data/modules.js`. Por defecto están en `coming_soon`. Para probarlos se
pueden añadir sus slugs a `PREVIEW_ACTIVE_MODULES`; por ejemplo:

```js
export const PREVIEW_ACTIVE_MODULES = ["bautismo", "triptico"];
```

Los contenidos editables están en `src/data/bautismo.js`,
`presbiterio.js`, `rosario.js`, `viacrucis.js` y `triptico.js`.
Sus IDs, medios obligatorios, valores de cámara y rangos de tiempo se validan
con `src/data/validation.js`.

## Opiniones y privacidad

El envío está desactivado a propósito. `src/config/runtime.js` contiene la
constante `FEEDBACK_ENDPOINT` vacía y un TODO. No se publica, envía ni registra
información hasta definir un endpoint propio y su política de tratamiento.

## Build

```bash
npm run check:data
npm run build
npm run preview
```

El build ejecuta la validación estructural. Para exigir también todos los
medios antes de publicar un módulo se puede usar
`npm run check:data -- --strict-media`.

`wrangler.toml` publica `dist/` con el nombre
`app-capilla-santo-domingo`, con fallback SPA explícito para recargas directas.
El Worker sirve primero el documento HTML de la aplicación sin reescribir los
assets estáticos.

Los archivos multimedia del proyecto de origen no participan en el build y se
conservan aislados en `legacy-media/`.
