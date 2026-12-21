// Startseite, Navigation, Suche, Einstellungen

function go(t) {
  $("#v-home").hidden = t !== "home";
  $("#v-fach").hidden = t !== "fach";
  $("#v-notes").hidden = t !== "notes";
  $("#v-cal").hidden = t !== "cal";
  $("#v-learn").hidden = t !== "learn";
  if (t !== "learn") {
    lastTab = t;
    document.querySelectorAll("#tabbar button").forEach(b => b.classList.toggle("on", b.dataset.t === t));
  }
  if (t === "home") renderHome();
  if (t === "fach") render();
  if (t === "notes") renderNotes();
  if (t === "cal") renderCal();
  window.scrollTo(0, 0);
}
function greet() { const h = new Date().getHours(); return h < 11 ? "Guten Morgen" : h < 18 ? "Guten Tag" : "Guten Abend"; }
function stamp(n) { return "Zuletzt geändert: " + new Date(n.ts || Date.now()).toLocaleDateString("de-DE"); }
function openSubject(id, topic) {
  cur = id; isOpen = true; topicIdx = topic || 0; topicsOpen = true; pendingDel = null; scopeAll = false;
  $("#subjectView").classList.remove("shut");
  go("fach");
}
function renderHome() {
  $("#hello").textContent = greet() + "!";
  renderHero();
  const nt = state.subjects.reduce((a, s) => a + s.topics.length, 0);
  const cards = allCards(), st = streak();
  $("#stats").replaceChildren(
    el("span", { class: "stat" }, plural(state.subjects.length, "Fach", "Fächer")),
    el("span", { class: "stat" }, plural(nt, "Thema", "Themen")),
    el("span", { class: "stat" }, plural(cards.length, "Karte", "Karten")),
    el("span", { class: "stat" }, plural(state.notes.length, "Notiz", "Notizen")));
  if (st) $("#stats").prepend(el("span", { class: "stat", style: "background:var(--hl);color:var(--hlink);border-color:var(--hl)" }, st === 1 ? "1 Tag gelernt" : st + " Tage in Folge gelernt"));

  // Heute lernen: fällige Karten und Lernplan
  const td = $("#today"); td.replaceChildren();
  const due = cards.filter(x => isDue(x.c));
  if (due.length) td.append(el("button", { class: "sc", style: "--tab:var(--hl)", onclick: () => startReview(due, "Wiederholen") },
    due.length + (due.length === 1 ? " Karteikarte fällig" : " Karteikarten fällig"), el("small", {}, "Jetzt wiederholen")));
  planItems().forEach(p => td.append(el("button", { class: "sc", style: "--tab:" + tabColor(p.s), onclick: () => openSubject(p.s.id, p.topic ? p.s.topics.indexOf(p.topic) : 0) },
    p.e.title + (p.d === 1 ? " ist morgen" : " in " + p.d + " Tagen"),
    el("small", {}, p.topic ? "Heute: " + p.topic.name : "Heute: alles noch einmal durchgehen"))));
  if (!td.children.length) td.append(el("div", { class: "empty" }, cards.length
    ? "Für heute ist alles erledigt. Stark!"
    : "Lege bei einem Thema Karteikarten an. Fällige Karten und dein Lernplan erscheinen dann hier."));
  drawTimer();
  renderSettings();
  const he = $("#homeEvents"); he.replaceChildren();
  const up = upcoming();
  if (!up.length) he.append(el("div", { class: "empty" }, "Keine Termine in Sicht. Trage im Reiter „Kalender“ einen ein."));
  up.forEach(e => he.append(el("button", { class: "sc", style: "--tab:var(--ac)", onclick: () => showEvent(e) }, e.title, el("small", {}, shortDate(e.date) + (e.time ? ", " + e.time + " Uhr" : "")))));
  const c = $("#homeSubjects"); c.replaceChildren();
  if (!state.subjects.length) c.append(el("div", { class: "empty" }, "Noch kein Fach. Lege im Reiter „Fächer“ dein erstes an."));
  state.subjects.forEach(s => {
    const d = s.topics.reduce((a, t) => a + t.cards.filter(isDue).length, 0);
    c.append(el("button", { class: "sc", style: "--tab:" + tabColor(s), onclick: () => openSubject(s.id) }, s.name, el("small", {}, plural(s.topics.length, "Thema", "Themen") + (d ? " · " + d + " fällig" : ""))));
  });
  const n = $("#homeNotes"); n.replaceChildren();
  if (!state.notes.length) n.append(el("div", { class: "empty" }, "Noch keine Notiz."));
  sortedNotes().slice(0, 2).forEach(x => n.append(el("button", { class: "sc", style: "--tab:var(--hl)", onclick: () => { noteFilter = null; editingId = x.id; go("notes"); renderNotes(x.id); } }, (x.starred ? "★ " : "") + noteLine(x), el("small", {}, notePreview(x) || " "))));
}

