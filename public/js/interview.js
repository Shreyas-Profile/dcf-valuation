// The mock interview room: lobby → room → report. Questions and marks come from /api/interview.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const TOPICS = [["accounting", "Accounting"], ["valuation", "Valuation & DCF"], ["ev", "Enterprise vs equity value"], ["ma", "Mergers & acquisitions"], ["lbo", "LBOs"], ["fit", "Why banking & fit"]];
const LEVELS = [[1, "Spring week"], [2, "Internship"], [3, "Full-time"]];
const COUNTS = [[5, "5 questions"], [10, "10 questions"]];
const KEEP = "nsf-interview"; // this tab only, so a refresh doesn't lose the interview

const pick = { level: 1, count: 5 };
let live = null;   // { id, step, number, total, question, isFollowUp, topic, answers: [] }
let busy = false, timer = 0, typing = 0;

// ---------- Helpers ----------
function show(name) {
  for (const s of ["lobby", "room", "report"]) $(s).hidden = s !== name;
  window.scrollTo(0, 0);
}
const say = (id, text) => { $(id).textContent = text || ""; $(id).hidden = !text; };
const save = () => { try { live ? sessionStorage.setItem(KEEP, JSON.stringify(live)) : sessionStorage.removeItem(KEEP); } catch { /* private mode */ } };
const colour = (n) => (n >= 70 ? "var(--accent)" : n >= 45 ? "#d98f1f" : "var(--down)");

async function api(body) {
  let res;
  try {
    res = await fetch("/api/interview", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  } catch { throw new Error("You seem to be offline. Check your connection and try again."); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong. Try again."), { status: res.status });
  return data;
}

// ---------- Lobby ----------
$("topics").innerHTML = TOPICS.map(([k, name], i) => `<label class="topic"><input type="checkbox" value="${k}"${[0, 1, 5].includes(i) ? " checked" : ""}>${esc(name)}</label>`).join("");
function seg(id, options, key) {
  const draw = () => { $(id).innerHTML = options.map(([v, name]) => `<button type="button" data-v="${v}" class="${pick[key] === v ? "on" : ""}" aria-pressed="${pick[key] === v}">${name}</button>`).join(""); };
  $(id).addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    pick[key] = Number(b.dataset.v);
    draw();
    $(id).querySelector(".on").focus();
  });
  draw();
}
seg("level", LEVELS, "level");
seg("count", COUNTS, "count");

async function status() {
  try {
    const s = await api();
    say("lobby-msg", s.closed);
    $("go").disabled = !!s.closed;
    const more = s.signedIn || s.signedInPerDay <= s.perDay ? "" : ` <a href="/signin">Sign in</a> to get ${s.signedInPerDay} a day.`;
    $("left").innerHTML = s.closed ? (more ? more : "") : `${s.left} mock interview${s.left === 1 ? "" : "s"} left today.${more}`;
  } catch (e) { say("lobby-msg", e.message); }
}

$("setup").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (busy) return;
  const topics = [...$("topics").querySelectorAll("input:checked")].map((x) => x.value);
  if (!topics.length) return say("lobby-msg", "Pick at least one type of question.");
  busy = true; say("lobby-msg", ""); $("go").disabled = true; $("go").textContent = "Opening the door…";
  try {
    live = { ...(await api({ action: "start", topics, level: pick.level, count: pick.count })), answers: [] };
    save();
    enter();
  } catch (err) { say("lobby-msg", err.message); }
  busy = false; $("go").disabled = false; $("go").textContent = "Enter the interview room";
});

// ---------- Room ----------
function enter() {
  show("room");
  ask();
}

