// Lernen: Karteikarten mit Wiederholung, Fortschritt, Lernplan, Lernserie, Timer

// ---------- Lernansicht (eigene Seite ohne Reiter, mit „Zurück“) ----------
let lastTab = "home";
function openLearn(title, sub) {
  $("#learnTitle").textContent = title;
  $("#learnSub").textContent = sub || "";
  go("learn");
}
function closeLearn() { go(lastTab); }
$("#learnBack").addEventListener("click", closeLearn);

// ---------- Karteikarten mit Wiederholung in Abständen ----------
// Jede Karte hat eine Stufe. „Wusste ich“ hebt sie an, „Nochmal“ setzt sie auf 0 zurück.
const INTERVALS = [0, 1, 3, 7, 14, 30, 60]; // Tage bis zur nächsten Wiederholung je Stufe
const SURE_LVL = 3;                          // ab dieser Stufe gilt eine Karte als sicher
const newCard = (q, a) => ({ id: uid(), q, a, lvl: 0, due: todayIso() });
const isDue = c => c.due <= todayIso();
function allCards() { const r = []; state.subjects.forEach(s => s.topics.forEach(t => t.cards.forEach(c => r.push({ c, t, s })))); return r; }
function grade(c, ok) {
  c.lvl = ok ? Math.min(c.lvl + 1, INTERVALS.length - 1) : 0;
  c.rev = (c.rev || 0) + 1;
  c.due = addDays(todayIso(), ok ? INTERVALS[c.lvl] : 1);
  const t = todayIso(); state.reviews[t] = (state.reviews[t] || 0) + 1;
  logActivity(); save();
}
// Karten in ein Fach übernehmen. Jede Karte landet beim passenden Thema, Doppelte werden übersprungen.
function saveCards(s, scope, cards) {
  let n = 0;
  cards.forEach(x => {
    const byName = x.t && s.topics.find(t => t.name.toLowerCase() === String(x.t).trim().toLowerCase());
    const t = byName || s.topics.find(t => t.id === scope) || s.topics.find(t => (t.text || "").trim()) || s.topics[0];
    if (!t || t.cards.some(c => c.q === x.q)) return;
    t.cards.push(newCard(String(x.q).slice(0, 300), String(x.a).slice(0, 600)));
    n++;
  });
  save();
  return n;
}
function startReview(items, title, onDone) {
  const queue = shuffle(items.slice());
  const missed = new Set();
  let known = 0, flip = false;
  openLearn(title, plural(queue.length, "Karte", "Karten"));
  const box = $("#learnBox");
  function draw() {
    box.replaceChildren();
    if (!queue.length) {
      if (queue.length === 0 && known) confetti();
      box.append(el("h3", { class: "pop" }, "Geschafft! 🎉"),
        el("p", {}, known + " auf Anhieb gewusst" + (missed.size ? ", " + plural(missed.size, "Karte kommt", "Karten kommen") + " morgen wieder." : ".")),
        el("button", { onclick: onDone || closeLearn }, "Fertig"));
      return;
    }
    const { c, t, s } = queue[0];
    box.append(el("p", { class: "hint" }, s.name + " · " + t.name + " · noch " + queue.length));
    box.append(el("button", { class: "fc" + (flip ? " back turn" : " enter"), style: "--tab:" + tabColor(s), onclick: () => { flip = !flip; draw(); } },
      el("small", {}, flip ? "Antwort" : "Frage, tippen zum Umdrehen"), flip ? c.a : c.q));
    if (flip) box.append(el("div", { class: "row nav" },
      el("button", { class: "ghost warn", onclick: () => {
        if (!missed.has(c)) { grade(c, false); missed.add(c); }
        queue.push(queue.shift()); flip = false; draw();
      } }, "Nochmal"),
      el("button", { onclick: () => {
        if (!missed.has(c)) { grade(c, true); known++; }
        queue.shift(); flip = false; draw();
      } }, "Wusste ich")));
  }
  draw();
}
const fmtDue = c => isDue(c) ? "heute fällig" : "wieder am " + shortDate(c.due);
function manageCards(s, t) {
  openLearn("Karteikarten", s.name + " · " + t.name);
  const box = $("#learnBox");
  box.style.setProperty("--tab", tabColor(s));
  function draw() {
    box.replaceChildren();
    const due = t.cards.filter(isDue);
    const learn = el("button", { onclick: () => startReview(due.map(c => ({ c, t, s })), t.name, () => manageCards(s, t)) },
      due.length ? "Lernen (" + due.length + " fällig)" : "Heute nichts fällig");
    if (!due.length) learn.disabled = true;
    const row = el("div", { class: "row" }, learn);
    if (t.cards.length && !due.length) row.append(el("button", { class: "ghost", onclick: () => startReview(t.cards.map(c => ({ c, t, s })), t.name, () => manageCards(s, t)) }, "Trotzdem alle üben"));
    box.append(row);

    const q = el("input", { placeholder: "Vorderseite: Frage oder Begriff", "aria-label": "Vorderseite der neuen Karte", maxlength: "300" });
    const a = el("input", { placeholder: "Rückseite: Antwort", "aria-label": "Rückseite der neuen Karte", maxlength: "600" });
    const add = () => {
      if (!q.value.trim() || !a.value.trim()) { (q.value.trim() ? a : q).focus(); return; }
      t.cards.unshift(newCard(q.value.trim(), a.value.trim())); save(); draw();
      setTimeout(() => { const f = box.querySelector(".newcard input"); if (f) f.focus(); }, 0);
    };
    a.addEventListener("keydown", e => { if (e.key === "Enter") add(); });
    q.addEventListener("keydown", e => { if (e.key === "Enter") a.focus(); });
    box.append(el("h2", {}, "Neue Karte"), el("div", { class: "newcard" }, q, a, el("button", { onclick: add }, "Karte hinzufügen")));

    box.append(el("h2", {}, "Alle Karten (" + t.cards.length + ")"));
    if (!t.cards.length) box.append(el("div", { class: "empty" }, "Noch keine Karten. Schreib oben eine oder lass dir in der Lernhilfe welche von der KI machen."));
    t.cards.forEach((c, i) => {
      const fq = el("input", { "aria-label": "Vorderseite", maxlength: "300" }); fq.value = c.q;
      const fa = el("input", { "aria-label": "Rückseite", maxlength: "600" }); fa.value = c.a;
      fq.addEventListener("input", () => { c.q = fq.value; save(); });
      fa.addEventListener("input", () => { c.a = fa.value; save(); });
      box.append(el("div", { class: "crd" }, fq, fa, el("div", { class: "row" },
        el("small", {}, (c.lvl >= SURE_LVL ? "sicher · " : "Stufe " + c.lvl + " · ") + fmtDue(c)),
        el("button", { class: "ghost", "aria-label": "Karte löschen", onclick: () => {
          t.cards.splice(i, 1); save(); draw();
          offerUndo("Karte gelöscht", () => { t.cards.splice(Math.min(i, t.cards.length), 0, c); draw(); });
        } }, "Löschen"))));
    });
  }
  draw();
}

