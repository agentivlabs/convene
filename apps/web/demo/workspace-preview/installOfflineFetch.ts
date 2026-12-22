import {
  OFFLINE_AUTH_SESSION,
  OFFLINE_ENCODED_DESCRIPTOR,
  OFFLINE_HTTP_BASE_URL,
  OFFLINE_HTTP_ORIGIN,
} from "./offlineEnvironment";

declare const __OFFLINE_LICENSES__: unknown;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// Intercept every fetch before any app module boots so zero network requests leave the browser.
globalThis.fetch = async (input: RequestInfo | URL): Promise<Response> => {
  const rawUrl =
    typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
  let url: URL;
  try {
    url = new URL(rawUrl, OFFLINE_HTTP_BASE_URL);
  } catch {
    return jsonResponse({ error: "Offline preview blocked external request." }, 404);
  }
  if (url.href === new URL("./third-party-licenses.json", location.href).href) {
    return jsonResponse(__OFFLINE_LICENSES__);
  }
  if (url.origin !== OFFLINE_HTTP_ORIGIN) {
    return jsonResponse({ error: "Offline preview blocked external request." }, 404);
  }
  if (url.pathname === "/.well-known/t3/environment") {
    return jsonResponse(OFFLINE_ENCODED_DESCRIPTOR);
  }
  if (url.pathname === "/api/auth/session") {
    return jsonResponse(OFFLINE_AUTH_SESSION);
  }
  return jsonResponse({}, 404);
};
