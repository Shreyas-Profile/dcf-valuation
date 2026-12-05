// Site visit counter. Anonymous: no IP, cookie or personal data is stored, only two totals.
// GET  /api/visit                      → { visitors, visits }
// POST /api/visit { newVisitor: bool } → count one visit (and one new visitor if it's their first time)
// The browser decides "first time" with a flag in its own storage, and counts one visit per browser session.
import { json, sameSite, db } from "../../lib/auth.js";

const RATE = new Map(); // ip -> [timestamps], per Cloudflare isolate
function limited(ip) {
  const now = Date.now();
  const list = (RATE.get(ip) || []).filter((t) => now - t < 3600_000);
  list.push(now);
  RATE.set(ip, list);
  if (RATE.size > 5000) RATE.clear();
  return list.length > 20;
}

async function totals(DB) {
  const { results } = await DB.prepare("SELECT key, value FROM stats WHERE key IN ('visitors', 'visits')").all();
  const t = Object.fromEntries(results.map((r) => [r.key, r.value]));
  return { visitors: t.visitors || 0, visits: t.visits || 0 };
}

export async function onRequestGet({ env }) {
  try { return json(200, await totals(await db(env)), { "Cache-Control": "public, max-age=30" }); }
  catch { return json(503, { error: "Counter unavailable." }); }
}

export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return json(403, { error: "forbidden" });
  try {
    const DB = await db(env);
    const ip = request.headers.get("CF-Connecting-IP") || "local";
    if (!limited(ip)) {
      let body = {};
      try { body = await request.json(); } catch {}
      const bump = (key) => DB.prepare("INSERT INTO stats (key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1").bind(key);
      await DB.batch(body?.newVisitor === true ? [bump("visits"), bump("visitors")] : [bump("visits")]);
    }
    return json(200, await totals(DB));
  } catch { return json(503, { error: "Counter unavailable." }); }
}