// ---------- Fortschritt und falsche Fragen ----------
// answers: [{ t: Themenname, pts, max }] – damit zählt ein Quiz über das ganze Fach auch für die einzelnen Themen
function record(ctx, score, total, answers) {
  const res = ctx.s.results, ts = Date.now();
  res.push({ ts, scope: ctx.scope, kind: ctx.kind, score, total });
  if (ctx.scope === "all" && answers) {
    const per = {};
    answers.forEach(a => {
      const t = a.t && ctx.s.topics.find(x => x.name.toLowerCase() === String(a.t).trim().toLowerCase());
      if (!t) return;
      per[t.id] = per[t.id] || { score: 0, total: 0 };
      per[t.id].score += a.pts; per[t.id].total += a.max;
    });
    Object.keys(per).forEach(id => res.push({ ts, scope: id, kind: ctx.kind, score: per[id].score, total: per[id].total }));
  }
  while (res.length > 80) res.shift();
  logActivity(); save();
}
function topicStats(s, t) {
  const r = s.results.slice().reverse().find(x => x.scope === t.id);
  const pct = r ? Math.round(r.score / r.total * 100) : null;
  const sure = t.cards.filter(c => c.lvl >= SURE_LVL).length;
  const due = t.cards.filter(isDue).length;
  // Für die Ampel zählt das letzte Ergebnis, sonst der Anteil sicherer Karten
  const val = pct != null ? pct : t.cards.some(c => c.rev) ? Math.round(sure / t.cards.length * 100) : null;
  const parts = [];
  if (pct != null) parts.push("Zuletzt " + pct + " % richtig");
  if (t.cards.length) parts.push(sure + " von " + plural(t.cards.length, "Karte", "Karten") + " sicher");
  return { pct, sure, due, val, text: parts.join(" · ") || "Noch nicht geübt" };
}
const ampel = v => v == null ? "var(--line)" : v >= 80 ? "var(--ok)" : v >= 50 ? "var(--hl)" : "var(--err)";
function addWrong(s, scope, q) {
  s.wrong = s.wrong.filter(w => w.q !== q.q);
  s.wrong.push({ q: q.q, o: q.o, c: q.c, e: q.e || "", t: q.t || "", scope });
  if (s.wrong.length > 60) s.wrong.shift();
}
function removeWrong(s, q) { s.wrong = s.wrong.filter(w => w.q !== q.q); }
function wrongFor(s, scope) {
  if (scope === "all") return s.wrong;
  const t = s.topics.find(x => x.id === scope);
  return s.wrong.filter(w => w.scope === scope || (t && w.t && w.t.toLowerCase() === t.name.toLowerCase()));
}
function refreshWrongBtn() {
  const s = subj(), b = $("#bWrong");
  const n = s ? wrongFor(s, $("#scope").value).length : 0;
  b.hidden = !n;
  b.textContent = "Falsche Fragen üben (" + n + ")";
}

