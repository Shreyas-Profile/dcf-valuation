// Page view counter for a few named pages. Anonymous: no IP, cookie or personal data is stored, only a total.
// GET  /api/views?page=vision → { views }
// POST /api/views { page: "vision" } → counts one view and returns { views }
// The browser counts at most one view per page per session (sessionStorage).
import { json, sameSite, db } from "../../lib/auth.js";

const PAGES = new Set(["vision"]);
const RATE = new Map(); // ip -> [timestamps], per Cloudflare isolate
function limited(ip) {
  const now = Date.now();
  const list = (RATE.get(ip) || []).filter((t) => now - t < 3600_000);
  list.push(now);
  RATE.set(ip, list);
  if (RATE.size > 5000) RATE.clear();
  return list.length > 20;
}

async function count(DB, page) {
  const row = await DB.prepare("SELECT value FROM stats WHERE key = ?").bind("views:" + page).first();
  return { views: row?.value || 0 };
}

export async function onRequestGet({ request, env }) {
  const page = new URL(request.url).searchParams.get("page");
  if (!PAGES.has(page)) return json(400, { error: "Unknown page." });
  try { return json(200, await count(await db(env), page), { "Cache-Control": "public, max-age=30" }); }
  catch { return json(503, { error: "Counter unavailable." }); }
}

export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return json(403, { error: "forbidden" });
  let body = {};
  try { body = await request.json(); } catch {}
  const page = body?.page;
  if (!PAGES.has(page)) return json(400, { error: "Unknown page." });
  try {
    const DB = await db(env);
    const ip = request.headers.get("CF-Connecting-IP") || "local";
    if (!limited(ip)) {
      await DB.prepare("INSERT INTO stats (key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1").bind("views:" + page).run();
    }
    return json(200, await count(DB, page));
  } catch { return json(503, { error: "Counter unavailable." }); }
}
