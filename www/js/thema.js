// Ein Thema in drei Schritten lernen:
//   1. Blätter einfügen (Text oder Foto)
//   2. Lernen: Zusammenfassung lesen, Karteikarten, Quiz, Abfragen
//   3. Test
// Sobald Material da ist, erstellt die KI im Hintergrund Zusammenfassung, Karteikarten, Quiz und Test.
// Das Ergebnis liegt beim Thema unter t.gen = { src, sum, quiz, test }. src merkt sich, zu welchem Text es gehört.

const GEN_KINDS = [["sum", "Zusammenfassung"], ["cards", "Karteikarten"], ["quiz", "Quiz"], ["test", "Test"]];
const genState = {}; // pro Themen-ID: { sum: "busy" | "ok" | "err", ... }, nur solange die App offen ist
let editMat = false;  // Textfeld fürs Material aufgeklappt?

function textKey(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return s.length + ":" + h; }
const hasMat = t => (t.text || "").trim().length > 0;
const genFresh = t => !!t.gen && t.gen.src === textKey(t.text || "");
const isGenBusy = t => !!genState[t.id] && Object.values(genState[t.id]).includes("busy");
function topicMat(t) { return ("### Thema: " + t.name + "\n" + (t.text || "").trim()).slice(0, MAX_MATERIAL); }

// Neu zeichnen, ohne dass alle Kacheln wieder hereinfliegen
function quietRender() { calm = true; if (!$("#v-fach").hidden) render(); calm = false; }

async function autoGen(s, t) {
  if (!hasMat(t) || isGenBusy(t)) return;
  const sample = await getSample();
  if (!sample) { toast(NO_AI, null, null, 8000); return; }
  const src = textKey(t.text), mat = topicMat(t);
  const st = genState[t.id] = { sum: "busy", cards: "busy", quiz: "busy", test: "busy" };
  t.gen = { src }; save(); quietRender();
  const jobs = {
    sum: async () => { const r = await sample("Du bist ein geduldiger Lernhelfer für Schüler. Antworte auf Deutsch. Nutze nur das Material, erfinde nichts.\n\nFach: " + s.name + "\n\nMaterial:\n" + mat + "\n\nAufgabe: " + SUM_TASK, { cache: false }); t.gen.sum = r.text; },
    cards: async () => { const d = cleanGen("cards", await sample.json(genPrompt("cards", s, mat), { cache: false })); if (!d.length) throw new Error("leer"); saveCards(s, t.id, d.map(c => ({ q: c.q, a: c.a, t: t.name }))); },
    quiz: async () => { const d = cleanGen("quiz", await sample.json(genPrompt("quiz", s, mat), { cache: false })); if (!d.length) throw new Error("leer"); t.gen.quiz = d; },
    test: async () => { const d = cleanGen("test", await sample.json(genPrompt("test", s, mat), { cache: false })); if (!d.length) throw new Error("leer"); t.gen.test = d; },
  };
  await Promise.all(Object.keys(jobs).map(async k => {
    try { await jobs[k](); st[k] = "ok"; } catch (e) { st[k] = "err"; }
    save(); quietRender();
  }));
  const bad = Object.values(st).filter(v => v === "err").length;
  toast(bad ? "Ein Teil hat nicht geklappt. Tippe auf „Neu erstellen“." : "Dein Lernstoff für „" + t.name + "“ ist fertig!", null, null, 5000);
  if (!bad) confetti();
}

function stepDone(s, t) {
  const learned = t.cards.some(c => c.rev) || s.results.some(r => r.scope === t.id && r.kind !== "test");
  const tested = s.results.some(r => r.scope === t.id && r.kind === "test");
  return [hasMat(t), learned, tested];
}

