// Step-by-step path through a valuation: Base → Sandbox → Macro → Analysis → Save.
// Adds a step bar under the page header and a "Next" button at the bottom of the page.
// Each step unlocks only when the one before it is finished (see isDone). Finished steps can be revisited.
//   <script type="module" src="/js/flow.js?v=5"></script>

const STEPS = [
  { key: "base", label: "Base", url: (t) => `/company?t=${t}#base` },
  { key: "sandbox", label: "Sandbox", url: (t) => `/company?t=${t}#sandbox` },
  { key: "macro", label: "Macro", url: (t) => `/macro?t=${t}` },
  { key: "analysis", label: "Analysis", url: (t) => `/analysis?t=${t}` },
  { key: "save", label: "Save", url: (t) => `/save?t=${t}` },
];
// One line under the step bar telling the user what to do on this step.
const DO_TEXT = {
  base: "This is the analyst's valuation. Read the result, then build your own.",
  sandbox: "Move the sliders to build your own forecast, and say why.",
  macro: "Tap a world event to read the news, then pick one to use.",
  analysis: "See how all 7 companies compare.",
  save: "Get your AI score, then save your valuation.",
};
const NEXT_TEXT = {
  base: "Next: change the assumptions",
  sandbox: "Next: test world events",
  macro: "Next: compare all companies",
  analysis: "Next: save your valuation",
};

// What "finished" means for each step, per company:
//   base     → opened the company page
//   sandbox  → moved at least one slider AND wrote at least one reason
//   macro    → opened at least one world event
//   analysis → opened the Analysis page
const HINT = {
  sandbox: "Change an assumption and write why to continue",
  macro: "Pick a world event to continue",
};
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const nonEmpty = (o) => !!o && typeof o === "object" && Object.keys(o).length > 0;
function visited(t) { return read("flow:" + t) || {}; }
function markVisited(t, key) {
  const v = visited(t);
  if (v[key]) return;
  v[key] = true;
  try { localStorage.setItem("flow:" + t, JSON.stringify(v)); } catch {}
}
function isDone(t, key) {
  if (key === "base" || key === "analysis") return !!visited(t)[key];
  if (key === "sandbox") return nonEmpty(read("sandbox:" + t)) && nonEmpty(read("reasons:" + t));
  if (key === "macro") return !!read("macro:" + t)?.scenario;
  return false;
}
// Index of the first step that isn't finished yet (everything after it is locked).
function firstOpen(t) {
  const i = STEPS.findIndex((s) => s.key !== "save" && !isDone(t, s.key));
  return i === -1 ? STEPS.length - 1 : i;
}

const ORDER = ["MSFT", "AAPL", "GOOGL", "NVDA", "META", "AMZN", "ORCL"];
function ticker() {
  const q = (new URLSearchParams(location.search).get("t") || "").toUpperCase();
  if (ORDER.includes(q)) return q;
  try { const s = localStorage.getItem("lastTicker"); if (ORDER.includes(s)) return s; } catch {}
  try { const d = JSON.parse(localStorage.getItem("prefs") || "{}").defaultTicker; if (ORDER.includes(d)) return d; } catch {}
  return "MSFT";
}
function current() {
  const p = location.pathname;
  if (p.startsWith("/company")) return location.hash === "#sandbox" ? "sandbox" : "base";
  if (p.startsWith("/macro")) return "macro";
  if (p.startsWith("/analysis")) return "analysis";
  if (p.startsWith("/save")) return "save";
  return null;
}

