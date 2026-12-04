const corsHeaders = {
  "Access-Control-Allow-Origin": "https://nova-os.kssteele89.workers.dev",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: corsHeaders
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405);
    }

    if (url.pathname === "/api/status") {
      return json({
        name: "NOVA API",
        project: "NOVA OS",
        status: "online",
        version: "1.0.0",
        timestamp: new Date().toISOString()
      });
    }

    if (url.pathname === "/") {
      return json({
        name: "NOVA API",
        status: "online",
        endpoints: ["/api/status"]
      });
    }

    return json({ error: "Not found" }, 404);
  }
};
