export const SPA_ROUTES = Object.freeze([
  "/",
  "/modulo/bautismo",
  "/modulo/presbiterio",
  "/modulo/rosario",
  "/modulo/viacrucis",
  "/triptico",
  "/cierre",
]);

export const CACHE_CONTROL = Object.freeze({
  document: "no-store, max-age=0",
  revalidate: "no-cache, max-age=0, must-revalidate",
  immutableAsset: "public, max-age=31536000, immutable",
});

const KNOWN_APP_ROUTE =
  /^\/(?:modulo\/[^/]+\/?|triptico\/?|cierre\/?|)$/;

export function isSpaNavigationRequest(request) {
  if (request.method !== "GET" && request.method !== "HEAD") return false;

  const url = new URL(request.url);
  if (KNOWN_APP_ROUTE.test(url.pathname)) return true;

  const accept = request.headers.get("Accept") || "";
  const fetchMode = request.headers.get("Sec-Fetch-Mode") || "";
  const lastSegment = url.pathname.split("/").pop() || "";
  const isHtmlNavigation =
    accept.includes("text/html") || fetchMode === "navigate";

  return isHtmlNavigation && !lastSegment.includes(".");
}

export function withCachePolicy(response, pathname) {
  let cacheControl = null;
  const contentType = response.headers.get("Content-Type") || "";

  if (
    pathname === "/index.html" ||
    contentType.toLowerCase().includes("text/html")
  ) {
    cacheControl = CACHE_CONTROL.document;
  } else if (
    pathname === "/manifest.webmanifest" ||
    pathname === "/capilla-icon.svg"
  ) {
    cacheControl =
      response.status < 400
        ? CACHE_CONTROL.revalidate
        : CACHE_CONTROL.document;
  } else if (pathname.startsWith("/assets/")) {
    cacheControl =
      response.status < 400
        ? CACHE_CONTROL.immutableAsset
        : CACHE_CONTROL.document;
  }

  if (!cacheControl) return response;

  const headers = new Headers(response.headers);
  headers.set("Cache-Control", cacheControl);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    try {
      if (!env.ASSETS || typeof env.ASSETS.fetch !== "function") {
        throw new Error("No está disponible el binding de assets ASSETS.");
      }

      if (isSpaNavigationRequest(request)) {
        const indexUrl = new URL("/index.html", request.url);
        const response = await env.ASSETS.fetch(
          new Request(indexUrl, request)
        );
        return withCachePolicy(response, "/index.html");
      }

      const response = await env.ASSETS.fetch(request);
      return withCachePolicy(response, new URL(request.url).pathname);
    } catch (error) {
      console.error("No se pudo servir el recurso solicitado:", error);
      return new Response("El recurso temporalmente no está disponible.", {
        status: 503,
        headers: {
          "Cache-Control": CACHE_CONTROL.document,
          "Content-Type": "text/plain; charset=utf-8",
        },
      });
    }
  },
};