$("#hNote").addEventListener("click", () => { noteFilter = null; newNote(); });

// ---------- Startbildschirm: Maskottchen, Schnellwahl, Frage an die KI ----------
// Kleine Pixelbilder: jede Zeile ist eine Pixelreihe, jeder Buchstabe eine Farbe, "." ist leer.
const PIX = { O: "#0f1b4d", Y: "#ffd23f", D: "#e8b400", W: "#fff", P: "#ff8a7a", R: "#ff4d2e", G: "#ffb020", B: "#2f4bff" };
function pixel(rows, size) {
  const w = rows[0].length, h = rows.length;
  let r = "";
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (PIX[c]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${PIX[c]}"/>`; }));
  return `<svg viewBox="0 0 ${w} ${h}" ${size ? `width="${Math.round(size * w / h)}" height="${size}"` : 'width="100%"'} aria-hidden="true">${r}</svg>`;
}
const MASCOT = [
  "....OOOOOOOO....",
  "...OYYYYYYYYO...",
  "..OYYYYYYYYYYO..",
  "..OYWWYYYYWWYO..",
  "..OYWOYYYYWOYO..",
  "..OYWOYYYYWOYO..",
  "..OYYYYYYYYYYO..",
  "..OPPYYOOYYPPO..",
  "..OYYYYYYYYYYO..",
  "..OYDDDDDDDDYO..",
  "..OYYYYYYYYYYO..",
  "..OYDDDDDDYYYO..",
  "...OYYYYYYYYO...",
  "....OOOOOOOO....",
  "....OO....OO....",
];
const FLAME = ["..R...", ".RR..R", ".RGR.R", "RRGGRR", "RGGGGR", "RGWWGR", ".RGGR."];
const BOLT = ["...BB", "..BB.", ".BBBB", "BBBB.", "..BB.", ".BB..", ".B..."];
$("#mascot").innerHTML = pixel(MASCOT);

function dueCards() { return allCards().filter(x => isDue(x.c)); }
function renderHero() {
  const st = streak(), due = dueCards();
  $("#pStreak").innerHTML = pixel(FLAME, 18) + "<b>" + st + "</b>";
  $("#pDue").innerHTML = pixel(BOLT, 18) + "<b>" + due.length + "</b>";
  $("#heroText").textContent = due.length
    ? (due.length === 1 ? "1 Karteikarte wartet auf dich." : due.length + " Karteikarten warten auf dich.")
    : state.subjects.length ? "Was lernen wir heute?" : "Leg dein erstes Fach an, dann geht's los.";
  $("#heroGo").textContent = due.length ? "Jetzt wiederholen" : state.subjects.length ? "Los geht's" : "Fach anlegen";
}
$("#heroGo").addEventListener("click", () => {
  const due = dueCards();
  if (due.length) startReview(due, "Wiederholen"); else go("fach");
});
[["Karteikarten", "var(--hl)", () => { const d = dueCards(); d.length ? startReview(d, "Wiederholen") : (toast("Gerade ist keine Karte fällig."), go("fach")); }],
 ["Quiz", "#ff8a7a", () => go("fach")],
 ["Notiz", "var(--ok)", () => { noteFilter = null; newNote(); }],
 ["Kalender", "var(--ac)", () => go("cal")],
 ["Lernzeit", "#ff7a45", () => $("#timer").scrollIntoView({ behavior: "smooth", block: "center" })]
].forEach(([t, c, f]) => $("#quick").append(el("button", { type: "button", style: "--c:" + c, onclick: f }, el("i"), t)));
$("#askbar").addEventListener("submit", e => {
  e.preventDefault();
  const q = $("#askIn").value.trim();
  $("#askIn").value = "";
  toggleChat(true);
  if (q) { $("#cq").value = q; chatSend(); }
});
document.querySelectorAll("#tabbar button").forEach(b => b.addEventListener("click", () => go(b.dataset.t)));

// ---------- Suche ----------
function doSearch() {
  const q = $("#search").value.trim().toLowerCase();
  const box = $("#searchRes");
  box.replaceChildren();
  $("#homeMain").hidden = !!q;
  if (!q) return;
  const has = x => String(x || "").toLowerCase().includes(q);
  const hits = [];
  state.subjects.forEach(s => {
    if (has(s.name)) hits.push(["Fach", s.name, () => openSubject(s.id)]);
    s.topics.forEach((t, i) => {
      if (has(t.name) || has(t.text)) hits.push(["Thema · " + s.name, t.name, () => openSubject(s.id, i)]);
      t.cards.forEach(c => { if (has(c.q) || has(c.a)) hits.push(["Karteikarte · " + t.name, c.q, () => manageCards(s, t)]); });
    });
  });
  state.notes.forEach(n => { if (has(n.title) || has(n.text)) hits.push(["Notiz", noteLine(n), () => { noteFilter = null; editingId = n.id; go("notes"); renderNotes(n.id); }]); });
  state.events.forEach(e => { if (has(e.title)) hits.push(["Termin · " + shortDate(e.date), e.title, () => showEvent(e)]); });
  if (!hits.length) box.append(el("div", { class: "empty" }, "Nichts gefunden."));
  hits.slice(0, 40).forEach(([kind, title, open]) => box.append(el("button", { class: "sres", onclick: () => { $("#search").value = ""; doSearch(); open(); } }, el("small", {}, kind), title)));
}
$("#search").addEventListener("input", doSearch);

// ---------- Einstellungen: Design und Erinnerungen ----------
function applyTheme() {
  const t = state.settings.theme;
  if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
}
function renderSettings() {
  const box = $("#settings");
  box.replaceChildren();
  const sel = el("select", { "aria-label": "Design" });
  [["auto", "Design: wie das Gerät"], ["light", "Design: hell"], ["dark", "Design: dunkel"]].forEach(([v, l]) => sel.append(el("option", { value: v }, l)));
  sel.value = state.settings.theme;
  sel.addEventListener("change", () => { state.settings.theme = sel.value; applyTheme(); save(); });
  box.append(sel);
  if (notifier()) {
    const cb = el("input", { type: "checkbox" });
    cb.checked = !!state.settings.remind;
    cb.addEventListener("change", () => setRemind(cb.checked));
    box.append(el("label", { class: "switch" }, cb, "Erinnerungen an Termine und Karteikarten"));
  } else {
    box.append(el("p", { class: "hint" }, "Erinnerungen an Termine und Karteikarten gibt es in der App auf dem Handy."));
  }
  // Sicherung, z. B. für ein neues Handy
  const file = el("input", { type: "file", accept: "application/json,.json", hidden: "" });
  file.addEventListener("change", () => { importData(file.files[0]); file.value = ""; });
  box.append(el("div", { class: "row" },
    el("button", { class: "ghost", onclick: exportData }, "Sicherung speichern"),
    el("button", { class: "ghost", onclick: () => file.click() }, "Sicherung laden"), file));
  box.append(el("p", { class: "hint" }, "Speichert alle Fächer, Karten, Notizen und Termine in einer Datei. Beim Laden wird der jetzige Stand ersetzt."));
}
