import assert from "node:assert/strict";
import test from "node:test";
import bautismo from "../src/data/bautismo.js";
import {
  modules,
  PREVIEW_ACTIVE_MODULES,
} from "../src/data/modules.js";
import presbiterio from "../src/data/presbiterio.js";
import rosario from "../src/data/rosario.js";
import triptico from "../src/data/triptico.js";
import viacrucis from "../src/data/viacrucis.js";
import {
  validateAudioGuide,
  validateModuleCatalog,
  validateTripticoData,
} from "../src/data/validation.js";
import {
  CONTENT_BY_SLUG,
  buildScaffold,
  validateIngestDocument,
  validateMediaReferences,
} from "../scripts/prepare-module.mjs";

const guides = [
  ["bautismo", bautismo],
  ["presbiterio", presbiterio],
  ["rosario", rosario],
  ["viacrucis", viacrucis],
];

function formatIssues(result) {
  return result.issues
    .map((entry) => `${entry.path}: ${entry.message} (${entry.code})`)
    .join("\n");
}

test("catálogo y rutas conservan sus invariantes", () => {
  const result = validateModuleCatalog(modules);
  assert.equal(result.valid, true, formatIssues(result));
  assert.equal(modules.length, 5);
  assert.deepEqual(
    modules.map((module) => module.route),
    [
      "/modulo/bautismo",
      "/modulo/presbiterio",
      "/modulo/rosario",
      "/modulo/viacrucis",
      "/triptico",
    ]
  );
});

test("los módulos contienen las 57 escenas y 4 zonas esperadas", () => {
  const guideResults = guides.map(([slug, guide]) =>
    validateAudioGuide(guide, { label: slug })
  );
  for (const result of guideResults) {
    assert.equal(result.valid, true, formatIssues(result));
  }

  const tripticoResult = validateTripticoData(triptico);
  assert.equal(tripticoResult.valid, true, formatIssues(tripticoResult));
  assert.equal(
    guides.reduce((total, [, guide]) => total + guide.scenes.length, 0),
    57
  );
  assert.equal(triptico.scenes.length, 4);
});

test("las referencias multimedia existentes apuntan a archivos publicados", () => {
  for (const [slug, document] of CONTENT_BY_SLUG) {
    const result = validateMediaReferences(slug, document, { strict: true });
    assert.equal(result.valid, true, formatIssues(result));
  }
});

test("las plantillas conservan IDs, orden y coherencia del módulo", () => {
  for (const slug of CONTENT_BY_SLUG.keys()) {
    const result = validateIngestDocument(slug, buildScaffold(slug), {
      strict: false,
    });
    assert.equal(result.valid, true, formatIssues(result));
  }
});

test("la validación estricta detecta duraciones pendientes", () => {
  const document = buildScaffold("bautismo");
  const result = validateIngestDocument("bautismo", document, { strict: true });
  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((entry) => entry.code === "missing-duration"),
    "debe rechazar una escena sin duración final"
  );
});

test("la vista previa local queda apagada en el repositorio", () => {
  assert.deepEqual(PREVIEW_ACTIVE_MODULES, []);
});
