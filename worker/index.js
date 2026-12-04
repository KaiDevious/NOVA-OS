const allowedOrigins = new Set([
  "https://kaidevious.github.io",
  "https://nova-os.kssteele89.workers.dev"
]);

function corsHeaders(request) {
  const origin = request.headers.get("Origin");
  return {
    "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "null",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };
}

function json(data, request, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: corsHeaders(request)
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, request, 405);
    }

    if (url.pathname === "/api/status") {
      return json({
        name: "NOVA API",
        project: "NOVA OS",
        status: "online",
        version: "1.0.0",
        timestamp: new Date().toISOString()
      }, request);
    }

    if (url.pathname === "/") {
      return json({
        name: "NOVA API",
        status: "online",
        endpoints: ["/api/status"]
      }, request);
    }

    return json({ error: "Not found" }, request, 404);
  }
};
