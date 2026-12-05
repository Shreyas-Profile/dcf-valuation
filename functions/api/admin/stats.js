// GET /api/admin/stats — site numbers for the two founders only (ADMIN_EMAILS).
import { json, currentUser, isAdmin, db } from "../../../lib/auth.js";

export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request).catch(() => null);
  if (!user) return json(401, { error: "Sign in first." });
  if (!isAdmin(env, user)) return json(403, { error: "Admins only." });

  const DB = await db(env);
  const now = Date.now(), day = 86400_000;
  const one = (sql, ...b) => DB.prepare(sql).bind(...b).first();
  const [stats, users, u7, u30, vals, byTicker, recent] = await Promise.all([
    DB.prepare("SELECT key, value FROM stats").all(),
    one("SELECT COUNT(*) AS n FROM users"),
    one("SELECT COUNT(*) AS n FROM users WHERE created_at > ?", now - 7 * day),
    one("SELECT COUNT(*) AS n FROM users WHERE created_at > ?", now - 30 * day),
    one("SELECT COUNT(*) AS n FROM valuations"),
    DB.prepare("SELECT ticker, COUNT(*) AS n FROM valuations GROUP BY ticker ORDER BY n DESC").all(),
    DB.prepare("SELECT name, created_at, last_login FROM users ORDER BY created_at DESC LIMIT 10").all(),
  ]);
  const s = Object.fromEntries(stats.results.map((r) => [r.key, r.value]));

  // AI credit left on the OpenRouter key (usage and limit in dollars).
  let ai = null;
  if (env.OPENROUTER_API_KEY) {
    try {
      const r = await fetch("https://openrouter.ai/api/v1/key", { headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}` } });
      if (r.ok) { const d = (await r.json()).data || {}; ai = { usage: d.usage ?? null, limit: d.limit ?? null }; }
    } catch {}
  }

  return json(200, {
    visitors: s.visitors || 0, visits: s.visits || 0,
    users: users.n, newUsers7: u7.n, newUsers30: u30.n,
    valuations: vals.n, byTicker: byTicker.results,
    recent: recent.results.map((r) => ({ name: r.name, joined: r.created_at, lastLogin: r.last_login })),
    ai,
  });
}
