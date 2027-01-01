// The mock interview room: lobby → room → report. Questions and marks come from /api/interview.
import { canListen, listen, addUp, tips } from "./speech.js?v=1";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const TOPICS = [["accounting", "Accounting"], ["valuation", "Valuation & DCF"], ["ev", "Enterprise vs equity value"], ["ma", "Mergers & acquisitions"], ["lbo", "LBOs"], ["markets", "Markets & economy"], ["capital", "Raising money & IPOs"], ["maths", "Mental maths & puzzles"], ["fit", "Why banking & fit"]];
const LEVELS = [[1, "Spring week"], [2, "Internship"], [3, "Full-time"]];
const COUNTS = [[5, "5 questions"], [10, "10 questions"]];
const STYLES = [["friendly", "Friendly"], ["realistic", "Realistic"], ["tough", "Tough"]];
const LIMITS = [[0, "No limit"], [180, "3 minutes"], [90, "90 seconds"]];
// Real companies to practise for (the server has the same list in lib/interview-bank.js). Names only: we have no
// link with them, so no logos and no pretend employees.
const FIRMS = {
  goldman: { name: "Goldman Sachs", kind: "Global investment bank" },
  jpmorgan: { name: "J.P. Morgan", kind: "Global investment bank" },
  morganstanley: { name: "Morgan Stanley", kind: "Global investment bank" },
  barclays: { name: "Barclays", kind: "British bank with a global investment bank" },
  rothschild: { name: "Rothschild & Co", kind: "Advisory firm, known for mergers and acquisitions" },
};
const OLD_FIRMS = { tarnbrook: "Tarnbrook Global", larkholm: "Larkholm Partners", eskmoor: "Eskmoor Capital" }; // in interviews saved before 2027
const firmName = (k) => FIRMS[k]?.name || OLD_FIRMS[k] || "Mock interview";
const KEEP = "nsf-interview"; // this tab only, so a refresh doesn't lose the interview

const SETUP = "nsf-interview-setup"; // the choices from last time
const SEEN = "nsf-interview-seen";   // questions this person has had lately, so the next interview is different

const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const pick = { level: 1, count: 5, firm: "goldman", style: "realistic", limit: 0, topics: ["accounting", "valuation", "fit"] };
{
  const old = read(SETUP) || {};
  for (const [key, list] of [["level", LEVELS], ["count", COUNTS], ["style", STYLES], ["limit", LIMITS]]) if (list.some(([v]) => v === old[key])) pick[key] = old[key];
  if (Object.hasOwn(FIRMS, old.firm ?? "")) pick.firm = old.firm;
  if (Array.isArray(old.topics)) { const ok = TOPICS.map(([k]) => k).filter((k) => old.topics.includes(k)); if (ok.length) pick.topics = ok; }
}
let live = null;   // { id, step, qid, number, total, question, isFollowUp, topic, answers: [] }
let signedIn = null; // null until we know
let busy = false, timer = 0, typing = 0;

// ---------- Helpers ----------
function show(name) {
  for (const s of ["lobby", "room", "report"]) $(s).hidden = s !== name;
  window.scrollTo(0, 0);
}
const say = (id, text) => { $(id).textContent = text || ""; $(id).hidden = !text; };
const save = () => { try { live ? sessionStorage.setItem(KEEP, JSON.stringify(live)) : sessionStorage.removeItem(KEEP); } catch { /* private mode */ } };
const colour = (n) => (n >= 70 ? "var(--accent)" : n >= 45 ? "#d98f1f" : "var(--down)");

