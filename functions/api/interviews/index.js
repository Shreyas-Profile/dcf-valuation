// GET  /api/interviews                   — the signed-in user's saved mock interviews (newest first)
// POST /api/interviews { id, answers, speech }   — save an interview that finished in the last day
// The questions, scores and feedback come from our own record, so a score can't be made up.
// Only the person's own answers, and the notes on how they spoke (pace, pauses, filler words), come from their browser.
import { json, sameSite, currentUser } from "../../../lib/auth.js";
import { store, report, KEEP_MS, MAX_ANSWER } from "../interview.js";

const MAX_PER_USER = 30;

const num = (v, max) => Math.min(max, Math.max(0, Math.round(Number(v)) || 0));
const SPOKEN = ["um", "uh", "like", "you know", "basically", "literally", "I mean", "sort of", "kind of"];
function cleanSpeech(s) {
  if (!s || typeof s !== "object" || !num(s.words, 1e5)) return undefined;
  const fillers = {};
  for (const k of SPOKEN) { const n = num(s.fillers?.[k], 9999); if (n) fillers[k] = n; }
  return { ms: num(s.ms, 1e8), words: num(s.words, 1e5), pauses: num(s.pauses, 9999), longest: num(s.longest, 1e7), repeats: num(s.repeats, 9999), fillers };
}

export async function onRequestGet({ request, env }) {
  const user = await currentUser(env, request).catch(() => null);
  if (!user) return json(401, { error: "Sign in to see your saved interviews." });
  const DB = await store(env);
  const { results } = await DB.prepare("SELECT id, created_at, data FROM saved_interviews WHERE user_id = ? ORDER BY created_at DESC LIMIT ?").bind(user.id, MAX_PER_USER).all();
  return json(200, { interviews: results.map((r) => {
    const d = JSON.parse(r.data);
    return { id: r.id, createdAt: r.created_at, firm: d.firm, level: d.report.level, score: d.report.score, offer: !!d.report.decision?.offer };
  }) });
}

export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return json(403, { error: "forbidden" });
  const user = await currentUser(env, request).catch(() => null);
  if (!user) return json(401, { error: "Sign in to save." });
  const raw = await request.text();
  if (raw.length > 120000) return json(413, { error: "That interview is too big to save." });
  let body;
  try { body = JSON.parse(raw); } catch { return json(400, { error: "Bad request." }); }
  if (typeof body?.id !== "string" || body.id.length > 40 || !Array.isArray(body.answers)) return json(400, { error: "Bad request." });

  const DB = await store(env);
  const old = await DB.prepare("SELECT created_at FROM saved_interviews WHERE user_id = ? AND id = ?").bind(user.id, body.id).first();
  if (old) return json(200, { id: body.id, createdAt: old.created_at });
  const row = await DB.prepare("SELECT created_at, step, data FROM interviews WHERE id = ? AND created_at > ?").bind(body.id, Date.now() - KEEP_MS).first();
  if (!row) return json(404, { error: "This interview is more than a day old, so it can't be saved any more." });
  const data = JSON.parse(row.data);
  if (row.step < data.items.length) return json(409, { error: "Finish the interview before saving it." });

  const answers = data.items.map((_, i) => (typeof body.answers[i] === "string" ? body.answers[i].slice(0, MAX_ANSWER) : ""));
  const out = JSON.stringify({ firm: data.firm, report: report(data), answers, speech: cleanSpeech(body.speech) });
  const res = await DB.prepare(
    `INSERT OR IGNORE INTO saved_interviews (user_id, id, created_at, data)
     SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM saved_interviews WHERE user_id = ?1) < ?5`
  ).bind(user.id, body.id, row.created_at, out, MAX_PER_USER).run();
  if (!res.meta.changes) return json(409, { error: `You can save up to ${MAX_PER_USER} interviews. Delete one first.` });
  return json(201, { id: body.id, createdAt: row.created_at });
}
