import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bautismo from "../src/data/bautismo.js";
import presbiterio from "../src/data/presbiterio.js";
import rosario from "../src/data/rosario.js";
import triptico from "../src/data/triptico.js";
import viacrucis from "../src/data/viacrucis.js";
import {
  validateAudioGuide,
  validateTripticoData,
} from "../src/data/validation.js";

const PROJECT_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const PUBLIC_ROOT = path.join(PROJECT_ROOT, "public");
const CONTENT_ROOT = path.join(PROJECT_ROOT, "content");
const FORBIDDEN_ROOTS = new Set([
  ".git",
  "dist",
  "legacy-media",
  "node_modules",
]);
const IMAGE_BYTES_BY_MODULE = {
  default: 250 * 1024,
  triptico: 1500 * 1024,
};
const IMAGE_EXTENSIONS = new Set([
  ".avif",
  ".jpeg",
  ".jpg",
  ".png",
  ".svg",
  ".webp",
]);
const AUDIO_EXTENSIONS = new Set([
  ".aac",
  ".m4a",
  ".mp3",
  ".ogg",
  ".opus",
  ".wav",
]);

export const CONTENT_BY_SLUG = new Map([
  ["bautismo", bautismo],
  ["presbiterio", presbiterio],
  ["rosario", rosario],
  ["viacrucis", viacrucis],
  ["triptico", triptico],
]);

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function issue(severity, code, mediaPath, message) {
  return { severity, code, path: mediaPath, message };
}

function finishValidation(label, issues) {
  const errors = issues.filter((entry) => entry.severity === "error");
  const warnings = issues.filter((entry) => entry.severity === "warning");
  return {
    label,
    valid: errors.length === 0,
    issues,
    errors,
    warnings,
  };
}

function assertSafeProjectPath(value, description) {
  const resolved = path.resolve(PROJECT_ROOT, value);
  const relative = path.relative(PROJECT_ROOT, resolved);
  const parts = relative.split(path.sep).filter(Boolean);

  if (
    relative === "" ||
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    throw new Error(`${description} debe permanecer dentro del repositorio.`);
  }
  if (parts.length === 0 || FORBIDDEN_ROOTS.has(parts[0].toLowerCase())) {
    throw new Error(`${description} apunta a una carpeta protegida.`);
  }
  if (parts.some((part) => part.startsWith(".env"))) {
    throw new Error(`${description} no puede apuntar a archivos de entorno.`);
  }

  return resolved;
}

function assertKnownModule(slug) {
  if (!CONTENT_BY_SLUG.has(slug)) {
    throw new Error(
      `Módulo desconocido "${slug}". Opciones: ${[
        ...CONTENT_BY_SLUG.keys(),
      ].join(", ")}.`
    );
  }
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function buildScaffold(slug) {
  assertKnownModule(slug);
  const source = clone(CONTENT_BY_SLUG.get(slug));

  if (slug === "triptico") {
    const durationSeconds = source.scenes.reduce(
      (maximum, scene) =>
        Number.isFinite(scene?.endTime)
          ? Math.max(maximum, scene.endTime)
          : maximum,
      0
    );
    return {
      ...source,
      imageUrl: "/content/triptico/images/triptico.webp",
      imageAlt: "",
      audioUrl: "/content/triptico/audio/triptico.m4a",
      durationSeconds,
    };
  }

  return {
    ...source,
    scenes: source.scenes.map((scene) => ({
      ...scene,
      body: scene.body || "",
      imageUrl: `/content/${slug}/images/${scene.id}.webp`,
      imageAlt: scene.imageAlt || "",
      audioUrl: `/content/${slug}/audio/${scene.id}.m4a`,
      durationSeconds: null,
    })),
  };
}

function localMediaIssue(slug, value, mediaPath, kind, strict) {
  if (!hasText(value)) return null;

  if (!value.startsWith("/") || value.startsWith("//")) {
    return issue(
      "error",
      "non-local-media",
      mediaPath,
      "La ruta debe comenzar con / y apuntar a un archivo bajo public/."
    );
  }

  if (value.includes("\\") || value.includes("?") || value.includes("#")) {
    return issue(
      "error",
      "unsafe-media-path",
      mediaPath,
      "La ruta no puede contener barras invertidas, consultas ni fragmentos."
    );
  }

  let pathname;
  try {
    pathname = decodeURIComponent(value);
  } catch {
    return issue(
      "error",
      "invalid-media-encoding",
      mediaPath,
      "La ruta contiene un escape de URL no válido."
    );
  }

  const segments = pathname.slice(1).split("/");
  if (
    segments.some(
      (segment) => segment === "" || segment === "." || segment === ".."
    )
  ) {
    return issue(
      "error",
      "unsafe-media-path",
      mediaPath,
      "La ruta contiene segmentos vacíos o de navegación."
    );
  }

  const extension = path.extname(pathname).toLowerCase();
  const allowed =
    kind === "image" ? IMAGE_EXTENSIONS : AUDIO_EXTENSIONS;
  if (!allowed.has(extension)) {
    return issue(
      "error",
      "invalid-media-extension",
      mediaPath,
      `Extensión ${extension || "(vacía)"} no admitida para ${kind}.`
    );
  }

  const target = path.resolve(PUBLIC_ROOT, `.${pathname}`);
  const relativeTarget = path.relative(PUBLIC_ROOT, target);
  if (
    relativeTarget === "" ||
    relativeTarget === ".." ||
    relativeTarget.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativeTarget)
  ) {
    return issue(
      "error",
      "unsafe-media-path",
      mediaPath,
      "La ruta sale de public/."
    );
  }

  if (!fs.existsSync(target)) {
    return issue(
      strict ? "error" : "warning",
      "missing-media-file",
      mediaPath,
      `No existe public${pathname}.`
    );
  }

  const stats = fs.statSync(target);
  if (!stats.isFile() || stats.size === 0) {
    return issue(
      "error",
      "invalid-media-file",
      mediaPath,
      `El archivo public${pathname} está vacío o no es un archivo regular.`
    );
  }

  const realPublic = fs.realpathSync(PUBLIC_ROOT);
  const realTarget = fs.realpathSync(target);
  const realRelative = path.relative(realPublic, realTarget);
  if (
    realRelative === ".." ||
    realRelative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(realRelative)
  ) {
    return issue(
      "error",
      "unsafe-media-target",
      mediaPath,
      `El archivo public${pathname} apunta fuera de public/.`
    );
  }

  if (kind === "image") {
    const targetBytes =
      IMAGE_BYTES_BY_MODULE[slug] || IMAGE_BYTES_BY_MODULE.default;
    if (stats.size > targetBytes) {
      return issue(
        "warning",
        "large-media-file",
        mediaPath,
        `Pesa ${(stats.size / 1024).toFixed(0)} KiB; objetivo ≤ ${(
          targetBytes / 1024
        ).toFixed(0)} KiB.`
      );
    }
  }

  return null;
}