function renderFlow(s, t) {
  const done = stepDone(s, t), st = genState[t.id] || {};
  // Fortschritt oben: 1 Material · 2 Lernen · 3 Test
  $("#steps").replaceChildren(...["Blätter", "Lernen", "Test"].map((n, i) =>
    el("li", { class: done[i] ? "done" : "" }, el("span", {}, done[i] ? "✓" : String(i + 1)), n)));

  // Schritt 1: Material
  const ta = el("textarea", { placeholder: "Text vom Arbeitsblatt hier einfügen. Mehrere Blätter einfach untereinander.", "aria-label": "Text zu " + t.name });
  ta.value = t.text || "";
  ta.addEventListener("input", () => { t.text = ta.value; save(); });
  // Fertig mit Einfügen (Feld verlassen): Lernstoff automatisch erstellen
  ta.addEventListener("change", () => { if (t.text.trim().length >= 80 && !genFresh(t)) autoGen(s, t); });
  const box1 = $("#st1");
  box1.replaceChildren(el("h3", {}, el("span", { class: "num" }, "1"), "Blätter einfügen"));
  if (hasMat(t) && !editMat) {
    const words = t.text.trim().split(/\s+/).length;
    box1.append(el("div", { class: "matok" }, el("span", { class: "ic" }, ico("check", 18)),
      el("div", {}, el("b", {}, "Material eingefügt"), el("small", {}, words + " Wörter")),
      el("button", { class: "ghost", onclick: () => { editMat = true; quietRender(); } }, "Blatt hinzufügen")));
  } else {
    box1.append(el("p", { class: "hint" }, "Füge alle Blätter ein, die du zu diesem Thema hast: Text einfügen oder ein Foto machen. Danach erstellt die KI deinen Lernstoff."),
      ta, el("div", { class: "row" }, photoBtn(t, ta, () => autoGen(s, t)),
        hasMat(t) ? el("button", { class: "ghost", onclick: () => { editMat = false; quietRender(); } }, "Fertig") : ""));
  }
  // Status der KI-Inhalte
  if (hasMat(t)) {
    const fresh = genFresh(t);
    const list = el("ul", { class: "genlist" });
    GEN_KINDS.forEach(([k, label]) => {
      const have = k === "cards" ? t.cards.length > 0 : fresh && t.gen && t.gen[k];
      const v = st[k] || (have ? "ok" : "none");
      list.append(el("li", { class: v }, el("i"), label, el("small", {}, { busy: "wird erstellt …", ok: "fertig", err: "fehlgeschlagen", none: "noch nicht erstellt" }[v])));
    });
    box1.append(list);
    if (!isGenBusy(t)) box1.append(el("button", { class: fresh ? "ghost" : "big", onclick: () => autoGen(s, t) },
      !t.gen ? "Lernstoff erstellen" : fresh ? "Neu erstellen" : "Material geändert: neu erstellen"));
  }
  const left = el("button", { class: "ghost", "aria-label": "Thema nach links schieben", onclick: () => moveTopic(s, topicIdx, -1) }, "◀");
  const right = el("button", { class: "ghost", "aria-label": "Thema nach rechts schieben", onclick: () => moveTopic(s, topicIdx, 1) }, "▶");
  left.disabled = topicIdx === 0; right.disabled = topicIdx === s.topics.length - 1;
  const del = el("button", { class: "ghost", onclick: () => {
    const i = topicIdx; s.topics.splice(i, 1); save(); render();
    offerUndo("Thema gelöscht", () => { s.topics.splice(Math.min(i, s.topics.length), 0, t); topicIdx = i; render(); });
  } }, "Thema löschen");
  box1.append(el("div", { class: "row small" }, left, right, del));

  // Schritt 2 und 3: Kacheln beschriften
  const fresh = genFresh(t), g = fresh ? t.gen : {};
  const tile = (id, k, ready, text) => {
    const b = $(id); b.classList.toggle("loading", st[k] === "busy"); b.classList.toggle("off", !ready && st[k] !== "busy");
    b.querySelector("small").textContent = st[k] === "busy" ? "wird erstellt …" : text;
  };
  tile("#bSum", "sum", !!g.sum, g.sum ? "lesen" : "noch nicht da");
  tile("#bQuiz", "quiz", !!g.quiz, g.quiz ? plural(g.quiz.length, "Frage", "Fragen") : "noch nicht da");
  $("#bLearn").classList.toggle("loading", st.cards === "busy");
  const lastTest = s.results.slice().reverse().find(r => r.scope === t.id && r.kind === "test");
  $("#testInfo").textContent = st.test === "busy" ? "Der Test wird gerade erstellt …"
    : !g.test ? "Der Test erscheint, sobald dein Lernstoff erstellt ist."
    : (lastTest ? "Letztes Ergebnis: " + Math.round(lastTest.score / lastTest.total * 100) + " %. " : "") + plural(g.test.length, "Frage", "Fragen") + ", wenn du dich sicher fühlst.";
  $("#bTest").disabled = !g.test;
  $("#bTest").classList.toggle("loading", st.test === "busy");
  [["#st1", 0], ["#st2", 1], ["#st3", 2]].forEach(([id, i]) => { const e = $(id); e.style.setProperty("--i", i); e.classList.toggle("pop", !calm); });
  refreshTiles();
}