function ask() {
  $("r-n").textContent = `Question ${live.number} of ${live.total}`;
  $("r-prog").style.width = `${((live.number - 1) / live.total) * 100}%`;
  $("r-kind").textContent = live.isFollowUp ? "Follow-up question" : live.topic;
  $("a").value = live.draft || "";
  count();
  say("room-msg", "");
  setBusy(false);
  // Type the question out, as if it's being said
  clearInterval(typing);
  const full = live.question;
  const el = $("r-q");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden) el.textContent = full;
  else {
    let i = 0;
    el.setAttribute("aria-label", full);
    typing = setInterval(() => { i += 2; el.textContent = full.slice(0, i); if (i >= full.length) { clearInterval(typing); el.removeAttribute("aria-label"); } }, 24);
  }
  const from = Date.now();
  clearInterval(timer);
  const tick = () => { const s = Math.floor((Date.now() - from) / 1000); $("r-time").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  tick(); timer = setInterval(tick, 1000);
  if (matchMedia("(hover: hover)").matches) $("a").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function count() {
  const n = $("a").value.length;
  $("r-len").textContent = `${n} / 1500`;
  $("send").disabled = busy || $("a").value.trim().length < 8;
}
$("a").addEventListener("input", () => { count(); live.draft = $("a").value; save(); });

function setBusy(on) {
  busy = on;
  $("stage").classList.toggle("busy", on);
  $("a").readOnly = on; $("skip").disabled = on; $("leave").disabled = on;
  $("send").textContent = on ? "The interviewer is taking notes…" : "Give answer";
  count();
}

async function give(text) {
  if (busy || !live) return;
  setBusy(true); say("room-msg", "");
  try {
    const next = await api({ action: "answer", id: live.id, step: live.step, answer: text });
    live.answers[live.step] = text;
    live.draft = "";
    if (next.done) return finish(next.report);
    Object.assign(live, next);
    save();
    ask();
  } catch (e) {
    setBusy(false);
    say("room-msg", e.message);
  }
}
$("ans").addEventListener("submit", (e) => { e.preventDefault(); const t = $("a").value.trim(); if (t.length >= 8) give(t); });
$("skip").addEventListener("click", () => give(""));
$("leave").addEventListener("click", () => {
  if (!confirm("Leave this interview? You won't get a score.")) return;
  clearInterval(timer); clearInterval(typing);
  live = null; save(); show("lobby"); status();
});

// ---------- Report ----------
function finish(r) {
  clearInterval(timer); clearInterval(typing); setBusy(false);
  live = { report: r, answers: live.answers };
  save();
  drawReport();
}

function drawReport() {
  const r = live.report;
  const C = 2 * Math.PI * 52;
  $("rep-total").innerHTML = `<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--border)" stroke-width="9"/><circle cx="60" cy="60" r="52" fill="none" stroke="${colour(r.score)}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(C * r.score) / 100} ${C}"/></svg><div><b>${r.score}</b><small>out of 100</small></div></div>
    <div><p>${esc(r.verdict)}</p><span>${esc(r.level)} level</span></div>`;
  $("rep-topics").hidden = r.topics.length < 2;
  $("rep-topics").innerHTML = `<h2>Score by topic</h2>` + r.topics.map((t) => `<div class="tb" style="--w:${t.score}%;--c:${colour(t.score)}"><span>${esc(t.topic)}</span><b>${t.score}</b><i></i></div>`).join("");
  $("rep-items").innerHTML = r.items.map((x, i) => `<details class="qa" style="--c:${colour(x.score)}"${i === 0 ? " open" : ""}>
    <summary><span><small>${x.isFollowUp ? "Follow-up" : esc(x.topic)}</small>${esc(x.question)}</span><i class="pt" style="font-style:normal" aria-label="${x.score} out of 100">${x.score}</i></summary>
    <div class="in">
      <h3>Your answer</h3><p>${esc(live.answers[i] || "No answer given")}</p>
      ${x.good ? `<h3>What was good</h3><p>${esc(x.good)}</p>` : ""}
      ${x.improve ? `<h3>How to improve</h3><p>${esc(x.improve)}</p>` : ""}
      ${x.example ? `<div class="ex"><h3>A strong answer</h3><p>${esc(x.example)}</p></div>` : ""}
    </div></details>`).join("");
  show("report");
  $("rep-h").focus({ preventScroll: true });
}
$("again").addEventListener("click", () => { live = null; save(); show("lobby"); status(); });

// ---------- Start: carry on after a refresh ----------
try { live = JSON.parse(sessionStorage.getItem(KEEP)); } catch { live = null; }
if (live?.report) drawReport();
else if (live?.id) enter();
status();