function collectMediaReferences(slug, document) {
  const references = [];
  if (slug === "triptico") {
    references.push(
      ["imageUrl", document?.imageUrl, "triptico.imageUrl", "image"],
      ["audioUrl", document?.audioUrl, "triptico.audioUrl", "audio"]
    );
    return references;
  }

  document?.scenes?.forEach((scene, index) => {
    const scenePath = `guide.scenes[${index}]`;
    references.push(
      [
        "imageUrl",
        scene?.imageUrl,
        `${scenePath}.imageUrl`,
        "image",
      ],
      ["audioUrl", scene?.audioUrl, `${scenePath}.audioUrl`, "audio"]
    );
  });
  return references;
}

export function validateMediaReferences(slug, document, options = {}) {
  assertKnownModule(slug);
  const strict = options.strict === true;
  const issues = [];

  for (const [, value, mediaPath, kind] of collectMediaReferences(
    slug,
    document
  )) {
    const entry = localMediaIssue(slug, value, mediaPath, kind, strict);
    if (entry) issues.push(entry);
  }

  return finishValidation(`Medios de ${slug}`, issues);
}

function validateCoherence(slug, document, strict) {
  const canonical = CONTENT_BY_SLUG.get(slug);
  const issues = [];
  const expectedScenes = canonical.scenes || [];
  const receivedScenes = Array.isArray(document?.scenes)
    ? document.scenes
    : [];

  if (document?.id !== canonical.id) {
    issues.push(
      issue(
        "error",
        "module-id-mismatch",
        "id",
        `El id esperado es "${canonical.id}".`
      )
    );
  }

  if (receivedScenes.length !== expectedScenes.length) {
    issues.push(
      issue(
        "error",
        "scene-count-mismatch",
        "scenes",
        `Se esperaban ${expectedScenes.length} escenas y llegaron ${receivedScenes.length}.`
      )
    );
  }

  expectedScenes.forEach((expected, index) => {
    const received = receivedScenes[index];
    if (received?.id !== expected.id) {
      issues.push(
        issue(
          "error",
          "scene-order-mismatch",
          `scenes[${index}].id`,
          `El id y el orden esperados son "${expected.id}".`
        )
      );
    }

    if (!strict || !received) return;
    if (
      slug === "triptico" &&
      index === 0 &&
      !hasText(document?.imageAlt)
    ) {
      issues.push(
        issue(
          "error",
          "missing-alt-copy",
          "imageAlt",
          "El texto alternativo final es obligatorio para publicar."
        )
      );
    }
    if (slug !== "triptico" && !hasText(received.body)) {
      issues.push(
        issue(
          "error",
          "missing-copy",
          `scenes[${index}].body`,
          "El texto final de la escena es obligatorio para publicar."
        )
      );
    }
    if (
      slug !== "triptico" &&
      hasText(received.imageUrl) &&
      !hasText(received.imageAlt)
    ) {
      issues.push(
        issue(
          "error",
          "missing-alt-copy",
          `scenes[${index}].imageAlt`,
          "El texto alternativo final es obligatorio para publicar."
        )
      );
    }
    if (slug === "triptico" && !hasText(received.caption)) {
      issues.push(
        issue(
          "error",
          "missing-caption",
          `scenes[${index}].caption`,
          "El texto final de la zona es obligatorio para publicar."
        )
      );
    }
  });

  return issues;
}

