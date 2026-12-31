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
import { validateIngestDocument } from "./prepare-module.mjs";

const args = process.argv.slice(2);
const strictMedia = args.includes("--strict-media");
const allowPreview = args.includes("--allow-preview");
const moduleFlagIndex = args.indexOf("--module");
const selectedModule =
  moduleFlagIndex >= 0 ? String(args[moduleFlagIndex + 1] || "").trim() : "";
const guides = new Map([
  ["bautismo", ["Bautismo", bautismo]],
  ["presbiterio", ["Presbiterio", presbiterio]],
  ["rosario", ["Rosario", rosario]],
  ["viacrucis", ["Vía Crucis", viacrucis]],
]);
const knownModules = new Set([...guides.keys(), "triptico"]);

if (moduleFlagIndex >= 0 && !selectedModule) {
  console.error("[data] Falta el slug después de --module.");
  process.exit(1);
}
if (selectedModule && !knownModules.has(selectedModule)) {
  console.error(
    `[data] Módulo desconocido "${selectedModule}". Opciones: ${[
      ...knownModules,
    ].join(", ")}.`
  );
  process.exit(1);
}

const selectedGuideEntries = [...guides.entries()].filter(
  ([slug]) => !selectedModule || slug === selectedModule
);
const selectedGuides = selectedGuideEntries.map(([slug, [label, data]]) =>
  strictMedia
    ? validateIngestDocument(slug, data, { strict: true })
    : validateAudioGuide(data, { label })
);
const tripticoResult =
  !selectedModule || selectedModule === "triptico"
    ? strictMedia
    ? validateIngestDocument("triptico", triptico, { strict: true })
    : validateTripticoData(triptico, { label: "Tríptico" })
    : null;

const results = [
  validateModuleCatalog(modules),
  ...selectedGuides,
  ...(tripticoResult ? [tripticoResult] : []),
];

if (!allowPreview && PREVIEW_ACTIVE_MODULES.length > 0) {
  results.push({
    label: "Vista previa",
    valid: false,
    issues: [
      {
        severity: "error",
        code: "preview-left-enabled",
        path: "PREVIEW_ACTIVE_MODULES",
        message: `Debe quedar vacío antes de testear o construir: ${PREVIEW_ACTIVE_MODULES.join(
          ", "
        )}.`,
      },
    ],
    errors: [
      {
        severity: "error",
        code: "preview-left-enabled",
        path: "PREVIEW_ACTIVE_MODULES",
        message: `Debe quedar vacío antes de testear o construir: ${PREVIEW_ACTIVE_MODULES.join(
          ", "
        )}.`,
      },
    ],
    warnings: [],
  });
}

const errors = results.flatMap((result) =>
  result.errors.map((entry) => ({ label: result.label, ...entry }))
);
const warnings = results.flatMap((result) =>
  result.warnings.map((entry) => ({ label: result.label, ...entry }))
);

for (const entry of errors) {
  console.error(
    `[data] ${entry.label} · ${entry.path}: ${entry.message} (${entry.code})`
  );
}

if (errors.length > 0) {
  process.exitCode = 1;
} else {
  const placeholderSummary =
    warnings.length > 0
      ? `; ${warnings.length} avisos de material pendiente`
      : "";
  const selectedSummary = selectedModule
    ? ` del módulo ${selectedModule}`
    : `: ${modules.length} módulos, ${selectedGuides.length} guías y 1 tríptico`;
  console.log(
    `[data] Esquemas válidos${selectedSummary}${placeholderSummary}.`
  );
}
