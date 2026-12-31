import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FEEDBACK_ENDPOINT } from "../src/config/runtime.js";
import { PREVIEW_ACTIVE_MODULES } from "../src/data/modules.js";

const PROJECT_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const SCRIPT_PATH = fileURLToPath(import.meta.url);
const MAX_MISPLACED_FILE_BYTES = 5 * 1024 * 1024;
const EXCLUDED_DIRECTORIES = new Set([
  ".continue",
  ".git",
  ".vite",
  ".wrangler",
  "coverage",
  "dist",
  "legacy-media",
  "node_modules",
]);
const TEXT_EXTENSIONS = new Set([
  ".cjs",
  ".conf",
  ".css",
  ".env",
  ".html",
  ".ini",
  ".js",
  ".json",
  ".jsx",
  ".md",
  ".mjs",
  ".sh",
  ".svg",
  ".toml",
  ".ts",
  ".tsx",
  ".txt",
  ".webmanifest",
  ".xml",
  ".yaml",
  ".yml",
]);
const LEGACY_REFERENCE_PATTERNS = [
  {
    code: "legacy-cementerio-reference",
    pattern: /cementerio/giu,
    message: "Referencia heredada al proyecto anterior.",
  },
  {
    code: "legacy-colonia-reference",
    pattern: /colonia\s+crespo/giu,
    message: "Nombre heredado de Colonia Crespo.",
  },
  {
    code: "legacy-camposanto-reference",
    pattern: /camposanto/giu,
    message: "Referencia heredada a camposanto.",
  },
  {
    code: "legacy-worker-endpoint",
    pattern: /ccc\.camposanto\.workers\.dev/giu,
    message: "Endpoint heredado del Worker anterior.",
  },
  {
    code: "legacy-feedback-endpoint",
    pattern: /\/api\/feedback\b/giu,
    message: "Ruta heredada de feedback.",
  },
  {
    code: "legacy-telegram-endpoint",
    pattern: /api\.telegram\.org\/bot/giu,
    message: "Endpoint heredado de Telegram.",
  },
  {
    code: "legacy-cdn-endpoint",
    pattern: /cdn\.jsdelivr\.net/giu,
    message: "CDN heredado por el proyecto anterior.",
  },
];
const SECRET_CONTENT_PATTERNS = [
  {
    code: "private-key-material",
    pattern: /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/giu,
    message: "Material de clave privada dentro del repositorio.",
  },
  {
    code: "github-token",
    pattern:
      /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/gu,
    message: "Posible token de GitHub incrustado.",
  },
  {
    code: "npm-token",
    pattern: /\bnpm_[A-Za-z0-9]{30,}\b/gu,
    message: "Posible token de npm incrustado.",
  },
  {
    code: "aws-access-key",
    pattern: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/gu,
    message: "Posible clave de acceso de AWS incrustada.",
  },
  {
    code: "cloudflare-api-token",
    pattern:
      /\bCLOUDFLARE_API_TOKEN["']?\s*[:=]\s*["']?[A-Za-z0-9_-]{20,}\b/giu,
    message: "Valor de CLOUDFLARE_API_TOKEN incrustado.",
  },
  {
    code: "cloudflare-account-id",
    pattern:
      /\bCLOUDFLARE_ACCOUNT_ID["']?\s*[:=]\s*["']?[0-9a-f]{32}\b/giu,
    message: "Valor de CLOUDFLARE_ACCOUNT_ID incrustado.",
  },
];

function toPosixPath(relativePath) {
  return relativePath.split(path.sep).join("/");
}

function lineAt(text, index) {
  return text.slice(0, index).split("\n").length;
}

function collectFiles(directory, relativeDirectory = "") {
  const files = [];
  const entries = fs.readdirSync(directory, { withFileTypes: true });

  for (const entry of entries) {
    const relativePath = path.join(relativeDirectory, entry.name);
    const absolutePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      if (EXCLUDED_DIRECTORIES.has(entry.name.toLowerCase())) continue;
      files.push(...collectFiles(absolutePath, relativePath));
    } else if (entry.isFile()) {
      files.push({
        absolutePath,
        isSymlink: false,
        relativePath: toPosixPath(relativePath),
      });
    } else if (entry.isSymbolicLink()) {
      files.push({
        absolutePath,
        isSymlink: true,
        relativePath: toPosixPath(relativePath),
      });
    }
  }

  return files;
}

function isTextFile(file) {
  const basename = path.posix.basename(file.relativePath).toLowerCase();
  const extension = path.posix.extname(basename);
  return (
    TEXT_EXTENSIONS.has(extension) ||
    basename === ".gitignore" ||
    basename.startsWith(".env") ||
    basename.startsWith(".dev.vars")
  );
}

function isActiveReferenceFile(relativePath) {
  const normalized = relativePath.toLowerCase();
  if (normalized === "package-lock.json") return false;
  if (normalized === "scripts/check-hygiene.mjs") return false;
  return !normalized.endsWith(".md");
}

export function isSensitiveFilename(relativePath) {
  const basename = path.posix.basename(relativePath).toLowerCase();
  const isEnvironmentTemplate =
    /^\.(?:env|dev\.vars)\.(?:example|sample|template)$/u.test(basename);

  if (
    (basename.startsWith(".env") || basename.startsWith(".dev.vars")) &&
    !isEnvironmentTemplate
  ) {
    return true;
  }

  return (
    basename === "credentials.json" ||
    basename === "id_ecdsa" ||
    basename === "id_ed25519" ||
    basename === "id_rsa" ||
    /(?:^|[._-])(?:credential|credentials|secret|secrets|token|tokens)(?:[._-]|$)/u.test(
      basename
    ) ||
    /\.(?:jks|key|p12|pem|pfx)$/u.test(basename)
  );
}

function addPatternIssues(issues, file, text, definitions) {
  for (const definition of definitions) {
    definition.pattern.lastIndex = 0;
    for (const match of text.matchAll(definition.pattern)) {
      issues.push({
        code: definition.code,
        path: file.relativePath,
        line: lineAt(text, match.index),
        message: definition.message,
      });
    }
  }
}

export function inspectText(relativePath, text) {
  const file = { relativePath };
  const issues = [];

  if (isActiveReferenceFile(relativePath)) {
    addPatternIssues(issues, file, text, LEGACY_REFERENCE_PATTERNS);
  }
  addPatternIssues(issues, file, text, SECRET_CONTENT_PATTERNS);
  return issues;
}

export function runHygieneCheck({
  allowPreview = false,
  feedbackEndpoint = FEEDBACK_ENDPOINT,
  previewActiveModules = PREVIEW_ACTIVE_MODULES,
} = {}) {
  const issues = [];
  const files = collectFiles(PROJECT_ROOT);

  if (!Array.isArray(previewActiveModules)) {
    issues.push({
      code: "invalid-preview-configuration",
      path: "src/data/modules.js",
      message: "PREVIEW_ACTIVE_MODULES debe ser un array.",
    });
  } else if (!allowPreview && previewActiveModules.length > 0) {
    issues.push({
      code: "preview-left-enabled",
      path: "src/data/modules.js",
      message: `PREVIEW_ACTIVE_MODULES debe quedar vacío: ${previewActiveModules.join(
        ", "
      )}.`,
    });
  }

  if (
    typeof feedbackEndpoint !== "string" ||
    feedbackEndpoint.trim().length > 0
  ) {
    issues.push({
      code: "feedback-endpoint-enabled",
      path: "src/config/runtime.js",
      message:
        "FEEDBACK_ENDPOINT debe permanecer vacío hasta una revisión explícita.",
    });
  }

  for (const file of files) {
    if (file.isSymlink) {
      issues.push({
        code: "symbolic-link",
        path: file.relativePath,
        message:
          "Los enlaces simbólicos pueden salir del repositorio; usar archivos regulares.",
      });
      continue;
    }

    if (isSensitiveFilename(file.relativePath)) {
      issues.push({
        code: "sensitive-file",
        path: file.relativePath,
        message:
          "Archivo potencialmente sensible; moverlo fuera del repositorio.",
      });
    }

    const stats = fs.statSync(file.absolutePath);
    if (
      stats.size > MAX_MISPLACED_FILE_BYTES &&
      !file.relativePath.startsWith("public/content/")
    ) {
      issues.push({
        code: "oversized-file",
        path: file.relativePath,
        message: `El archivo pesa ${(stats.size / 1024 / 1024).toFixed(
          1
        )} MiB; los archivos pesados deben ir en public/content/.`,
      });
    }

    if (!isTextFile(file)) continue;
    const text = fs.readFileSync(file.absolutePath, "utf8");
    issues.push(...inspectText(file.relativePath, text));
  }

  return { issues, scannedFiles: files.length };
}

function printHelp() {
  console.log(`Uso: npm run check:hygiene -- [--allow-preview]

--allow-preview  Permite PREVIEW_ACTIVE_MODULES no vacío solo para una prueba local.
`);
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    return;
  }

  const unknownArgs = args.filter((argument) => argument !== "--allow-preview");
  if (unknownArgs.length > 0) {
    throw new Error(`Opciones desconocidas: ${unknownArgs.join(", ")}.`);
  }

  const allowPreview = args.includes("--allow-preview");
  const result = runHygieneCheck({ allowPreview });

  for (const issue of result.issues) {
    const location = issue.line
      ? `${issue.path}:${issue.line}`
      : issue.path;
    console.error(`[hygiene:${issue.code}] ${location}: ${issue.message}`);
  }

  if (result.issues.length > 0) {
    console.error(
      `[hygiene] Falló con ${result.issues.length} incidencia(s).`
    );
    process.exitCode = 1;
    return;
  }

  const previewNote = allowPreview
    ? " Preview no vacío permitido explícitamente."
    : "";
  console.log(
    `[hygiene] ${result.scannedFiles} archivos revisados; sin incidencias.${previewNote}`
  );
}

const entryFile = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (entryFile === path.resolve(SCRIPT_PATH)) {
  try {
    main();
  } catch (error) {
    console.error(`[hygiene] ${error.message}`);
    process.exitCode = 1;
  }
}
