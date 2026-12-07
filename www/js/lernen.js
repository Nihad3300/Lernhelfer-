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
      box.append(el("h3", {}, "Geschafft!"),
        el("p", {}, known + " auf Anhieb gewusst" + (missed.size ? ", " + plural(missed.size, "Karte kommt", "Karten kommen") + " morgen wieder." : ".")),
        el("button", { onclick: onDone || closeLearn }, "Fertig"));
      return;
    }
    const { c, t, s } = queue[0];
    box.append(el("p", { class: "hint" }, s.name + " · " + t.name + " · noch " + queue.length));
    box.append(el("button", { class: "fc" + (flip ? " back" : ""), style: "--tab:" + tabColor(s), onclick: () => { flip = !flip; draw(); } },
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
}
function tmReset() { clearInterval(tmTick); tm = { phase: "focus", left: FOCUS_MIN * 60000, endAt: null }; cancelTimerNote(); drawTimer(); }
$("#tmStart").addEventListener("click", tmStartStop);
$("#tmReset").addEventListener("click", tmReset);
