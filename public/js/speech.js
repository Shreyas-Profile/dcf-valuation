// Speaking answers in the mock interview room. The browser's own speech-to-text turns the voice into words:
// we never record or receive the sound. While someone talks we also note their speed, long pauses, filler
// words and repeated words, for tips in the report. None of that changes the score.
const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
export const canListen = !!Recognition;

const LONG_PAUSE = 4000;      // ms without a new word
const GIVE_UP = 45000;        // switch the microphone off after this long with nothing said
// "like" is often a normal word ("companies like Apple", "I'd like to"), so those uses aren't counted.
const LIKE_OK = new Set(["would", "i'd", "you'd", "we'd", "they'd", "look", "looks", "looked", "feel", "feels", "felt", "sound", "sounds", "something", "things", "companies", "businesses", "firms", "banks", "is", "what's", "more", "don't", "didn't", "really", "i", "you", "we", "people", "much", "seems", "seem", "costs", "events", "industries", "items"]);
const FILLERS = [["um", /\b(?:u+m+|e+rm+|h+mm+)\b/g], ["uh", /\b(?:u+h+|e+r+)\b/g], ["you know", /\byou know\b(?! (?:what|how|why|if|that|the|when|where|who))/g], ["basically", /\bbasically\b/g], ["literally", /\bliterally\b/g], ["I mean", /\bi mean\b/g], ["sort of", /\bsort of\b/g], ["kind of", /\bkind of\b/g]];
const REPEAT_OK = new Set(["that", "had", "very", "really", "so", "no", "bye"]);

const wordsIn = (text) => text.toLowerCase().replace(/[’]/g, "'").match(/[a-z0-9'%£$.]*[a-z0-9%]/g) || [];

export function countWords(text) {
  const words = wordsIn(text), low = ` ${words.join(" ")} `, fillers = {};
  for (const [name, re] of FILLERS) { const n = (low.match(re) || []).length; if (n) fillers[name] = n; }
  const like = words.filter((w, i) => w === "like" && !LIKE_OK.has(words[i - 1])).length;
  if (like) fillers.like = like;
  const repeats = words.filter((w, i) => i && w === words[i - 1] && /^[a-z']+$/.test(w) && !REPEAT_OK.has(w)).length;
  return { words: words.length, fillers, repeats };
}

// Adds up several goes at the microphone (or several answers) into one.
export function addUp(list) {
  const out = { ms: 0, words: 0, pauses: 0, longest: 0, repeats: 0, fillers: {} };
  for (const s of list) {
    if (!s) continue;
    for (const k of ["ms", "words", "pauses", "repeats"]) out[k] += s[k] || 0;
    out.longest = Math.max(out.longest, s.longest || 0);
    for (const [k, n] of Object.entries(s.fillers || {})) out.fillers[k] = (out.fillers[k] || 0) + n;
  }
  return out;
}

// Plain-English tips: [[heading, text]]
export function tips(s) {
  const times = (n) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
  const out = [];
  if (s.words >= 20 && s.ms >= 5000) {
    const wpm = Math.round(s.words / (s.ms / 60000));
    out.push(["Speed", `About ${wpm} words a minute. ${wpm > 180 ? "That's fast. Slow down a little so the interviewer can follow." : wpm < 100 ? "That's quite slow. Knowing your main points before you start can help." : "That's a comfortable speed to listen to."}`]);
  } else out.push(["Speed", "You didn't speak for long enough to measure this."]);
  const secs = Math.round(s.longest / 1000);
  out.push(["Long pauses", s.pauses ? `You stopped for more than ${LONG_PAUSE / 1000} seconds ${times(s.pauses)}. The longest was about ${secs} seconds. Taking a moment to think is fine: you can say "let me think about that".` : "None. You kept going well."]);
  const f = Object.entries(s.fillers).sort((a, b) => b[1] - a[1]);
  out.push(["Filler words", f.length ? `We heard ${f.slice(0, 4).map(([k, n]) => `"${k}" ${times(n)}`).join(", ")}. A short silence sounds more confident.` : "We didn't hear any."]);
  if (s.repeats) out.push(["Repeated words", `You said the same word twice in a row ${times(s.repeats)}.`]);
  return out;
}

const PROBLEMS = {
  "not-allowed": "Your browser blocked the microphone. Allow it for this site in your browser's settings, or type your answer.",
  "service-not-allowed": "Your browser doesn't allow speech-to-text here. Type your answer instead.",
  "audio-capture": "We couldn't find a microphone. Check it's plugged in, or type your answer.",
  network: "Your browser couldn't turn your speech into text. Check your connection, or type your answer.",
  "language-not-supported": "Your browser can't turn English speech into text. Type your answer instead.",
};

// listen({ onText(text), onEnd(stats, problem) }) → { stop() }
// onText gets everything said so far. stop() finishes straight away with what has been heard.
export function listen({ onText, onEnd, now = () => Date.now(), Engine = Recognition }) {
  // Chrome on Android repeats itself in continuous mode, so there we listen one sentence at a time.
  const oneByOne = /Android/i.test(globalThis.navigator?.userAgent || "");
  let done = false, kept = "", current = "", shown = "", rec = null, quick = 0;
  let first = 0, last = 0, pauses = 0, paused = 0, longest = 0;
  const began = now();

  const finish = (problem) => {
    if (done) return;
    done = true;
    clearInterval(check);
    try { rec?.abort(); } catch { /* already stopped */ }
    const text = `${kept} ${current}`.trim();
    onEnd({ ...countWords(text), ms: Math.max(0, last - first - paused), pauses, longest }, problem);
  };
  const check = setInterval(() => { if (now() - (last || began) > GIVE_UP) finish("The microphone switched off because we couldn't hear anything."); }, 1000);

  const start = () => {
    const r = rec = new Engine(), at = now();
    r.lang = "en-GB"; r.continuous = !oneByOne; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = (e) => {
      if (done || r !== rec) return;
      current = [...e.results].map((x) => x[0].transcript.trim()).filter(Boolean).join(" ");
      const text = `${kept} ${current}`.trim();
      if (text === shown) return;
      // Only a new word ends a pause, not the browser tidying up what it already heard
      if (wordsIn(text).length > wordsIn(shown).length) {
        const t = now(), gap = last ? t - last : 0;
        if (gap >= LONG_PAUSE) { pauses++; paused += gap; longest = Math.max(longest, gap); }
        first ||= t; last = t;
      }
      shown = text;
      onText(text);
    };
    r.onerror = (e) => { if (!done && r === rec && PROBLEMS[e.error]) finish(PROBLEMS[e.error]); };
    r.onend = () => {
      if (done || r !== rec) return;
      kept = `${kept} ${current}`.trim(); current = "";
      // Browsers stop listening after a silence. Carry on until the person presses stop.
      quick = now() - at < 400 ? quick + 1 : 0;
      if (quick > 4) return finish(PROBLEMS.network);
      setTimeout(() => { if (!done) start(); }, quick ? 250 : 0);
    };
    try { r.start(); } catch { finish(PROBLEMS.network); }
  };
  start();
  return { stop: () => finish() };
}
