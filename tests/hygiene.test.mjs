import assert from "node:assert/strict";
import test from "node:test";
import {
  inspectText,
  isSensitiveFilename,
  runHygieneCheck,
} from "../scripts/check-hygiene.mjs";

test("higiene detecta referencias y secretos heredados", () => {
  const legacyName = ["cemen", "terio"].join("");
  const legacyEndpoint = ["ccc.", "campo", "santo.workers.dev"].join("");
  const legacyNameCode = [
    "legacy-cemen",
    "terio-reference",
  ].join("");
  const token = [
    "CLOUDFLARE_API_TOKEN=",
    "a".repeat(40),
  ].join("");

  const legacyIssues = inspectText(
    "src/probe.js",
    `${legacyName}\n${legacyEndpoint}`
  );
  const secretIssues = inspectText("config/local.txt", token);

  assert.ok(
    legacyIssues.some(
      (issue) => issue.code === legacyNameCode
    )
  );
  assert.ok(
    legacyIssues.some(
      (issue) => issue.code === "legacy-worker-endpoint"
    )
  );
  assert.ok(
    secretIssues.some(
      (issue) => issue.code === "cloudflare-api-token"
    )
  );
});

test("higiene bloquea archivos sensibles sin rechazar plantillas", () => {
  assert.equal(isSensitiveFilename(".env.production"), true);
  assert.equal(isSensitiveFilename(".dev.vars"), true);
  assert.equal(isSensitiveFilename("config/private.pem"), true);
  assert.equal(isSensitiveFilename("config/cloudflare-token.txt"), true);
  assert.equal(isSensitiveFilename(".env.example"), false);
});

test("la preview solo se permite con una excepción explícita", () => {
  const blocked = runHygieneCheck({
    previewActiveModules: ["bautismo"],
  });
  const explicitlyAllowed = runHygieneCheck({
    allowPreview: true,
    previewActiveModules: ["bautismo"],
  });

  assert.ok(
    blocked.issues.some(
      (issue) => issue.code === "preview-left-enabled"
    )
  );
  assert.equal(
    explicitlyAllowed.issues.some(
      (issue) => issue.code === "preview-left-enabled"
    ),
    false
  );
});
