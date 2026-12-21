// Grundlagen: Daten laden und speichern, Hilfsfunktionen, Datum, Hinweis-Leiste

const KEY = "lernhelfer-v1";
let state = { subjects: [] };
let cur = null;
let pendingDel = null;
let topicIdx = 0;
let calm = false;   // true: neu zeichnen ohne Einflug-Animation
let isOpen = false; // ist gerade ein Fach geöffnet (statt der Fächer-Übersicht)?
let topicsOpen = true;

const $ = s => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 9);
const plural = (n, one, many) => n + " " + (n === 1 ? one : many);
let saveWarned = false;
function save() {
  state.savedAt = Date.now();
  const json = JSON.stringify(state);
  storeNative(json); // zusätzlich sicher im Handy speichern (speicher.js)
  try { localStorage.setItem(KEY, json); saveWarned = false; }
  catch (e) {
    // Nur einmal warnen, sonst kommt die Meldung bei jedem Tastendruck.
    if (!saveWarned) { saveWarned = true; toast("Speichern hat nicht geklappt. Vielleicht ist der Speicher des Geräts voll."); }
  }
}
function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in (props || {})) {
    if (k === "class") e.className = props[k];
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), props[k]);
    else e.setAttribute(k, props[k]);
  }
  kids.forEach(x => e.append(x));
  return e;
}
const subj = () => state.subjects.find(s => s.id === cur);

// Jedes Fach merkt sich seine Farbe. Ältere Daten bekommen die Farbe, die sie bisher hatten.
const COLORS = ["#ff7a59", "#3dbb8e", "#4c8dff", "#c26bff", "#ffb020", "#ef5b9c"];
function tabColor(s) { return s.color || COLORS[0]; }

// Übernimmt geladene Daten als aktuellen Stand und ergänzt fehlende Felder (auch für ältere Daten).
function useData(d) {
  state = d && typeof d === "object" && Array.isArray(d.subjects) ? d : { subjects: [] };
  state.subjects = state.subjects.filter(s => s && typeof s === "object");
  state.subjects.forEach((s, i) => {
    if (!s.id) s.id = uid();
    if (!s.color) s.color = COLORS[i % COLORS.length];
    s.topics = Array.isArray(s.topics) ? s.topics.filter(t => t && typeof t === "object") : [];
    if (!Array.isArray(s.results)) s.results = [];   // Quiz-, Test- und Abfrage-Ergebnisse
    if (!Array.isArray(s.wrong)) s.wrong = [];       // falsch beantwortete Quizfragen zum Üben
    s.topics.forEach(t => { if (!Array.isArray(t.cards)) t.cards = []; });
  });
  if (!Array.isArray(state.notes)) state.notes = [];
  if (!Array.isArray(state.events)) state.events = [];
  if (!Array.isArray(state.days)) state.days = [];   // Tage, an denen gelernt wurde (für die Lernserie)
  if (!state.focus || typeof state.focus !== "object") state.focus = {}; // Lernminuten pro Tag
  if (!state.reviews || typeof state.reviews !== "object") state.reviews = {}; // wiederholte Karten pro Tag
  state.settings = Object.assign({ theme: "auto", remind: false, goal: 25 }, state.settings);
  cur = state.subjects[0] ? state.subjects[0].id : null;
  topicIdx = 0;
}
let loaded = null;
try { const raw = localStorage.getItem(KEY); if (raw) loaded = JSON.parse(raw); } catch (e) {}
useData(loaded);

function nextColor() {
  const used = state.subjects.map(s => s.color);
  return COLORS.find(c => !used.includes(c)) || COLORS[state.subjects.length % COLORS.length];
}

// Kleine Leiste unten für Hinweise, optional mit Knopf (z. B. „Rückgängig“).
let toastTimer = null;
function hideToast() { const u = $("#undo"); if (u) u.hidden = true; }
function toast(msg, btnLabel, onBtn, ms) {
  let u = $("#undo");
  if (!u) { u = el("div", { id: "undo", role: "status" }); document.body.append(u); }
  u.replaceChildren(el("span", {}, msg));
  if (btnLabel) u.append(el("button", { onclick: () => { clearTimeout(toastTimer); hideToast(); onBtn(); } }, btnLabel));
  u.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, ms || 5000);
}
function offerUndo(msg, restore) { toast(msg, "Rückgängig", () => { restore(); save(); }); }

const pad = n => String(n).padStart(2, "0");
const iso = (y, m, d) => y + "-" + pad(m + 1) + "-" + pad(d);
const fromIso = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const todayIso = () => { const t = new Date(); return iso(t.getFullYear(), t.getMonth(), t.getDate()); };
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const fmtDate = s => fromIso(s).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
const shortDate = s => fromIso(s).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" });

// ---------- Hilfsfunktionen ----------
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function addDays(s, n) { const d = fromIso(s); d.setDate(d.getDate() + n); return iso(d.getFullYear(), d.getMonth(), d.getDate()); }
function daysUntil(s) { return Math.round((fromIso(s) - fromIso(todayIso())) / 864e5); }
