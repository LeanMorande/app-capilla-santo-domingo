# Ingesta de contenido real

Este flujo sirve para preparar los cinco módulos sin importar archivos desde
`legacy-media/` ni modificar el contenido de otros proyectos. Los únicos slugs
admitidos son `bautismo`, `presbiterio`, `rosario`, `viacrucis` y `triptico`.

## 1. Generar la plantilla

Desde la raíz del repositorio:

```bash
npm run content:scaffold -- bautismo
```

La primera ejecución crea:

```text
content/incoming/bautismo.json
```

La plantilla conserva los IDs, títulos y el orden definidos por el código actual.
Esos IDs no deben renombrarse ni reordenarse, porque también controlan la
navegación y la secuencia audiovisual. Para regenerar un borrador ya existente,
el reemplazo debe ser deliberado:

```bash
npm run content:scaffold -- bautismo --force
```

También se puede elegir otra ruta dentro del repositorio con
`--output content/incoming/bautismo-tio-gabi.json`.

## 2. Incorporar los medios

Guardar exclusivamente dentro de `public/`, con una URL raíz en el JSON:

```text
public/content/bautismo/images/bautisterio.webp
public/content/bautismo/audio/bautisterio.m4a
```

```json
{
  "imageUrl": "/content/bautismo/images/bautisterio.webp",
  "audioUrl": "/content/bautismo/audio/bautisterio.m4a",
  "durationSeconds": 24.5
}
```

No usar rutas `file:`, rutas relativas sin `/` inicial, barras invertidas,
consultas de URL ni enlaces simbólicos hacia material externo al repositorio.

### Objetivos móviles

| Recurso | Formato recomendado | Objetivo |
| --- | --- | --- |
| Escenas | WebP o AVIF, 16:9 o el encuadre final | 1200–1600 px en su lado largo; 60–250 KiB |
| Tríptico | WebP, resolución suficiente para zoom 1–6 | hasta 2400–3200 px; 0,5–1,5 MiB |
| Voz | M4A/AAC mono o MP3 mono | 48 kHz, 64–96 kb/s; sin silencios largos |
| Fallback | JPG/JPEG para compatibilidad si se requiere | comprimir antes de copiar |

Cada imagen debe tener un `imageAlt` breve, concreto y que no repita el título.
El campo `body` es el texto final que acompaña el audio. Los nombres de archivo
deben usar minúsculas, números y guiones.

## 3. Medir y declarar duraciones

- En guías, completar `durationSeconds` de cada escena con la duración real y
  positiva del audio correspondiente.
- En el tríptico, `durationSeconds` es la duración real del único audio completo.
- La primera zona del tríptico comienza en `0`; cada `startTime` debe coincidir
  con el `endTime` anterior y la última zona debe terminar exactamente en
  `durationSeconds`.
- Los valores `zoom`, `originX` y `originY` siguen limitados por
  `src/data/validation.js`.

## 4. Validar el lote

```bash
npm run content:validate -- bautismo
```

La validación es estricta: exige texto final, alt, archivos de audio/imagen
existentes bajo `public/`, duraciones positivas, extensiones admitidas, orden e
IDs coherentes con el módulo actual. Un borrador intermedio puede revisarse sin
bloquearlo todavía:

```bash
npm run content:validate -- bautismo --draft
```

Los avisos de peso no bloquean, pero deben resolverse antes del despliegue si el
archivo supera el objetivo móvil. Si la plantilla tiene otra ubicación, añadir
`--input content/incoming/archivo.json`.

## 5. Integrar sin cambiar el contrato

1. Copiar los valores finales al archivo correspondiente de `src/data/`.
2. Mantener exactamente los IDs y la cantidad de escenas.
3. Confirmar únicamente ese módulo con:

   ```bash
   npm run check:data -- --module bautismo --strict-media
   ```

4. Ejecutar todas las pruebas:

   ```bash
   npm test
   npm run build
   ```

## 6. Previsualizar y publicar

`PREVIEW_ACTIVE_MODULES` es únicamente un interruptor local y temporal. Para
probar:

1. Añadir el slug a `src/data/modules.js`.
2. Ejecutar `npm run dev`.
3. Revisar la ruta directa, audio, imágenes, navegación, teclado, alto contraste
   y anchos de 360 px y 430 px.
4. Volver a dejar `PREVIEW_ACTIVE_MODULES = []` antes de cualquier test, build
   o commit. `npm run check:data` y `npm test` fallan si quedó encendido por
   error.

Para la publicación definitiva, mantener `PREVIEW_ACTIVE_MODULES` vacío y
sustituir el `status` del módulo editado por `"active"`:

```js
status: "active",
```

No mover a `active` un módulo con rutas ausentes, duración desconocida o contenido
copiado fuera del repositorio. Después de publicar, repetir la validación del
módulo, el test completo, el build y el checklist de humo posterior al despliegue.
