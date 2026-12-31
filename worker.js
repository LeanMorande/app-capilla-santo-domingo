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

export default {
  async fetch(request, env) {
    try {
      if (!env.ASSETS || typeof env.ASSETS.fetch !== "function") {
        throw new Error("No está disponible el binding de assets ASSETS.");
      }

      if (isSpaNavigationRequest(request)) {
        const indexUrl = new URL("/index.html", request.url);
        return await env.ASSETS.fetch(new Request(indexUrl, request));
      }

      return await env.ASSETS.fetch(request);
    } catch (error) {
      console.error("No se pudo servir el recurso solicitado:", error);
      return new Response("El recurso temporalmente no está disponible.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
  },
};
