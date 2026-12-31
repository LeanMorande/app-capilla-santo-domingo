/**
 * @typedef {"error" | "warning"} ValidationSeverity
 *
 * @typedef {Object} ValidationIssue
 * @property {ValidationSeverity} severity
 * @property {string} code
 * @property {string} path
 * @property {string} message
 *
 * @typedef {Object} ValidationResult
 * @property {string} label
 * @property {boolean} valid
 * @property {ValidationIssue[]} issues
 * @property {ValidationIssue[]} errors
 * @property {ValidationIssue[]} warnings
 */

const MODULE_STATUSES = new Set(["active", "coming_soon", "hidden"]);

function issue(severity, code, path, message) {
  return { severity, code, path, message };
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

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function validateRequiredText(record, field, path, issues) {
  if (!hasText(record?.[field])) {
    issues.push(
      issue("error", "missing-text", `${path}.${field}`, `${field} es obligatorio.`)
    );
  }
}

function validateMediaUrl(record, field, path, issues, requireMedia) {
  if (!hasText(record?.[field])) {
    issues.push(
      issue(
        requireMedia ? "error" : "warning",
        "missing-media",
        `${path}.${field}`,
        `${field} todavía no está publicado.`
      )
    );
  }
}

function validateDuration(
  record,
  field,
  path,
  issues,
  requireDuration
) {
  const value = record?.[field];
  const missing = value === undefined || value === null || value === "";

  if (missing) {
    if (requireDuration) {
      issues.push(
        issue(
          "error",
          "missing-duration",
          `${path}.${field}`,
          `${field} es obligatorio para publicar.`
        )
      );
    }
    return;
  }

  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    issues.push(
      issue(
        "error",
        "invalid-duration",
        `${path}.${field}`,
        `${field} debe ser un número finito mayor que cero.`
      )
    );
  }
}

/** @returns {ValidationResult} */
export function validateModuleCatalog(catalog) {
  const issues = [];
  const ids = new Set();
  const slugs = new Set();
  const routes = new Set();

  if (!Array.isArray(catalog) || catalog.length === 0) {
    return finishValidation("Módulos", [
      issue("error", "empty-catalog", "modules", "No hay módulos publicados."),
    ]);
  }

  catalog.forEach((module, index) => {
    const path = `modules[${index}]`;
    if (!module || typeof module !== "object") {
      issues.push(issue("error", "invalid-module", path, "El módulo no es un objeto."));
      return;
    }

    ["id", "slug", "title", "subtitle", "route", "icon", "status"].forEach(
      (field) => validateRequiredText(module, field, path, issues)
    );

    if (ids.has(module.id)) {
      issues.push(issue("error", "duplicate-id", `${path}.id`, "El id está repetido."));
    }
    ids.add(module.id);

    if (slugs.has(module.slug)) {
      issues.push(
        issue("error", "duplicate-slug", `${path}.slug`, "El slug está repetido.")
      );
    }
    slugs.add(module.slug);

    if (routes.has(module.route)) {
      issues.push(
        issue("error", "duplicate-route", `${path}.route`, "La ruta está repetida.")
      );
    }
    routes.add(module.route);

    if (!MODULE_STATUSES.has(module.status)) {
      issues.push(
        issue(
          "error",
          "invalid-status",
          `${path}.status`,
          `Estado no admitido: ${String(module.status)}.`
        )
      );
    }

    if (hasText(module.route) && !module.route.startsWith("/")) {
      issues.push(
        issue("error", "invalid-route", `${path}.route`, "La ruta debe comenzar con /.")
      );
    }

    if (hasText(module.slug) && hasText(module.route)) {
      const expectedRoute =
        module.slug === "triptico"
          ? "/triptico"
          : `/modulo/${module.slug}`;
      if (module.route !== expectedRoute) {
        issues.push(
          issue(
            "error",
            "route-mismatch",
            `${path}.route`,
            `La ruta esperada para ${module.slug} es ${expectedRoute}.`
          )
        );
      }
    }
  });

  return finishValidation("Módulos", issues);
}

/**
 * @param {unknown} guide
 * @param {{ requireMedia?: boolean, requireDurations?: boolean, label?: string }} [options]
 * @returns {ValidationResult}
 */
export function validateAudioGuide(guide, options = {}) {
  const label = options.label || "Guía de audio";
  const requireMedia = options.requireMedia === true;
  const requireDurations = options.requireDurations === true;
  const issues = [];

  if (!guide || typeof guide !== "object") {
    return finishValidation(label, [
      issue("error", "invalid-guide", "guide", "La guía no es un objeto."),
    ]);
  }

  ["id", "title"].forEach((field) =>
    validateRequiredText(guide, field, "guide", issues)
  );

  if (!Array.isArray(guide.scenes) || guide.scenes.length === 0) {
    issues.push(
      issue("error", "missing-scenes", "guide.scenes", "La guía no tiene escenas.")
    );
    return finishValidation(label, issues);
  }

  const sceneIds = new Set();
  guide.scenes.forEach((scene, index) => {
    const path = `guide.scenes[${index}]`;
    if (!scene || typeof scene !== "object") {
      issues.push(issue("error", "invalid-scene", path, "La escena no es un objeto."));
      return;
    }

    ["id", "title"].forEach((field) =>
      validateRequiredText(scene, field, path, issues)
    );
    if (sceneIds.has(scene.id)) {
      issues.push(
        issue("error", "duplicate-id", `${path}.id`, "El id de escena está repetido.")
      );
    }
    sceneIds.add(scene.id);

    validateMediaUrl(scene, "imageUrl", path, issues, requireMedia);
    validateMediaUrl(scene, "audioUrl", path, issues, requireMedia);
    validateDuration(
      scene,
      "durationSeconds",
      path,
      issues,
      requireDurations
    );

    if (hasText(scene.imageUrl) && !hasText(scene.imageAlt)) {
      issues.push(
        issue(
          "warning",
          "missing-alt",
          `${path}.imageAlt`,
          "La imagen necesita un texto alternativo."
        )
      );
    }
  });

  return finishValidation(label, issues);
}