function curTopic() { const s = subj(); return s && s.topics[topicIdx] ? [s, s.topics[topicIdx]] : [s, null]; }
function needStuff(t, what) {
  if (!hasMat(t)) toast("Füge zuerst in Schritt 1 deine Blätter ein.");
  else if (isGenBusy(t)) toast(what + " wird gerade erstellt. Gleich geht's los!");
  else toast("Tippe in Schritt 1 auf „Lernstoff erstellen“.");
}
$("#bSum").addEventListener("click", () => {
  const [s, t] = curTopic(); if (!t) return;
  if (!genFresh(t) || !t.gen.sum) return needStuff(t, "Die Zusammenfassung");
  openLearn("Zusammenfassung", s.name + " · " + t.name);
  $("#learnBox").replaceChildren(el("div", { class: "sumtext pop" }, t.gen.sum),
    el("div", { class: "row", style: "margin-top:14px" },
      el("button", { onclick: () => $("#bLearn").click() }, "Weiter mit Karteikarten"),
      el("button", { class: "ghost", onclick: () => $("#bQuiz").click() }, "Quiz machen")));
  logActivity(); save();
});
$("#bQuiz").addEventListener("click", () => {
  const [s, t] = curTopic(); if (!t) return;
  if (!genFresh(t) || !t.gen.quiz) return needStuff(t, "Das Quiz");
  runQuiz(shuffle(t.gen.quiz.slice()), "Quiz", { s, scope: t.id, kind: "quiz", mat: topicMat(t) });
});
$("#bTest").addEventListener("click", () => {
  const [s, t] = curTopic(); if (!t) return;
  if (!genFresh(t) || !t.gen.test) return needStuff(t, "Der Test");
  runQuiz(shuffle(t.gen.test.slice()), "Abschlusstest", { s, scope: t.id, kind: "test", mat: topicMat(t) });
});
$("#bTestAll").addEventListener("click", async () => {
  const sc = $("#scope"), prev = sc.value;
  sc.value = "all"; await gen("test"); sc.value = prev;
});

// ---------- Konfetti, wenn etwas richtig gut lief ----------
function confetti() {
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cols = ["#a18cff", "#ffc35c", "#3ddc9e", "#ff7a59", "#5d9fe6", "#f28fd9"];
  const wrap = el("div", { class: "confetti", "aria-hidden": "true" });
  for (let i = 0; i < 60; i++) wrap.append(el("i", { style: "left:" + Math.random() * 100 + "%;background:" + cols[i % cols.length] + ";animation-delay:" + Math.random() * 0.3 + "s;--x:" + (Math.random() * 160 - 80) + "px;--r:" + Math.round(Math.random() * 720 - 360) + "deg" }));
  document.body.append(wrap);
  setTimeout(() => wrap.remove(), 2200);
}
