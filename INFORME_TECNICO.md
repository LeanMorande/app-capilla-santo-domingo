# Informe técnico de hardening

Fecha del snapshot: 2026-12-31

Aplicación: `app-capilla-santo-domingo`

## Snapshot funcional

| Ruta | Estado | Contenido |
| --- | --- | ---: |
| `/` | Activa | Hub con 5 módulos visibles |
| `/modulo/bautismo` | `coming_soon` | 16 escenas |
| `/modulo/presbiterio` | `coming_soon` | 7 escenas |
| `/modulo/rosario` | `coming_soon` | 4 conjuntos, 20 escenas |
| `/modulo/viacrucis` | `coming_soon` | 14 estaciones |
| `/triptico` | `coming_soon` | 4 zonas entre 0 s y 80 s |
| `/cierre` | Activa | Despedida y valoración |

El registro `PREVIEW_ACTIVE_MODULES` está vacío. El total publicado en
`coming_soon` es de 5 módulos; la pantalla de cierre es accesible desde el Hub.

## Estado de datos y endpoints

- El validador reconoce 57 escenas de guía, 14 estaciones del Vía Crucis y
  4 zonas del tríptico.
- Hay 115 avisos de medios pendientes esperados: imagen y audio por escena de
  las guías, más el audio final del tríptico. No son errores estructurales.
- La imagen de prueba del tríptico es
  `public/triptico-preview.svg`.
- `FEEDBACK_ENDPOINT` permanece vacío por diseño; no se envían opiniones ni
  datos personales mientras no exista un servicio y una política aprobados.
- El Worker dispone de la vinculación de assets `ASSETS` y reescribe únicamente
  la navegación HTML de la SPA a `/index.html`; los archivos bajo `/assets/`
  conservan su ruta.

## Hardening aplicado

### SPA y Cloudflare

- Fallback explícito para `/`, `/modulo/:slug`, `/triptico` y `/cierre`.
- Fallback de navegación adicional para rutas HTML sin extensión.
- Los assets con extensión no se convierten en documentos SPA.
- `run_worker_first = true` y `binding = "ASSETS"` hacen determinista la ruta
  entre Worker y assets.
- Error del binding o del runtime respondido como 503, sin convertirlo en un
  falso 404.

### Recuperación de React

- `GlobalErrorBoundary` cubre el árbol completo de la aplicación.
- La pantalla de recuperación no depende de la hoja de estilos principal.
- El botón `Volver al inicio` tiene 56 px de alto, contraste dorado/carbón y
  recarga la raíz de forma completa.

### Audio

- Los recursos se convierten a Blob completos para conservar `seek` en hosts
  que no implementan HTTP Range/206.
- La caché de objetos Blob está limitada a 4 audios.
- Cada cambio de escena aborta la carga en curso y libera el elemento de audio.
- Las promesas de reproducción obsoletas no pueden actualizar una escena nueva.
- El navegador espera un audio preparado antes de pedir reproducción al gesto
  táctil, evitando el principal bloqueo de autoplay en iOS/Android.
- Los fallos de autoplay, red o formato muestran un botón visible de
  `Reintentar audio`.
- El desplazamiento se limita a la duración real conocida.

### Tríptico

- `zoom` se limita a `[1, 6]`; `originX` y `originY` a `[0, 1]`.
- El inicio de cada salto se recorta contra la duración real del audio.
- Una duración configurada mayor que el archivo genera un aviso de desarrollo.
- La cámara dispone de un botón de reset de al menos 48 px.
- Una imagen ausente o fallida usa un placeholder, no deja el visor en blanco.

### Esquemas de contenido

- `src/data/validation.js` ofrece validación con JSDoc para catálogo, guías y
  tríptico.
- Detecta IDs repetidos, rutas inconsistentes, escenas/zonas vacías, medios
  pendientes, tiempos negativos o invertidos, rangos no contiguos y cámara
  fuera de intervalo.
- `npm run check:data` es parte del build. `--strict-media` convierte los
  materiales pendientes en errores cuando se desea certificar una publicación.

## Accesibilidad móvil verificada

- Prueba en viewport 390 × 844 px.
- Recargas directas de `/`, `/modulo/bautismo`, `/triptico` y `/cierre`: HTTP 200.
- Sin overflow horizontal ni errores de consola durante la navegación.
- Contenedor final centrado.
- Cruz final con `rgba(0, 0, 0, 0.4)` y
  `drop-shadow(0px 3px 6px rgba(0, 0, 0, 0.85))`.
- `text-shadow` compuesto preservado.
- `@keyframes starPulse` activo en estrellas sin valoración.
- Áreas táctiles de estrellas: 48 × 48 px.
- Jerarquía de envío: fondo `#D4AF37` y texto `#1A1A1A`.

## Aislamiento Git y secretos

- `legacy-media/`, `.env*`, `dist/`, `.vite/`, cobertura y temporales están
  ignorados.
- El respaldo local contiene 122 medios (122,27 MiB), más 2 notas; sigue
  intacto y fuera de `dist/` y de Git.
- No hay cadenas `cementerio` ni nombres heredados del proyecto anterior en el
  build de producción.
- No se hallaron valores secretos en `src/`, `public/` o workflows. El workflow
  solo referencia secretos administrados por GitHub.

## Build y artefactos

- No existen scripts de lint ni typecheck en `package.json`.
- `npm run build`: correcto.
- Vite 6.4.6 transformó 46 módulos.
- `npm audit`: 0 vulnerabilidades después de elevar Vite, `semver` y
  `source-map-js` a versiones corregidas.
- `dist/`: 5 archivos, 259 973 bytes (aproximadamente 253,9 KiB).
- JS principal: 252 492 bytes, 76,76 KiB gzip.

## Checklist posterior al despliegue

1. Abrir `/modulo/bautismo`, `/triptico` y `/cierre` por URL directa y recargar.
2. Confirmar que `/assets/...`, manifest e iconos responden sin 404.
3. Probar reproducción, seek, cambio de escena y retorno con bloqueo de red
   temporal.
4. Verificar el reset del tríptico y que el último tramo no exceda el audio real.
5. Probar cierre, estrellas, envío deshabilitado, teclado y textos en pantallas
   pequeñas o con modo de bajo movimiento.
