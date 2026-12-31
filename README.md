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

La vista previa es temporal: el validador bloquea tests y builds si el array no
queda vacío. El procedimiento completo para ingestar textos, imágenes, audios,
duraciones y activar definitivamente un módulo está en
[`docs/INGESTA_CONTENIDO.md`](docs/INGESTA_CONTENIDO.md).

Los contenidos editables están en `src/data/bautismo.js`,
`presbiterio.js`, `rosario.js`, `viacrucis.js` y `triptico.js`.
Sus IDs, medios obligatorios, valores de cámara y rangos de tiempo se validan
con `src/data/validation.js`.

## Opiniones y privacidad

El envío está desactivado a propósito. `src/config/runtime.js` contiene la
constante `FEEDBACK_ENDPOINT` vacía y un TODO. No se publica, envía ni registra
información hasta definir un endpoint propio y su política de tratamiento.
El envío se realiza mediante `src/services/feedbackClient.js`, que expone el
estado `disabled` y aplica un timeout sin contactar ningún servicio.

## Validación y build

```bash
npm run check:hygiene
npm run check:data
npm test
npm run build
npm run preview
```

El build ejecuta la validación estructural. Para exigir también todos los
medios antes de publicar un módulo se puede usar
`npm run check:data -- --module bautismo --strict-media`. La misma validación
se puede aplicar al archivo de ingesta con
`npm run content:validate -- bautismo`.

`wrangler.toml` publica `dist/` con el nombre
`app-capilla-santo-domingo`, con fallback SPA explícito para recargas directas.
El Worker sirve primero el documento HTML de la aplicación sin reescribir los
assets estáticos.

Los archivos multimedia del proyecto de origen no participan en el build y se
conservan aislados en `legacy-media/`.

## CI/CD de Cloudflare

El workflow `.github/workflows/deploy.yml` despliega cada push a `main` y también
admite ejecución manual. En **Settings → Secrets and variables → Actions** deben
existir, como secrets cifrados del repositorio, estos valores de la cuenta propia
de Capilla de Santo Domingo:

- `CLOUDFLARE_API_TOKEN`: token de API con permisos mínimos para desplegar el
  Worker y sus assets.
- `CLOUDFLARE_ACCOUNT_ID`: identificador de la cuenta Cloudflare.

Nunca guardar estos valores en `.env`, en `wrangler.toml` ni en el código. El
workflow ejecuta `npm ci`, `npm run check:hygiene`, `npm test` y
`npm run build` antes de
`npx wrangler deploy`.

El procedimiento de alta de secrets, verificación posterior y rollback está en
[`docs/RUNBOOK_OPERATIVO.md`](docs/RUNBOOK_OPERATIVO.md).

### Humo posterior al despliegue

1. Abrir `/` y recargar directamente las cuatro rutas `/modulo/...`,
   `/triptico` y `/cierre`; las siete deben responder 200.
2. Confirmar que manifest, iconos, imágenes y `/assets/...` cargan sin 404.
3. Reproducir una escena activa, avanzar, volver y comprobar seek/reintento con
   red limitada temporalmente.
4. Probar el tríptico, su cámara, reset y límite final frente a la duración real.
5. Verificar el indicador online/offline, el feedback deshabilitado cuando no hay
   endpoint y la navegación por teclado.
6. Revisar `/` y los reproductores a 360 px y 430 px, además de
   `prefers-reduced-motion: reduce`.