const css = `
.flow { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; margin: 0 0 14px; }
.flow a { display: flex; flex-direction: column; align-items: center; gap: 5px; text-decoration: none; color: #8b93a1; font: 600 11px Inter, system-ui, sans-serif; }
.flow a i { width: 100%; height: 4px; border-radius: 2px; background: #262b33; }
.flow a.done i { background: rgba(47,210,122,.45); }
.flow a.on i { background: #2fd27a; }
.flow a.on { color: #f2f4f7; }
.flow-next { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 52px; margin: 6px 0 16px; border-radius: 14px;
  background: #2fd27a; color: #04140b; font: 700 15px Inter, system-ui, sans-serif; text-decoration: none; }
.flow-next:hover { filter: brightness(1.05); }
.flow-hint { display: flex; gap: 8px; align-items: flex-start; margin: -6px 0 14px; padding: 10px 12px; border-radius: 12px; background: rgba(47,210,122,.08); border: 1px solid rgba(47,210,122,.22); color: #cfd5dd; font: 500 13px/1.45 Inter, system-ui, sans-serif; }
.flow-hint b { flex: none; display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: #2fd27a; color: #04140b; font-size: 11px; font-weight: 800; }
html[data-theme="light"] .flow-hint { color: #2b3138; background: rgba(18,163,90,.08); border-color: rgba(18,163,90,.25); }
html[data-theme="light"] .flow-hint b { background: #12a35a; color: #fff; }
.flow span.lock { display: flex; flex-direction: column; align-items: center; gap: 5px; color: #59606b; font: 600 11px Inter, system-ui, sans-serif; cursor: not-allowed; }
.flow span.lock i { width: 100%; height: 4px; border-radius: 2px; background: #1c2027; }
.flow span.lock b { font-weight: 600; display: inline-flex; align-items: center; gap: 3px; }
.flow-next.wait { background: #1c2027; color: #8b93a1; cursor: default; font-weight: 600; font-size: 13.5px; text-align: center; padding: 0 14px; }
.flow-gate { position: fixed; inset: 0; z-index: 3; background: rgba(11,13,16,.94); display: grid; place-items: center; padding: 24px 20px 100px; }
.flow-gate div { max-width: 340px; text-align: center; color: #f2f4f7; font: 400 14px/1.5 Inter, system-ui, sans-serif; }
.flow-gate h2 { font-size: 20px; margin: 10px 0 6px; }
.flow-gate p { color: #8b93a1; margin: 0 0 16px; }
.flow-gate a { display: inline-flex; padding: 12px 18px; border-radius: 12px; background: #2fd27a; color: #04140b; font-weight: 700; text-decoration: none; }
html[data-theme="light"] .flow-gate { background: rgba(246,247,249,.96); }
html[data-theme="light"] .flow-gate div { color: #111; }
html[data-theme="light"] .flow-hint { display: flex; gap: 8px; align-items: flex-start; margin: -6px 0 14px; padding: 10px 12px; border-radius: 12px; background: rgba(47,210,122,.08); border: 1px solid rgba(47,210,122,.22); color: #cfd5dd; font: 500 13px/1.45 Inter, system-ui, sans-serif; }
.flow-hint b { flex: none; display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: #2fd27a; color: #04140b; font-size: 11px; font-weight: 800; }
html[data-theme="light"] .flow-hint { color: #2b3138; background: rgba(18,163,90,.08); border-color: rgba(18,163,90,.25); }
html[data-theme="light"] .flow-hint b { background: #12a35a; color: #fff; }
.flow span.lock { color: #a3a9b3; }
html[data-theme="light"] .flow span.lock i, html[data-theme="light"] .flow-next.wait { background: #e6e8ec; color: #5f6773; }
`;
const LOCK = `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
const NAME = { MSFT: "Microsoft", AAPL: "Apple", GOOGL: "Alphabet", NVDA: "NVIDIA", META: "Meta", AMZN: "Amazon", ORCL: "Oracle" };

function render() {
  const cur = current();
  if (!cur) return;
  const t = ticker();
  const idx = STEPS.findIndex((s) => s.key === cur);
  if (cur === "base" || cur === "sandbox") markVisited(t, "base");
  const open = firstOpen(t);
  const locked = idx > open;
  if (cur === "analysis" && !locked) markVisited(t, "analysis");
  const open2 = firstOpen(t);

  let bar = document.querySelector(".flow");
  if (!bar) {
    bar = document.createElement("div"); // not <nav>: the pages style every <nav> as the bottom bar
    bar.className = "flow";
    bar.setAttribute("role", "navigation");
    bar.setAttribute("aria-label", "Valuation steps");
    document.querySelector("header")?.after(bar);
  }
  bar.innerHTML = STEPS.map((s, i) => i > open2
    ? `<span class="lock" aria-disabled="true" title="Finish ${STEPS[open2].label} first"><i></i><b>${LOCK}${s.label}</b></span>`
    : `<a href="${s.url(t)}" class="${i === idx ? "on" : i < idx || isDone(t, s.key) ? "done" : ""}"${i === idx ? ' aria-current="step"' : ""}><i></i>${s.label}</a>`).join("");

  let hint = document.querySelector(".flow-hint");
  if (!hint) { hint = document.createElement("p"); hint.className = "flow-hint"; bar.after(hint); }
  hint.innerHTML = `<b>${idx + 1}</b><span>${DO_TEXT[cur]}</span>`;

  // Landed on a step that isn't unlocked yet (e.g. from a link): cover the page and point back.
  let gate = document.querySelector(".flow-gate");
  if (locked) {
    if (!gate) { gate = document.createElement("div"); gate.className = "flow-gate"; document.body.appendChild(gate); }
    const need = STEPS[open];
    gate.innerHTML = `<div>${LOCK.replace(/10/g, "28")}<h2>Finish ${need.label} first</h2><p>${HINT[need.key] ? HINT[need.key].replace(" to continue", "") + " for " + (NAME[t] || t) + ", then this step unlocks." : "Do the steps in order to unlock this one."}</p><a href="${need.url(t)}">Go to ${need.label}</a></div>`;
  } else gate?.remove();

  let next = document.querySelector(".flow-next");
  const nxt = STEPS[idx + 1];
  if (!nxt || locked) { next?.remove(); return; }
  if (!next) {
    next = document.createElement("a");
    next.className = "flow-next";
    document.querySelector(".app")?.appendChild(next);
  }
  if (isDone(t, cur) || cur === "analysis") {
    next.classList.remove("wait");
    next.href = nxt.url(t);
    next.removeAttribute("aria-disabled");
    next.innerHTML = `${NEXT_TEXT[cur]} <span aria-hidden="true">→</span>`;
  } else {
    next.classList.add("wait");
    next.removeAttribute("href");
    next.setAttribute("aria-disabled", "true");
    next.innerHTML = `${LOCK} ${HINT[cur] || "Finish this step to continue"}`;
  }
}

const style = document.createElement("style");
style.textContent = css;
document.head.appendChild(style);
render();
window.addEventListener("hashchange", render);
// The Macro page can switch company without reloading.
window.addEventListener("dcf:ticker", render);
// Re-check after the user does something that might finish a step (moving a slider, typing a reason, opening an event).
let pending = 0;
const soon = () => { clearTimeout(pending); pending = setTimeout(render, 120); };
["input", "change", "click"].forEach((ev) => document.addEventListener(ev, soon, true));
window.addEventListener("dcf:progress", soon);
window.addEventListener("storage", soon);