export function validateIngestDocument(slug, document, options = {}) {
  assertKnownModule(slug);
  const strict = options.strict !== false;
  const schemaResult =
    slug === "triptico"
      ? validateTripticoData(document, {
          label: "Tríptico",
          requireMedia: strict,
          requireDurations: strict,
        })
      : validateAudioGuide(document, {
          label: slug,
          requireMedia: strict,
          requireDurations: strict,
        });
  const routeResult = validateMediaReferences(slug, document, { strict });
  const issues = [
    ...schemaResult.issues,
    ...routeResult.issues,
    ...validateCoherence(slug, document, strict),
  ];
  return finishValidation(`Ingesta de ${slug}`, issues);
}

function writeScaffold(slug, output, force) {
  const defaultTarget = path.join(CONTENT_ROOT, "incoming", `${slug}.json`);
  const target = output
    ? assertSafeProjectPath(output, "La salida")
    : defaultTarget;
  const payload = `${JSON.stringify(buildScaffold(slug), null, 2)}\n`;

  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, payload, { flag: force ? "w" : "wx" });
  return target;
}

function readInput(slug, input) {
  const defaultInput = path.join(CONTENT_ROOT, "incoming", `${slug}.json`);
  const target = input
    ? assertSafeProjectPath(input, "La entrada")
    : defaultInput;
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    throw new Error(
      `No existe la plantilla: ${path.relative(PROJECT_ROOT, target)}.`
    );
  }

  try {
    return JSON.parse(fs.readFileSync(target, "utf8"));
  } catch (error) {
    throw new Error(
      `No se pudo leer JSON válido desde ${path.relative(
        PROJECT_ROOT,
        target
      )}: ${error.message}`
    );
  }
}

function parseCliArgs(argv) {
  const args = [...argv];
  const command = args.shift() || "";
  const options = {
    command,
    slug: "",
    input: "",
    output: "",
    force: false,
    draft: false,
    help: false,
  };

  while (args.length > 0) {
    const value = args.shift();
    if (value === "--help" || value === "-h") {
      options.help = true;
    } else if (value === "--force") {
      options.force = true;
    } else if (value === "--draft") {
      options.draft = true;
    } else if (value === "--module") {
      options.slug = String(args.shift() || "").trim();
    } else if (value === "--input") {
      options.input = String(args.shift() || "").trim();
    } else if (value === "--output") {
      options.output = String(args.shift() || "").trim();
    } else if (value.startsWith("-")) {
      throw new Error(`Opción desconocida: ${value}`);
    } else if (!options.slug) {
      options.slug = value;
    } else {
      throw new Error(`Argumento inesperado: ${value}`);
    }
  }
  return options;
}

function printHelp() {
  console.log(`Uso:
  npm run content:scaffold -- <módulo> [--output <ruta>] [--force]
  npm run content:validate -- <módulo> [--input <ruta>] [--draft]

Módulos: ${[...CONTENT_BY_SLUG.keys()].join(", ")}
`);
}

function printResult(result) {
  for (const entry of result.issues) {
    const log = entry.severity === "error" ? console.error : console.warn;
    log(
      `[content:${entry.severity}] ${result.label} · ${entry.path}: ${entry.message} (${entry.code})`
    );
  }
  if (result.valid) {
    console.log(
      `[content] ${result.label}: válida (${result.warnings.length} avisos).`
    );
  } else {
    console.error(
      `[content] ${result.label}: ${result.errors.length} errores deben corregirse.`
    );
  }
}

export async function runCli(argv = process.argv.slice(2)) {
  const options = parseCliArgs(argv);
  if (options.help) {
    printHelp();
    return;
  }
  if (!["scaffold", "validate"].includes(options.command)) {
    printHelp();
    throw new Error(
      'El primer argumento debe ser "scaffold" o "validate".'
    );
  }
  assertKnownModule(options.slug);

  if (options.command === "scaffold") {
    const target = writeScaffold(options.slug, options.output, options.force);
    console.log(
      `[content] Plantilla creada en ${path.relative(PROJECT_ROOT, target)}.`
    );
    return;
  }

  const document = readInput(options.slug, options.input);
  const result = validateIngestDocument(options.slug, document, {
    strict: !options.draft,
  });
  printResult(result);
  if (!result.valid) process.exitCode = 1;
}

const entryFile = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (entryFile === fileURLToPath(import.meta.url)) {
  try {
    await runCli();
  } catch (error) {
    console.error(`[content] ${error.message}`);
    process.exitCode = 1;
  }
}
