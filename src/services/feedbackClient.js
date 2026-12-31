import { FEEDBACK_ENDPOINT } from "../config/runtime.js";

/**
 * @typedef {Object} FeedbackPayload
 * @property {number} stars Calificación entre 1 y 5.
 * @property {string} comment Comentario opcional de hasta 500 caracteres.
 * @property {string} source Identificador del producto que origina el envío.
 *
 * @typedef {{ status: "disabled" }} DisabledFeedbackResult
 * @typedef {{ status: "sent", httpStatus: number }} SentFeedbackResult
 * @typedef {DisabledFeedbackResult | SentFeedbackResult} FeedbackResult
 *
 * @typedef {Object} FeedbackClient
 * @property {"disabled" | "ready"} state Estado actual del adaptador.
 * @property {boolean} enabled Indica si existe un destino configurado.
 * @property {(payload: FeedbackPayload, options?: { signal?: AbortSignal }) => Promise<FeedbackResult>} send
 */

function createTimeoutError(timeoutMs) {
  const error = new Error(
    `El envío de feedback superó el límite de ${timeoutMs} ms.`
  );
  error.name = "TimeoutError";
  return error;
}

function validatePayload(payload) {
  if (
    !Number.isInteger(payload?.stars) ||
    payload.stars < 1 ||
    payload.stars > 5
  ) {
    throw new TypeError("La calificación debe ser un entero entre 1 y 5.");
  }
  if (
    typeof payload.comment !== "string" ||
    payload.comment.length > 500
  ) {
    throw new TypeError("El comentario debe tener hasta 500 caracteres.");
  }
  if (typeof payload.source !== "string" || payload.source.trim() === "") {
    throw new TypeError("El origen de la opinión es obligatorio.");
  }
}

/**
 * Crea un adaptador de envío que permanece inerte cuando no hay endpoint.
 *
 * @param {string} endpoint
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   timeoutMs?: number,
 *   setTimeoutImpl?: typeof setTimeout,
 *   clearTimeoutImpl?: typeof clearTimeout
 * }} [options]
 * @returns {FeedbackClient}
 */
export function createFeedbackClient(endpoint, options = {}) {
  const normalizedEndpoint =
    typeof endpoint === "string" ? endpoint.trim() : "";
  const state = normalizedEndpoint === "" ? "disabled" : "ready";
  const enabled = state === "ready";
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const timeoutMs =
    Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : 12000;
  const setTimeoutImpl = options.setTimeoutImpl || globalThis.setTimeout;
  const clearTimeoutImpl = options.clearTimeoutImpl || globalThis.clearTimeout;

  return {
    state,
    enabled,
    async send(payload, requestOptions = {}) {
      if (!enabled) return { status: "disabled" };
      validatePayload(payload);
      if (typeof fetchImpl !== "function") {
        throw new Error("No hay una implementación de fetch disponible.");
      }

      const externalSignal = requestOptions.signal;
      if (externalSignal?.aborted) {
        throw new DOMException("La solicitud fue cancelada.", "AbortError");
      }

      const controller =
        typeof AbortController === "function" ? new AbortController() : null;
      const abortFromCaller = () => controller?.abort();
      externalSignal?.addEventListener("abort", abortFromCaller, { once: true });

      let timedOut = false;
      let timeoutId;
      const timeout = new Promise((_, reject) => {
        timeoutId = setTimeoutImpl(() => {
          timedOut = true;
          reject(createTimeoutError(timeoutMs));
          controller?.abort();
        }, timeoutMs);
      });

      try {
        const request = fetchImpl(normalizedEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller?.signal,
        });
        const response = await Promise.race([Promise.resolve(request), timeout]);
        if (!response.ok) {
          const error = new Error(
            `El endpoint respondió con estado ${response.status}.`
          );
          error.name = "FeedbackHttpError";
          throw error;
        }
        return { status: "sent", httpStatus: response.status };
      } catch (error) {
        if (timedOut) throw createTimeoutError(timeoutMs);
        throw error;
      } finally {
        clearTimeoutImpl(timeoutId);
        externalSignal?.removeEventListener("abort", abortFromCaller);
      }
    },
  };
}

export const feedbackClient = createFeedbackClient(FEEDBACK_ENDPOINT);