// ---------- Lernplan bis zur Klassenarbeit ----------
// Die gewählten Themen werden reihum auf die Tage vor dem Termin verteilt, am letzten Tag wird alles wiederholt.
function planItems() {
  return state.events
    .filter(e => e.subjectId && daysUntil(e.date) >= 1 && daysUntil(e.date) <= 14)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(e => {
      const s = state.subjects.find(x => x.id === e.subjectId);
      if (!s) return null;
      const ids = e.topicIds && e.topicIds.length ? e.topicIds : s.topics.map(t => t.id);
      const tops = ids.map(id => s.topics.find(t => t.id === id)).filter(Boolean);
      const d = daysUntil(e.date);
      const topic = d === 1 || !tops.length ? null : tops[(d - 2) % tops.length];
      return { e, s, d, topic };
    }).filter(Boolean);
}

// ---------- Lernserie und Lerntimer ----------
function logActivity() {
  const t = todayIso();
  if (!state.days.includes(t)) { state.days.push(t); if (state.days.length > 400) state.days.shift(); }
}
function streak() {
  let d = todayIso(), n = 0;
  if (!state.days.includes(d)) d = addDays(d, -1); // heute noch nicht gelernt: Serie zählt bis gestern
  while (state.days.includes(d)) { n++; d = addDays(d, -1); }
  return n;
}
const FOCUS_MIN = 25, BREAK_MIN = 5;
let tm = { phase: "focus", left: FOCUS_MIN * 60000, endAt: null }, tmTick = null;
const tmFull = () => (tm.phase === "focus" ? FOCUS_MIN : BREAK_MIN) * 60000;
const tmRemaining = () => tm.endAt ? Math.max(0, tm.endAt - Date.now()) : tm.left;
function drawTimer() {
  const sec = Math.ceil(tmRemaining() / 1000);
  $("#tmClock").textContent = pad(Math.floor(sec / 60)) + ":" + pad(sec % 60);
  $("#tmLabel").textContent = tm.phase === "focus" ? "Konzentriert lernen" : "Pause";
  $("#tmStart").textContent = tm.endAt ? "Anhalten" : tm.left < tmFull() ? "Weiter" : tm.phase === "focus" ? "Start" : "Pause starten";
  $("#timer").classList.toggle("brk", tm.phase === "break");
  const min = state.focus[todayIso()] || 0;
  $("#tmToday").textContent = min ? "Heute schon " + min + " Minuten gelernt." : FOCUS_MIN + " Minuten lernen, dann " + BREAK_MIN + " Minuten Pause.";
}
function tmStartStop() {
  if (tm.endAt) { tm.left = tmRemaining(); tm.endAt = null; clearInterval(tmTick); cancelTimerNote(); }
  else { tm.endAt = Date.now() + tm.left; clearInterval(tmTick); tmTick = setInterval(tmCheck, 1000); scheduleTimerNote(); }
  drawTimer();
}
function tmCheck() {
  if (tmRemaining() > 0) { drawTimer(); return; }
  clearInterval(tmTick); tm.endAt = null;
  if (tm.phase === "focus") {
    const t = todayIso();
    state.focus[t] = (state.focus[t] || 0) + FOCUS_MIN;
    logActivity(); save();
    tm = { phase: "break", left: BREAK_MIN * 60000, endAt: null };
    toast(FOCUS_MIN + " Minuten geschafft! Zeit für eine Pause.", "Pause starten", tmStartStop, 20000);
  } else {
    tm = { phase: "focus", left: FOCUS_MIN * 60000, endAt: null };
    toast("Die Pause ist vorbei.", "Weiterlernen", tmStartStop, 20000);
  }
  try { if (navigator.vibrate) navigator.vibrate(300); } catch (e) {}
  drawTimer();
  if (!$("#v-home").hidden) renderHome();
  if (!$("#v-time").hidden) renderTime();
}
function tmReset() { clearInterval(tmTick); tm = { phase: "focus", left: FOCUS_MIN * 60000, endAt: null }; cancelTimerNote(); drawTimer(); }
$("#tmStart").addEventListener("click", tmStartStop);
$("#tmReset").addEventListener("click", tmReset);

