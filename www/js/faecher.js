// Fächer und Themen: Ordner-Karten, Themen-Reiter, Sortieren

function render() {
  renderDash();
  // Übersicht: jedes Fach als Ordner-Karte, dazu eine Karte „Neues Fach“
  const box = $("#subjects");
  box.replaceChildren();
  state.subjects.forEach(s => {
    const c = tabColor(s), cards = s.topics.flatMap(t => t.cards);
    const due = cards.filter(isDue).length, sure = cards.filter(k => k.lvl >= SURE_LVL).length;
    const info = [plural(s.topics.length, "Thema", "Themen")];
    if (due) info.push(due + " fällig"); else if (cards.length) info.push(Math.round(sure / cards.length * 100) + " % sicher");
    box.append(el("button", { class: "kpi subj" + (calm ? "" : " pop"), style: "--i:" + box.children.length + ";--c1:color-mix(in srgb," + c + " 55%,#fff);--c2:" + c, onclick: () => openSubjectView(s.id) },
      el("span", { class: "ic" }, ico("book", 18)), el("b", {}, s.name), el("small", {}, info.join(" · "))));
  });
  box.append(el("button", { class: "kpi newf" + (calm ? "" : " pop"), style: "--i:" + box.children.length, onclick: () => { const a = $("#subjectAdd"); a.hidden = !a.hidden; if (!a.hidden) $("#newSubject").focus(); } },
    el("span", {}, "+"), "Neues Fach"));

  const s = subj();
  const open = isOpen && !!s;
  $("#fachHome").hidden = open;
  $("#subjectView").hidden = !open;
  if (!open) return;
  $("#subjectTitle").textContent = s.name;
  $("#subjectView").style.setProperty("--tab", tabColor(s));
  $("#topicAdd").hidden = !!s.topics.length && !addingTopic;
  $("#flow").hidden = !s.topics.length;
  topicIdx = Math.min(topicIdx, Math.max(0, s.topics.length - 1));

  // Themen-Reiter, + legt ein neues Thema an
  const tc = $("#tchips");
  tc.replaceChildren();
  tc.append(el("button", { class: "chip plus", "aria-label": "Neues Thema anlegen", onclick: () => { addingTopic = !addingTopic; render(); if (addingTopic) $("#newTopic").focus(); } }, "+"));
  s.topics.forEach((t, i) => tc.append(el("button", { class: "chip" + (i === topicIdx ? " on" : ""), style: "--tab:" + tabColor(s), onclick: () => goTo(i) }, t.name)));

  const sc = $("#scope");
  const prev = sc.value;
  sc.replaceChildren(el("option", { value: "all" }, "Ganzes Fach: " + s.name));
  s.topics.forEach(t => sc.append(el("option", { value: t.id }, "Thema: " + t.name)));
  if ([...sc.options].some(o => o.value === prev)) sc.value = prev;
  if (s.topics[topicIdx]) { sc.value = s.topics[topicIdx].id; renderFlow(s, s.topics[topicIdx]); }

  const delS = $("#delSubject");
  delS.textContent = pendingDel === "subject" ? "Wirklich löschen?" : "Fach löschen";
  delS.className = "ghost" + (pendingDel === "subject" ? " warn" : "");
  const si = state.subjects.indexOf(s);
  $("#subjLeft").disabled = si === 0;
  $("#subjRight").disabled = si === state.subjects.length - 1;
  updateNav();
}
let addingTopic = false;
function openSubjectView(id) {
  cur = id; topicIdx = 0; isOpen = true; pendingDel = null; addingTopic = false; scopeAll = false; editMat = false;
  render(); window.scrollTo(0, 0);
}
$("#subjBack").addEventListener("click", () => { isOpen = false; pendingDel = null; render(); window.scrollTo(0, 0); });

$("#addSubject").addEventListener("click", () => {
  const v = $("#newSubject").value.trim();
  if (!v) return;
  const s = { id: uid(), name: v, color: nextColor(), topics: [], results: [], wrong: [] };
  state.subjects.push(s); $("#newSubject").value = ""; $("#subjectAdd").hidden = true; save();
  openSubjectView(s.id); $("#newTopic").focus();
});
$("#addTopic").addEventListener("click", () => {
  const v = $("#newTopic").value.trim(), s = subj();
  if (!v || !s) return;
  s.topics.push({ id: uid(), name: v, text: "", cards: [] }); topicIdx = s.topics.length - 1; topicsOpen = true; addingTopic = false; $("#newTopic").value = ""; save(); render();
});
$("#delSubject").addEventListener("click", () => {
  if (pendingDel === "subject") {
    const idx = state.subjects.findIndex(x => x.id === cur), s = state.subjects[idx];
    state.subjects.splice(idx, 1);
    cur = state.subjects[0] ? state.subjects[0].id : null; pendingDel = null; isOpen = false; save();
    offerUndo("Fach gelöscht", () => {
      state.subjects.splice(Math.min(idx, state.subjects.length), 0, s);
      openSubjectView(s.id);
    });
  } else pendingDel = "subject";
  render();
});

$("#newSubject").addEventListener("keydown", e => { if (e.key === "Enter") $("#addSubject").click(); });
$("#newTopic").addEventListener("keydown", e => { if (e.key === "Enter") $("#addTopic").click(); });

let scopeAll = false; // wird nur noch von „Ganzes Fach testen“ kurz gebraucht
function updateNav() { refreshWrongBtn(); refreshTiles(); }
function goTo(i) {
  topicIdx = i; pendingDel = null; editMat = false;
  $("#out").hidden = true; $("#more").hidden = true;
  render();
}

// ---------- Sortieren ----------
function moveTopic(s, i, dir) {
  const j = i + dir;
  if (j < 0 || j >= s.topics.length) return;
  [s.topics[i], s.topics[j]] = [s.topics[j], s.topics[i]];
  topicIdx = j; save(); render();
}
function moveSubject(dir) {
  const i = state.subjects.findIndex(x => x.id === cur), j = i + dir;
  if (i < 0 || j < 0 || j >= state.subjects.length) return;
  [state.subjects[i], state.subjects[j]] = [state.subjects[j], state.subjects[i]];
  save(); render();
}
$("#subjLeft").addEventListener("click", () => moveSubject(-1));
$("#subjRight").addEventListener("click", () => moveSubject(1));
$("#subjNotes").addEventListener("click", () => { noteFilter = cur; go("notes"); });
