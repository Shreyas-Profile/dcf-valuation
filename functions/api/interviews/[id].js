// GET    /api/interviews/:id — one saved mock interview (only your own)
// DELETE /api/interviews/:id — delete it
import { json, sameSite, currentUser, db } from "../../../lib/auth.js";

export async function onRequestGet({ request, env, params }) {
  const user = await currentUser(env, request).catch(() => null);
  if (!user) return json(401, { error: "Sign in first." });
  const DB = await db(env);
  const r = await DB.prepare("SELECT created_at, data FROM saved_interviews WHERE user_id = ? AND id = ?").bind(user.id, String(params.id)).first();
  if (!r) return json(404, { error: "Not found." });
  return json(200, { id: String(params.id), createdAt: r.created_at, ...JSON.parse(r.data) });
}

export async function onRequestDelete({ request, env, params }) {
  if (!sameSite(request)) return json(403, { error: "forbidden" });
  const user = await currentUser(env, request).catch(() => null);
  if (!user) return json(401, { error: "Sign in first." });
  const DB = await db(env);
  const res = await DB.prepare("DELETE FROM saved_interviews WHERE user_id = ? AND id = ?").bind(user.id, String(params.id)).run();
  return res.meta.changes ? json(200, { ok: true }) : json(404, { error: "Not found." });
}