async function api(body, path = "/api/interview", method = "POST") {
  let res;
  try {
    res = await fetch(path, body ? { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  } catch { throw new Error("You seem to be offline. Check your connection and try again."); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong. Try again."), { status: res.status });
  return data;
}

// ---------- Lobby ----------
$("topics").innerHTML = TOPICS.map(([k, name]) => `<label class="topic"><input type="checkbox" value="${k}"${pick.topics.includes(k) ? " checked" : ""}>${esc(name)}</label>`).join("");
$("firms").innerHTML = Object.entries(FIRMS).map(([k, f]) => `<label class="firm"><input type="radio" name="firm" value="${k}"${pick.firm === k ? " checked" : ""}><b>${esc(f.name)}</b><small>${esc(f.kind)}</small></label>`).join("");
$("firms").addEventListener("change", (e) => { pick.firm = e.target.value; write(SETUP, pick); });
const chosen = () => [...$("topics").querySelectorAll("input:checked")].map((x) => x.value);
function topicNote() {
  const n = chosen().length;
  $("t-all").textContent = n === TOPICS.length ? "Clear all" : "Select all";
  say("t-note", n > pick.count ? `You've picked ${n} types, so ${pick.count} questions won't cover them all.` : "");
}
$("topics").addEventListener("change", () => { pick.topics = chosen(); write(SETUP, pick); say("lobby-msg", ""); topicNote(); });
$("t-all").addEventListener("click", () => {
  const on = chosen().length < TOPICS.length;
  for (const x of $("topics").querySelectorAll("input")) x.checked = on;
  pick.topics = chosen(); write(SETUP, pick); topicNote();
});
function seg(id, options, key) {
  const draw = () => { $(id).innerHTML = options.map(([v, name]) => `<button type="button" data-v="${v}" class="${pick[key] === v ? "on" : ""}" aria-pressed="${pick[key] === v}">${name}</button>`).join(""); };
  $(id).addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    pick[key] = options[[...$(id).children].indexOf(b)][0];
    write(SETUP, pick);
    draw(); topicNote();
    $(id).querySelector(".on").focus();
  });
  draw();
}
seg("level", LEVELS, "level");
seg("count", COUNTS, "count");
seg("style", STYLES, "style");
seg("limit", LIMITS, "limit");
topicNote();

async function status() {
  try {
    const s = await api();
    signedIn = s.signedIn;
    drawSave();
    if (signedIn) loadSaved();
    say("lobby-msg", s.closed);
    $("go").disabled = !!s.closed;
    const guest = !s.signedIn && s.signedInPerDay > s.perDay;
    const more = guest ? ` <a href="/signin">Sign in</a> to get ${s.signedInPerDay} a day.` : "";
    $("left").innerHTML = s.unlimited && !s.closed ? "Unlimited interviews on your account." : s.closed ? (guest && s.left === 0 ? `<a href="/signin">Sign in</a>` : "") : `${s.left} mock interview${s.left === 1 ? "" : "s"} left today.${more}`;
  } catch (e) { say("lobby-msg", e.message); }
}

$("setup").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (busy) return;
  const topics = chosen();
  if (!topics.length) return say("lobby-msg", "Pick at least one type of question.");
  busy = true; say("lobby-msg", ""); $("go").disabled = true; $("go").textContent = "Opening the door…";
  try {
    live = { ...(await api({ action: "start", topics, level: pick.level, count: pick.count, firm: pick.firm, style: pick.style, seen: read(SEEN) || [] })), firm: pick.firm, limit: pick.limit, answers: [] };
    save();
    enter();
  } catch (err) { live = null; say("lobby-msg", err.message); }
  busy = false; $("go").disabled = false; $("go").textContent = "Enter the interview room";
  if (!live) status();
});

// ---------- Speaking ----------
let mic = null; // the microphone, while it's on
const MIC_NOTE = canListen ? "Your browser turns your speech into text, which may use Google or Apple. We never get the sound." : "To speak your answers, open this page in Chrome, Edge or Safari.";

function micOff() { mic?.stop(); }

function micOn() {
  const before = $("a").value.trim();
  const join = (text) => `${before}${before && text ? " " : ""}${before ? text : text.charAt(0).toUpperCase() + text.slice(1)}`.slice(0, 3000);
  const mine = live, step = live.step;
  $("mic").classList.add("on"); $("mic").setAttribute("aria-pressed", "true");
  $("mic-t").textContent = "Stop speaking"; $("mic-note").textContent = "Listening. Start talking.";
  $("a").readOnly = true; say("room-msg", "");
  mic = listen({
    onText(text) {
      $("a").value = join(text); $("a").scrollTop = 1e6;
      $("mic-note").textContent = "Listening. Press stop to check or change the words.";
      count(); mine.draft = $("a").value; save();
    },
    onEnd(stats, problem) {
      mic = null;
      if (stats.words) { mine.speech ||= []; mine.speech[step] = addUp([mine.speech[step], stats]); }
      save();
      $("mic").classList.remove("on"); $("mic").setAttribute("aria-pressed", "false");
      $("mic-t").textContent = $("a").value.trim() ? "Speak some more" : "Speak your answer"; $("mic-note").textContent = MIC_NOTE;
      $("a").readOnly = busy;
      if (problem) say("room-msg", problem);
    },
  });
}
$("mic").hidden = !canListen;
$("mic-note").textContent = MIC_NOTE;
$("mic").addEventListener("click", () => (mic ? micOff() : busy || !live || micOn()));
document.addEventListener("visibilitychange", () => { if (document.hidden) micOff(); }); // never listen in the background

