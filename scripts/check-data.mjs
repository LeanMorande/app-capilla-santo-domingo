import bautismo from "../src/data/bautismo.js";
import { modules } from "../src/data/modules.js";
import presbiterio from "../src/data/presbiterio.js";
import rosario from "../src/data/rosario.js";
import triptico from "../src/data/triptico.js";
import viacrucis from "../src/data/viacrucis.js";
import {
  validateAudioGuide,
  validateModuleCatalog,
  validateTripticoData,
} from "../src/data/validation.js";

const requireMedia = process.argv.includes("--strict-media");
const guideChecks = [
  ["Bautismo", bautismo],
  ["Presbiterio", presbiterio],
  ["Rosario", rosario],
  ["Vía Crucis", viacrucis],
].map(([label, data]) =>
  validateAudioGuide(data, { label, requireMedia })
);

const results = [
  validateModuleCatalog(modules),
  ...guideChecks,
  validateTripticoData(triptico, {
    label: "Tríptico",
    requireMedia,
  }),
];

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
  console.log(
    `[data] Esquemas válidos: ${modules.length} módulos, ${guideChecks.length} guías y 1 tríptico${placeholderSummary}.`
  );
}
