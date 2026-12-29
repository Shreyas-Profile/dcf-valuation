// Daily limits for the AI features, so nobody can run up the bill.
// Counted in the D1 database, so they hold across all of Cloudflare's servers
// (the quick in-memory limits in chat.js and score.js only see one server each).
// We never store the IP address: only a scrambled code that changes every day, deleted the next day.
import { db } from "./auth.js";

export const DAILY = {
  chat: { perPerson: 100, everyone: 500 },
  score: { perPerson: 40, everyone: 200 },
};

// IPv6 users control a whole block of addresses, so count the block (/64), not the single address.
export function network(ip) {
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.toLowerCase().split("::");
  const a = head ? head.split(":") : [];
  const b = tail ? tail.split(":") : [];
  const full = tail === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b];
  return full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":");
}

export async function scramble(text, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text)));
  return [...mac.slice(0, 12)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

let ready = false;
// Counts one use. Returns null if it's allowed, or a message to show if a limit is reached.
export async function dailyLimit(env, request, kind) {
  const max = DAILY[kind];
  try {
    const DB = await db(env);
    const day = new Date().toISOString().slice(0, 10);
    if (!ready) {
      await DB.prepare("CREATE TABLE IF NOT EXISTS ai_usage (day TEXT NOT NULL, key TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, key))").run();
      ready = true;
    }
    const bump = async (key) => (await DB.prepare(
      "INSERT INTO ai_usage (day, key, n) VALUES (?, ?, 1) ON CONFLICT(day, key) DO UPDATE SET n = n + 1 RETURNING n").bind(day, key).first()).n;

    const ip = network(request.headers.get("CF-Connecting-IP") || "local");
    const mine = await bump(`${kind}:${await scramble(`${day}|${ip}`, env.OPENROUTER_API_KEY)}`);
    if (mine === 1) await DB.prepare("DELETE FROM ai_usage WHERE day < ?").bind(day).run();
    if (mine > max.perPerson) return "You've reached today's AI limit. Try again tomorrow.";
    if (await bump(`${kind}:everyone`) > max.everyone) return "The AI has been very busy today and is resting. Try again tomorrow.";
  } catch (e) {
    // If the counter breaks, keep the AI working: the OpenRouter spending limit is still the final stop.
    console.log("daily limit error", String(e).slice(0, 200));
  }
  return null;
}
