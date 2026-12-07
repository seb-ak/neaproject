// const ALLOWED_ORIGIN = "https://nea.sebak.me.uk/";
const ALLOWED_ORIGIN = "*"; // use "*" while testing

const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== "POST") {
      return new Response("POST only", { status: 405, headers: cors });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response("Invalid JSON", { status: 400, headers: cors });
    }

    const text = JSON.stringify(body, null, 2).replaceAll("```", "'''");
    if (text.length > 1900) {
      return new Response("Too large", { status: 413, headers: cors });
    }

    const discordRes = await fetch(env.DISCORD_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: "```json\n" + text + "\n```",
        allowed_mentions: { parse: [] }, // stops @everyone/@role pings
      }),
    });

    if (!discordRes.ok) {
      return new Response(`Discord error: ${discordRes.status}`, { status: 502, headers: cors });
    }
    return new Response("Sent", { status: 200, headers: cors });
  },
};