// ---------- Lernzeit-Seite: Tagesziel und Woche ----------
function goalBar(min) {
  const g = state.settings.goal || 25, p = Math.min(100, Math.round(min / g * 100));
  return el("div", {}, el("strong", {}, min + " von " + g + " Minuten"), p >= 100 ? " · Ziel geschafft!" : "",
    el("div", { class: "bar", style: "--c:" + (p >= 100 ? "var(--ok)" : "var(--ac)") }, el("i", { style: "width:" + p + "%" })));
}
function renderTime() {
  drawTimer();
  $("#goalBox").replaceChildren(goalBar(state.focus[todayIso()] || 0));
  const days = [], wd = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  for (let i = 6; i >= 0; i--) days.push(addDays(todayIso(), -i));
  const max = Math.max(state.settings.goal || 25, ...days.map(d => state.focus[d] || 0));
  $("#week").replaceChildren(...days.map((d, i) => {
    const m = state.focus[d] || 0;
    return el("div", { class: i === 6 ? "td" : "" }, el("b", {}, m ? String(m) : ""), el("i", { style: "height:" + Math.round(m / max * 100) + "%" }), wd[fromIso(d).getDay()]);
  }));
}

// ---------- Fächer-Übersicht: Statistik, Kreisdiagramm, Tagesübersicht ----------
const ICONS = {
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  cards: '<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-4 5-4 7-1-1-2-2-2-4-2 2-3 5-3 9 0 4 3 7 7 7z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  spark: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><path d="M12 17.5h.01"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7M9 8h3"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
};
function ico(n, size) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", size || 22); s.setAttribute("height", size || 22);
  s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2.2");
  s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true");
  s.innerHTML = ICONS[n];
  return s;
}
function renderDash() {
  const cards = allCards().map(x => x.c), nt = state.subjects.reduce((a, s) => a + s.topics.length, 0), st = streak();
  // Ordner-Karten: zwei Farben pro Karte für den Verlauf
  let n = 0;
  const kpi = (icon, c1, c2, label, value) => el("div", { class: "kpi" + (calm ? "" : " pop"), style: "--i:" + (n++ + state.subjects.length + 1) + ";--c1:" + c1 + ";--c2:" + c2 },
    el("span", { class: "ic" }, ico(icon, 18)), el("small", {}, label), el("b", {}, value));
  const min = Object.values(state.focus).reduce((a, m) => a + m, 0);
  $("#dash").replaceChildren(
    kpi("clock", "#d3a2f7", "#a463e6", "Lernzeit", min >= 60 ? Math.floor(min / 60) + " h " + (min % 60) + " min" : min + " min"),
    kpi("flame", "#f9c58b", "#e8894a", "Lernserie", plural(st, "Tag", "Tage")),
    kpi("book", "#a5d0f7", "#5d9fe6", "Themen", plural(nt, "Thema", "Themen")),
    kpi("cards", "#f5a8e2", "#d45cbc", "Karteikarten", plural(cards.length, "Karte", "Karten")));

  // Kreisdiagramm: sichere Karten, Karten in Arbeit, neue Karten
  const sure = cards.filter(c => c.lvl >= SURE_LVL).length;
  const work = cards.filter(c => c.lvl < SURE_LVL && (c.rev || c.lvl > 0)).length;
  const neu = cards.length - sure - work;
  const pc = n => cards.length ? n / cards.length * 100 : 0;
  const leg = (c, t, n) => el("li", { style: "--c:" + c }, el("i"), t, el("b", {}, String(n)));
  $("#ringBox").replaceChildren(
    el("div", { class: "ring", role: "img", "aria-label": Math.round(pc(sure)) + " Prozent der Karten sicher", style: "--a:" + pc(sure) + ";--b:" + (pc(sure) + pc(work)) },
      el("span", {}, Math.round(pc(sure)) + " %")),
    el("ul", { class: "leg" }, leg("var(--ok)", "Sicher", sure), leg("var(--hl)", "Am Lernen", work), leg("var(--line)", "Neu", neu)));

  // Tagesübersicht: Lernziel, fällige Karten, heute wiederholt, nächster Termin
  const t = todayIso(), due = cards.filter(isDue).length, next = upcoming()[0];
  const row = (icon, c, ...kids) => el("div", { class: "drow", style: "--c:" + c }, el("span", { class: "ic" }, ico(icon, 18)), el("div", {}, ...kids));
  $("#dayBox").replaceChildren(
    row("clock", "var(--ac)", el("small", {}, "Lernziel"), goalBar(state.focus[t] || 0)),
    row("bolt", "#e8a400", due ? due + (due === 1 ? " Karte fällig" : " Karten fällig") : "Keine Karte fällig", el("small", {}, (state.reviews[t] || 0) + " heute wiederholt")),
    row("flag", "#ff6a3d", next ? next.title : "Kein Termin geplant", el("small", {}, next ? shortDate(next.date) + (daysUntil(next.date) > 0 ? ", in " + plural(daysUntil(next.date), "Tag", "Tagen") : ", heute") : "Trag Arbeiten im Kalender ein")));
}

// ---------- Lern-Kacheln in der Fach-Ansicht ----------
document.querySelectorAll(".tile[data-ic]").forEach(b => b.prepend(el("span", { class: "ic" }, ico(b.dataset.ic, 20))));
function refreshTiles() {
  const s = subj(), t = s && s.topics[topicIdx];
  const info = $("#bLearnInfo");
  if (!t) { info.textContent = ""; return; }
  const due = t.cards.filter(isDue).length;
  info.textContent = !t.cards.length ? "noch keine" : due ? due + " fällig" : plural(t.cards.length, "Karte", "Karten");
}
$("#bLearn").addEventListener("click", () => {
  const s = subj(), t = s && s.topics[topicIdx];
  if (t) manageCards(s, t);
});