// ---------- Room ----------
function brand() {
  const name = esc(firmName(live.firm));
  $("r-firm").innerHTML = `<b>Practising for: ${name}</b>`;
  $("r-who").innerHTML = `<b>AI interviewer</b> NorthStar Finance, not connected to ${name}`;
  $("rep-firm").innerHTML = `<b>Practising for: ${name}</b>`;
}

function enter() {
  brand();
  show("room");
  ask();
}

function ask() {
  $("r-n").textContent = `Question ${live.number} of ${live.total}`;
  $("r-prog").style.width = `${((live.number - 1) / live.total) * 100}%`;
  $("r-kind").textContent = live.isFollowUp ? "Follow-up question" : live.topic;
  if (live.qid) write(SEEN, [...(read(SEEN) || []).filter((x) => x !== live.qid), live.qid].slice(-45));
  $("a").value = live.draft || "";
  $("mic-t").textContent = live.draft ? "Speak some more" : "Speak your answer";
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
  // The start time is saved, so refreshing the page doesn't give extra time
  if (live.askedStep !== live.step) { live.askedStep = live.step; live.askedAt = Date.now(); save(); }
  clearInterval(timer);
  $("r-time").classList.remove("low");
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const tick = () => {
    const s = Math.max(0, Math.floor((Date.now() - live.askedAt) / 1000));
    if (!live.limit) { $("r-time").textContent = mmss(s); return; }
    const left = Math.max(0, live.limit - s);
    $("r-time").textContent = `${mmss(left)} left`;
    $("r-time").classList.toggle("low", left <= 15);
    if (left > 0 || busy) return;
    clearInterval(timer);
    give($("a").value.trim()); // time's up: hand in whatever is written
  };
  timer = setInterval(tick, 1000); tick();
  if (matchMedia("(hover: hover)").matches) $("a").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function count() {
  const n = $("a").value.length;
  $("r-len").textContent = `${n} / 3000`;
  $("send").disabled = busy || !$("a").value.trim();
}
$("a").addEventListener("input", () => { count(); live.draft = $("a").value; save(); });

function setBusy(on) {
  busy = on;
  $("stage").classList.toggle("busy", on);
  $("a").readOnly = on; $("skip").disabled = on; $("leave").disabled = on; $("mic").disabled = on;
  $("send").textContent = on ? "The interviewer is taking notes…" : "Give answer";
  count();
}

async function give(text) {
  if (busy || !live) return;
  micOff();
  setBusy(true); say("room-msg", "");
  try {
    const next = await api({ action: "answer", id: live.id, step: live.step, answer: text, earlier: live.answers.slice(0, live.step).map((x) => x || ""), spoken: !!live.speech?.[live.step] });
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
$("ans").addEventListener("submit", (e) => { e.preventDefault(); const t = $("a").value.trim(); if (t) give(t); });
$("skip").addEventListener("click", () => give(""));
$("leave").addEventListener("click", () => {
  micOff();
  if (!confirm("Leave this interview? You won't get a score.")) return;
  clearInterval(timer); clearInterval(typing);
  live = null; save(); show("lobby"); status();
});

// ---------- Report ----------
function finish(r) {
  clearInterval(timer); clearInterval(typing); setBusy(false);
  const said = addUp(live.speech || []);
  live = { id: live.id, report: r, answers: live.answers, firm: live.firm, speech: said.words ? said : undefined };
  save();
  drawReport();
}

function drawReport() {
  const r = live.report;
  brand();
  const d = r.decision;
  $("rep-decision").hidden = !d;
  if (d) {
    $("rep-decision").style.setProperty("--d", d.offer ? "var(--accent)" : d.close ? "#d98f1f" : "var(--down)");
    $("rep-decision").innerHTML = `<h2><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="${d.offer ? "m7.500 12.300 3 3 6-6.300" : d.close ? "M7.500 12h9" : "m8.500 8.500 7 7m0-7-7 7"}"/></svg>${esc(d.title)}</h2><p>${esc(d.text)}</p>
      ${d.best || d.worst ? `<dl>${d.best ? `<dt>Helped you most</dt><dd>${esc(d.best)}</dd>` : ""}${d.worst ? `<dt>${d.offer ? "Weakest answer" : "Held you back most"}</dt><dd>${esc(d.worst)}</dd>` : ""}</dl>` : ""}
      <p class="note">This is for practice, marked by an AI. We aren't connected to ${esc(firmName(live.firm))}. Real firms also look at your CV, other rounds and who else applied.</p>`;
  }
  drawSave();
  const C = 2 * Math.PI * 52;
  $("rep-total").innerHTML = `<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--border)" stroke-width="9"/><circle cx="60" cy="60" r="52" fill="none" stroke="${colour(r.score)}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(C * r.score) / 100} ${C}"/></svg><div><b>${r.score}</b><small>out of 100</small></div></div>
    <div><p>${esc(r.verdict)}</p><span>${esc(r.level)} level</span></div>`;
  $("rep-topics").hidden = r.topics.length < 2;
  $("rep-topics").innerHTML = `<h2>Score by topic</h2>` + r.topics.map((t) => `<div class="tb" style="--w:${t.score}%;--c:${colour(t.score)}"><span>${esc(t.topic)}</span><b>${t.score}</b><i></i></div>`).join("");
  $("rep-speech").hidden = !live.speech;
  if (live.speech) {
    $("rep-speech").innerHTML = `<h2>How you spoke</h2><dl class="sp">${tips(live.speech).map(([h, t]) => `<dt>${esc(h)}</dt><dd>${esc(t)}</dd>`).join("")}</dl><p class="note">These are only tips and don't change your score. Browsers tidy up speech, so we can miss some "um"s and stutters.</p>`;
  }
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
// ---------- Saved interviews (signed-in people only) ----------
const day = (ms) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function drawSave() {
  const on = !!live?.report;
  $("save").hidden = !on || !signedIn || !!live.savedAt || !live.id;
  $("save-in").hidden = !on || signedIn !== false || !!live.savedAt || !live.id;
  say("save-ok", on && live.savedAt ? `Saved to your account. Interview from ${day(live.savedAt)}.` : "");
  if (on && live.saveNext && signedIn) { delete live.saveNext; save(); saveInterview(); } // they signed in to save it
}

async function saveInterview() {
  const mine = live;
  if (!mine?.report || mine.savedAt) return;
  say("save-msg", ""); $("save").disabled = true; $("save").textContent = "Saving…";
  try {
    const s = await api({ id: mine.id, answers: mine.report.items.map((_, i) => mine.answers[i] || ""), speech: mine.speech }, "/api/interviews");
    mine.savedAt = s.createdAt;
    if (live === mine) save();
    loadSaved();
  } catch (e) { if (live === mine) say("save-msg", e.message); }
  $("save").disabled = false; $("save").textContent = "Save this interview";
  drawSave();
}
$("save").addEventListener("click", saveInterview);
$("save-in").addEventListener("click", () => { live.saveNext = true; save(); });

async function loadSaved() {
  let list;
  try { list = (await api(null, "/api/interviews")).interviews; } catch { return; } // the rest of the page still works
  $("saved").hidden = !list.length;
  $("saved-n").textContent = list.length;
  $("saved-list").innerHTML = list.map((x) => `<li><button type="button" class="open" data-open="${esc(x.id)}"><i class="pt" style="font-style:normal;--c:${colour(x.score)}">${x.score}</i><span><b>${esc(firmName(x.firm))}</b><small>${day(x.createdAt)}, ${esc(x.level)}, ${x.offer ? "offer" : "no offer"}</small></span></button><button type="button" class="plain" data-del="${esc(x.id)}" aria-label="Delete the interview from ${day(x.createdAt)}">Delete</button></li>`).join("");
}
$("saved-list").addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b || busy) return;
  const { open, del } = b.dataset;
  if (del && !confirm("Delete this saved interview? You can't get it back.")) return;
  say("saved-msg", ""); b.disabled = true;
  try {
    const url = `/api/interviews/${encodeURIComponent(open || del)}`;
    if (del) { await api({}, url, "DELETE"); await loadSaved(); }
    else {
      const x = await api(null, url);
      if (live) return; // an interview started while this was loading
      live = { id: open, report: x.report, answers: x.answers, firm: x.firm, speech: x.speech, savedAt: x.createdAt };
      save(); drawReport();
    }
  } catch (err) { say("saved-msg", err.message); }
  finally { b.disabled = false; }
});

$("again").addEventListener("click", () => { live = null; save(); show("lobby"); status(); });

// ---------- Start: carry on after a refresh ----------
try { live = JSON.parse(sessionStorage.getItem(KEEP)); } catch { live = null; }
if (live?.report) drawReport();
else if (live?.id) enter();
status();
