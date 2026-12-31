const AUDIO_CACHE_LIMIT = 4;
const audioUrlCache = new Map();
const audioRequestCache = new Map();
let audioCtxShared = null;

function createAbortError() {
  const error = new Error("La descarga de audio fue cancelada.");
  error.name = "AbortError";
  return error;
}

function cacheObjectUrl(sourceUrl, objectUrl) {
  audioUrlCache.set(sourceUrl, objectUrl);
  while (audioUrlCache.size > AUDIO_CACHE_LIMIT) {
    const oldestEntry = audioUrlCache.entries().next().value;
    if (!oldestEntry) break;
    const [oldSource, oldObjectUrl] = oldestEntry;
    audioUrlCache.delete(oldSource);
    URL.revokeObjectURL(oldObjectUrl);
  }
}

/**
 * Descarga el audio completo para que el seek funcione incluso cuando el host
 * no implementa respuestas HTTP Range.
 *
 * @param {string} sourceUrl
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<string>}
 */
export async function resolvePlayableAudioUrl(sourceUrl, options = {}) {
  if (typeof sourceUrl !== "string" || sourceUrl.trim() === "") {
    throw new Error("La URL de audio no es válida.");
  }

  const cachedUrl = audioUrlCache.get(sourceUrl);
  if (cachedUrl) return cachedUrl;

  const inFlight = audioRequestCache.get(sourceUrl);
  if (inFlight) return inFlight;

  const signal = options.signal;
  if (signal?.aborted) throw createAbortError();

  const request = (async () => {
    const response = await fetch(sourceUrl, {
      cache: "force-cache",
      signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} al descargar ${sourceUrl}.`);
    }

    const blob = await response.blob();
    if (blob.size === 0) {
      throw new Error(`El audio descargado está vacío: ${sourceUrl}.`);
    }

    const objectUrl = URL.createObjectURL(blob);
    cacheObjectUrl(sourceUrl, objectUrl);
    return objectUrl;
  })();

  audioRequestCache.set(sourceUrl, request);
  try {
    return await request;
  } finally {
    if (audioRequestCache.get(sourceUrl) === request) {
      audioRequestCache.delete(sourceUrl);
    }
  }
}

export function unlockAudio() {
  try {
    if (typeof window === "undefined") return false;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return true;
    if (!audioCtxShared) audioCtxShared = new AC();
    if (audioCtxShared.state === "suspended") {
      const resumePromise = audioCtxShared.resume();
      if (resumePromise && typeof resumePromise.catch === "function") {
        resumePromise.catch((error) =>
          console.warn("El navegador no pudo desbloquear el contexto de audio:", error)
        );
      }
    }
    const buf = audioCtxShared.createBuffer(1, 1, audioCtxShared.sampleRate);
    const node = audioCtxShared.createBufferSource();
    node.buffer = buf;
    node.connect(audioCtxShared.destination);
    node.start(0);
    return true;
  } catch (error) {
    console.warn("No se pudo preparar el contexto de audio:", error);
    return false;
  }
}

/** Lee la duración de un MP3 sin reproducirlo. */
export function probeDuration(url) {
  return new Promise((resolve) => {
    const a = document.createElement("audio");
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      const duration = Number.isFinite(a.duration) ? a.duration : 0;
      a.removeAttribute("src");
      a.load();
      resolve(duration);
    };
    const timeout = window.setTimeout(done, 3000);

    a.preload = "metadata";
    a.src = url;
    a.onloadedmetadata = done;
    a.onerror = done;
  });
}
