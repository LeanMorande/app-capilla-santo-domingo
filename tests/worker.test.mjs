import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { modules } from "../src/data/modules.js";
import worker, {
  CACHE_CONTROL,
  isSpaNavigationRequest,
  SPA_ROUTES,
} from "../worker.js";

const ORIGIN = "https://capilla-santo-domingo.test";
const MANIFEST_PATH = fileURLToPath(
  new URL("../public/manifest.webmanifest", import.meta.url)
);

function createAssetBinding() {
  const requestedPaths = [];

  return {
    requestedPaths,
    async fetch(request) {
      const pathname = new URL(request.url).pathname;
      requestedPaths.push(pathname);

      if (pathname === "/manifest.webmanifest") {
        return new Response(
          fs.readFileSync(MANIFEST_PATH, "utf8"),
          {
            headers: {
              "Content-Type": "application/manifest+json",
            },
          }
        );
      }
      if (pathname === "/capilla-icon.svg") {
        return new Response("<svg/>", {
          headers: { "Content-Type": "image/svg+xml" },
        });
      }
      if (pathname.startsWith("/assets/")) {
        const status = pathname.includes("missing") ? 404 : 200;
        return new Response(status === 200 ? "console.log('ok')" : null, {
          status,
          headers: { "Content-Type": "text/javascript" },
        });
      }

      return new Response("<!doctype html><title>App</title>", {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    },
  };
}

test("el manifiesto conserva identidad y alcance PWA válidos", () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));

  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.name);
  assert.ok(manifest.short_name);
  assert.ok(
    manifest.icons.some(
      (icon) =>
        icon.src === "/capilla-icon.svg" &&
        icon.sizes === "any" &&
        icon.purpose.includes("maskable")
    )
  );
});

test("las siete rutas públicas reescriben sus recargas a index.html", async () => {
  const expectedRoutes = ["/", ...modules.map((module) => module.route), "/cierre"];
  assert.equal(expectedRoutes.length, 7);
  assert.deepEqual(SPA_ROUTES, expectedRoutes);

  const assets = createAssetBinding();
  for (const pathname of expectedRoutes) {
    const request = new Request(`${ORIGIN}${pathname}`);
    assert.equal(isSpaNavigationRequest(request), true, pathname);

    const response = await worker.fetch(request, { ASSETS: assets });
    assert.equal(response.status, 200, pathname);
    assert.equal(
      response.headers.get("Cache-Control"),
      CACHE_CONTROL.document,
      pathname
    );
  }

  assert.deepEqual(
    assets.requestedPaths,
    expectedRoutes.map(() => "/index.html")
  );

  const futureRoute = new Request(`${ORIGIN}/ruta-futura`, {
    headers: { Accept: "text/html" },
  });
  await worker.fetch(futureRoute, { ASSETS: assets });
  assert.equal(assets.requestedPaths.at(-1), "/index.html");
});

test("el Worker separa caché de documento, manifiesto y assets", async () => {
  const assets = createAssetBinding();
  const cases = [
    ["/index.html", CACHE_CONTROL.document],
    ["/manifest.webmanifest", CACHE_CONTROL.revalidate],
    ["/capilla-icon.svg", CACHE_CONTROL.revalidate],
    ["/assets/app-a1b2c3.js", CACHE_CONTROL.immutableAsset],
  ];

  for (const [pathname, expectedCacheControl] of cases) {
    const response = await worker.fetch(new Request(`${ORIGIN}${pathname}`), {
      ASSETS: assets,
    });
    assert.equal(
      response.headers.get("Cache-Control"),
      expectedCacheControl,
      pathname
    );
  }

  const missingAsset = await worker.fetch(
    new Request(`${ORIGIN}/assets/missing-a1b2c3.js`),
    { ASSETS: assets }
  );
  assert.equal(missingAsset.status, 404);
  assert.equal(
    missingAsset.headers.get("Cache-Control"),
    CACHE_CONTROL.document
  );
});

test("el fallo del binding devuelve 503 sin caché", async () => {
  const response = await worker.fetch(new Request(`${ORIGIN}/`), {});

  assert.equal(response.status, 503);
  assert.equal(
    response.headers.get("Cache-Control"),
    CACHE_CONTROL.document
  );
});
