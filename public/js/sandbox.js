// Sandbox settings shared between the company page (where the sliders are) and the Macro page.
// Only the sliders the user actually moved are saved, so everything else keeps following the
// base case (and today's live numbers).

export const KEYS = ["growthStart", "growthStep", "ebitMargin", "marginStep", "daPct", "capexStart", "capexStep", "tax", "riskFree", "beta", "erp", "terminalGrowth"];

export function sandboxBase(model, live) {
  const d = model.drivers;
  return {
    growthStart: d.growth[0], growthStep: d.growth[1] - d.growth[0],
    ebitMargin: d.ebitMargin[0], marginStep: d.ebitMargin[1] - d.ebitMargin[0], daPct: d.daPct[0],
    capexStart: d.capexPct[0], capexStep: d.capexPct[1] - d.capexPct[0],
    tax: d.tax[0], riskFree: live.riskFree, beta: live.beta,
    erp: model.rates.erp, terminalGrowth: model.rates.terminalGrowth,
  };
}

// saved = { someKey: value, ..., waccOverride?: number }  →  inputs for runDcf
export function sandboxChanges(model, live, saved = {}) {
  const b = sandboxBase(model, live);
  const has = (k) => typeof saved[k] === "number" && isFinite(saved[k]);
  const v = (k) => (has(k) ? saved[k] : b[k]);
  const d = model.drivers;
  // Sliders move Arush's own schedule rather than replace it: the first-year value shifts the whole
  // path, and the per-year change tilts it. So a path with a bend in it (Oracle's growth) keeps its shape,
  // and for straight-line schedules this is exactly start + step × year.
  const shift = (arr, dStart, dStep = 0, floor = -Infinity) => arr.map((x, i) => Math.max(floor, x + dStart + dStep * i));
  const ch = { drivers: {} };
  if (has("growthStart") || has("growthStep")) ch.drivers.growth = shift(d.growth, v("growthStart") - b.growthStart, v("growthStep") - b.growthStep, -0.9);
  if (has("ebitMargin") || has("marginStep")) ch.drivers.ebitMargin = shift(d.ebitMargin, v("ebitMargin") - b.ebitMargin, v("marginStep") - b.marginStep, 0);
  if (has("daPct")) ch.drivers.daPct = shift(d.daPct, v("daPct") - b.daPct, 0, 0);
  if (has("capexStart") || has("capexStep")) ch.drivers.capexPct = shift(d.capexPct, v("capexStart") - b.capexStart, v("capexStep") - b.capexStep, 0);
  if (has("tax")) ch.drivers.tax = shift(d.tax, v("tax") - b.tax, 0, 0);
  if (has("erp")) ch.erp = v("erp");
  if (has("waccOverride")) ch.wacc = saved.waccOverride;
  if (has("terminalGrowth")) ch.terminalGrowth = v("terminalGrowth");
  return { ch, runLive: { ...live, riskFree: v("riskFree"), beta: v("beta") } };
}

const storeKey = (t) => "sandbox:" + t;

export function loadSandbox(ticker) {
  try {
    const raw = JSON.parse(localStorage.getItem(storeKey(ticker)) || "null");
    if (!raw || typeof raw !== "object") return {};
    const out = {};
    for (const k of [...KEYS, "waccOverride"]) if (typeof raw[k] === "number" && isFinite(raw[k])) out[k] = raw[k];
    return out;
  } catch { return {}; }
}

export function saveSandbox(ticker, saved) {
  try {
    if (Object.keys(saved).length) localStorage.setItem(storeKey(ticker), JSON.stringify(saved));
    else localStorage.removeItem(storeKey(ticker));
  } catch {}
}

export const hasSandbox = (saved) => Object.keys(saved).length > 0;

// ----- The user's reasoning for the main assumptions (kept per company, saved with a valuation) -----
export const REASONS = [
  { key: "growth", label: "revenue growth" },
  { key: "margin", label: "EBIT margin" },
  { key: "capex", label: "CapEx" },
  { key: "wacc", label: "WACC (discount rate)" },
  { key: "terminal", label: "terminal growth" },
];
export const REASON_MAX = 600;
export function loadReasons(ticker) {
  try {
    const raw = JSON.parse(localStorage.getItem("reasons:" + ticker) || "null") || {};
    const out = {};
    REASONS.forEach(({ key }) => { if (typeof raw[key] === "string" && raw[key].trim()) out[key] = raw[key].slice(0, REASON_MAX); });
    return out;
  } catch { return {}; }
}
export function saveReasons(ticker, reasons) {
  try {
    const clean = {};
    REASONS.forEach(({ key }) => { if (typeof reasons[key] === "string" && reasons[key].trim()) clean[key] = reasons[key].slice(0, REASON_MAX); });
    if (Object.keys(clean).length) localStorage.setItem("reasons:" + ticker, JSON.stringify(clean));
    else localStorage.removeItem("reasons:" + ticker);
  } catch {}
}