/**
 * @param {unknown} triptych
 * @param {{ requireMedia?: boolean, requireDurations?: boolean, label?: string }} [options]
 * @returns {ValidationResult}
 */
export function validateTripticoData(triptych, options = {}) {
  const label = options.label || "Tríptico";
  const requireMedia = options.requireMedia === true;
  const requireDurations = options.requireDurations === true;
  const issues = [];

  if (!triptych || typeof triptych !== "object") {
    return finishValidation(label, [
      issue("error", "invalid-triptych", "triptico", "El tríptico no es un objeto."),
    ]);
  }

  ["id", "title"].forEach((field) =>
    validateRequiredText(triptych, field, "triptico", issues)
  );
  validateMediaUrl(triptych, "imageUrl", "triptico", issues, requireMedia);
  validateMediaUrl(triptych, "audioUrl", "triptico", issues, requireMedia);
  validateDuration(
    triptych,
    "durationSeconds",
    "triptico",
    issues,
    requireDurations
  );

  if (!Array.isArray(triptych.scenes) || triptych.scenes.length === 0) {
    issues.push(
      issue(
        "error",
        "missing-zones",
        "triptico.scenes",
        "El tríptico no tiene zonas."
      )
    );
    return finishValidation(label, issues);
  }

  const zoneIds = new Set();
  triptych.scenes.forEach((zone, index) => {
    const path = `triptico.scenes[${index}]`;
    if (!zone || typeof zone !== "object") {
      issues.push(issue("error", "invalid-zone", path, "La zona no es un objeto."));
      return;
    }

    ["id", "title"].forEach((field) =>
      validateRequiredText(zone, field, path, issues)
    );
    if (zoneIds.has(zone.id)) {
      issues.push(
        issue("error", "duplicate-id", `${path}.id`, "El id de zona está repetido.")
      );
    }
    zoneIds.add(zone.id);

    const validStart =
      typeof zone.startTime === "number" && Number.isFinite(zone.startTime);
    const validEnd =
      typeof zone.endTime === "number" && Number.isFinite(zone.endTime);

    if (!validStart || zone.startTime < 0) {
      issues.push(
        issue(
          "error",
          "invalid-start-time",
          `${path}.startTime`,
          "startTime debe ser un número finito mayor o igual a cero."
        )
      );
    }
    if (!validEnd || zone.endTime < 0) {
      issues.push(
        issue(
          "error",
          "invalid-end-time",
          `${path}.endTime`,
          "endTime debe ser un número finito mayor o igual a cero."
        )
      );
    }
    if (validStart && validEnd && zone.endTime <= zone.startTime) {
      issues.push(
        issue(
          "error",
          "invalid-time-range",
          path,
          "endTime debe ser mayor que startTime."
        )
      );
    }

    if (index === 0 && validStart && zone.startTime !== 0) {
      issues.push(
        issue(
          "error",
          "non-zero-start",
          path,
          "La primera zona debe comenzar en 0 segundos."
        )
      );
    }

    if (!Number.isFinite(zone.zoom) || zone.zoom < 1 || zone.zoom > 6) {
      issues.push(
        issue(
          "error",
          "invalid-zoom",
          `${path}.zoom`,
          "zoom debe estar entre 1 y 6."
        )
      );
    }
    ["originX", "originY"].forEach((field) => {
      if (!Number.isFinite(zone[field]) || zone[field] < 0 || zone[field] > 1) {
        issues.push(
          issue(
            "error",
            `invalid-${field.toLowerCase()}`,
            `${path}.${field}`,
            `${field} debe estar entre 0 y 1.`
          )
        );
      }
    });

    if (index > 0) {
      const previous = triptych.scenes[index - 1];
      if (
        Number.isFinite(previous?.endTime) &&
        validStart &&
        Math.abs(previous.endTime - zone.startTime) > 0.01
      ) {
        issues.push(
          issue(
            "error",
            "non-contiguous-range",
            path,
            "Los rangos de las zonas deben ser contiguos y estar ordenados."
          )
        );
      }
    }
  });

  const lastScene = triptych.scenes[triptych.scenes.length - 1];
  const configuredDuration = lastScene?.endTime;
  if (
    Number.isFinite(triptych.durationSeconds) &&
    triptych.durationSeconds > 0 &&
    Number.isFinite(configuredDuration) &&
    Math.abs(configuredDuration - triptych.durationSeconds) > 0.01
  ) {
    issues.push(
      issue(
        "error",
        "duration-range-mismatch",
        "triptico.durationSeconds",
        "La duración declarada debe coincidir con el final de la última zona."
      )
    );
  }

  return finishValidation(label, issues);
}

function clamp(value, minimum, maximum, fallback) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(maximum, Math.max(minimum, numeric));
}

export function sanitizeTripticoCamera(zone) {
  return {
    zoom: clamp(zone?.zoom, 1, 6, 1),
    originX: clamp(zone?.originX, 0, 1, 0.5),
    originY: clamp(zone?.originY, 0, 1, 0.5),
  };
}
