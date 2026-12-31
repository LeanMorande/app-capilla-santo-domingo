# Runbook operativo

## Primer despliegue en Cloudflare

1. En Cloudflare, crear un token con permisos para editar el Worker en la cuenta
   de destino. Generar un token nuevo, no recuperar uno usado por otra app.
2. En GitHub, abrir **Settings → Secrets and variables → Actions → New
   repository secret** y cargar:
   - `CLOUDFLARE_API_TOKEN`: el token recién creado.
   - `CLOUDFLARE_ACCOUNT_ID`: el identificador de la cuenta de Cloudflare.
3. No guardar ninguno de los valores en archivos `.env`, `wrangler.toml`, código
   o capturas. Si se exponen, revocar y reemplazar el token.
4. En **Actions**, ejecutar manualmente **Deploy Capilla de Santo Domingo
   (Cloudflare)** sobre `main`. El job debe pasar higiene, pruebas, build y
   deploy sin errores.
5. Tomar la URL pública del resumen de `npx wrangler deploy` y verificar:
   - HTTP 200 en `/`, `/modulo/bautismo`, `/modulo/presbiterio`,
     `/modulo/rosario`, `/modulo/viacrucis`, `/triptico` y `/cierre`.
   - `/index.html` y las siete rutas usan `Cache-Control: no-store`.
   - `/manifest.webmanifest` se revalida.
   - Un archivo `/assets/<hash>.js` usa `public, max-age=31536000, immutable`.
   - Manifest, icono y recursos de una ruta visible cargan sin 404.

## Rollback limpio

Si el cambio aún no se subió, descartar únicamente los archivos rotos que no se
deben conservar. Elegir solo la línea que corresponda:

```bash
git restore --source=origin/main -- src/data/modules.js
# O:
git restore --source=origin/main -- worker.js
# O:
git restore --source=origin/main -- src/services/feedbackClient.js
# O:
git restore --source=origin/main -- src/config/runtime.js
```

Si el cambio ya está publicado, no reescribir `main` ni usar `push --force`.
Revertir el commit culpable sobre `main`:

```bash
git switch main
git pull --ff-only origin main
git revert <SHA_DEL_COMMIT_ROTO>
npm run check:hygiene
npm run check:data
npm test
npm run build
git push origin main
```

Si un commit mezcló cambios buenos y malos, restaurar desde el último commit
verde únicamente `modules.js`, `worker.js` o `feedbackClient.js`, revisar el
diff y crear un commit nuevo. Después del rollback, confirmar que el deploy de
GitHub Actions terminó en verde y repetir las siete rutas y las cabeceras.

## Reglas de oro para futuras sesiones de IA

- Trabajar solo dentro de este repositorio. No tocar ni recorrer `legacy-media/`.
- No reabrir `FEEDBACK_ENDPOINT` sin responsable, alojamiento, política de
  privacidad, revisión del cliente y pruebas aprobadas.
- Mantener `PREVIEW_ACTIVE_MODULES = []` en `main`; usar
  `npm run check:hygiene -- --allow-preview` solo durante una prueba local
  explícita.
- No añadir secretos, datos personales, backups ni medios pesados fuera de
  `public/content/`.
- Antes de commit o despliegue ejecutar siempre:
  `npm run check:data`, `npm run check:hygiene`, `npm test` y `npm run build`.
- Al cambiar `worker.js`, conservar el fallback SPA y actualizar las pruebas que
  cubren las siete rutas, el manifiesto y las políticas de caché.
