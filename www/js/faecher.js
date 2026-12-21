// Fächer und Themen: Reiter, Heftseiten, Sortieren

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
    box.append(el("button", { class: "kpi subj", style: "--c1:color-mix(in srgb," + c + " 55%,#fff);--c2:" + c, onclick: () => openSubjectView(s.id) },
      el("span", { class: "ic" }, ico("book", 18)), el("b", {}, s.name), el("small", {}, info.join(" · "))));
  });
  box.append(el("button", { class: "kpi newf", onclick: () => { const a = $("#subjectAdd"); a.hidden = !a.hidden; if (!a.hidden) $("#newSubject").focus(); } },
    el("span", {}, "+"), "Neues Fach"));

  const s = subj();
  const open = isOpen && !!s;
  $("#fachHome").hidden = open;
  $("#subjectView").hidden = !open;
  if (!open) return;
  $("#subjectTitle").textContent = s.name;
  $("#subjectView").style.setProperty("--tab", tabColor(s));
  $("#topicAdd").hidden = !!s.topics.length && !addingTopic;
  $("#helpBox").hidden = !s.topics.length;

  const tbox = $("#topics");
  tbox.replaceChildren();
  tbox.style.setProperty("--tab", tabColor(s));
  topicIdx = Math.min(topicIdx, Math.max(0, s.topics.length - 1));
  if (!s.topics.length) tbox.append(el("div", { class: "empty page" }, "Noch kein Thema. Lege unten das erste an."));
  s.topics.forEach((t, i) => {
    const ta = el("textarea", { placeholder: "Text vom Arbeitsblatt hier einfügen", "aria-label": "Text zu " + t.name });
    ta.value = t.text || "";
    ta.addEventListener("input", () => { t.text = ta.value; save(); });
    const del = el("button", { class: "ghost", onclick: () => {
      s.topics.splice(i, 1); save(); render();
      offerUndo("Thema gelöscht", () => { s.topics.splice(Math.min(i, s.topics.length), 0, t); topicIdx = i; topicsOpen = true; render(); });
    } }, "Thema löschen");
    const st = topicStats(s, t);
    const left = el("button", { class: "ghost", "aria-label": "Thema nach links schieben", onclick: () => moveTopic(s, i, -1) }, "◀");
    const right = el("button", { class: "ghost", "aria-label": "Thema nach rechts schieben", onclick: () => moveTopic(s, i, 1) }, "▶");
    if (i === 0) left.disabled = true;
    if (i === s.topics.length - 1) right.disabled = true;
    tbox.append(el("section", { class: "page" },
      el("h3", {}, t.name),
      el("small", { class: "prog" }, el("i", { style: "background:" + ampel(st.val) }), st.text),
      el("p", { class: "hint" }, "Füge hier den Text vom Arbeitsblatt ein oder mach ein Foto. Daraus macht die KI Karten, Quiz und Tests."),
      ta, el("div", { class: "row" }, photoBtn(t, ta), left, right, del)));
  });
  const dots = $("#dots");
  dots.replaceChildren();
  s.topics.forEach((t, i) => dots.append(el("button", { class: "dot", "aria-label": "Zu " + t.name, onclick: () => goTo(i) })));
  requestAnimationFrame(() => tbox.scrollTo({ left: topicIdx * tbox.clientWidth }));
  const tc = $("#tchips");
  tc.replaceChildren();
  tc.append(el("button", { class: "chip plus", "aria-label": "Neues Thema anlegen", onclick: () => { addingTopic = !addingTopic; render(); if (addingTopic) $("#newTopic").focus(); } }, "+"));
  s.topics.forEach((t, i) => tc.append(el("button", { class: "chip" + (i === topicIdx ? " on" : ""), style: "--tab:" + tabColor(s), onclick: () => goTo(i) }, t.name)));

  const sc = $("#scope");
  const prev = sc.value;
  sc.replaceChildren(el("option", { value: "all" }, "Ganzes Fach: " + s.name));
  s.topics.forEach(t => sc.append(el("option", { value: t.id }, "Thema: " + t.name)));
  if ([...sc.options].some(o => o.value === prev)) sc.value = prev;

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
  cur = id; topicIdx = 0; topicsOpen = true; isOpen = true; pendingDel = null; addingTopic = false; scopeAll = false;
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

// Hat jemand „Ganzes Fach“ gewählt, bleibt das so, auch beim Blättern durch die Themen.
let scopeAll = false;
$("#scope").addEventListener("change", () => { scopeAll = $("#scope").value === "all"; refreshWrongBtn(); });
function updateNav() {
  const s = subj();
  document.querySelectorAll("#dots .dot").forEach((d, k) => d.classList.toggle("on", k === topicIdx));
  document.querySelectorAll("#tchips .chip:not(.plus)").forEach((c, k) => c.classList.toggle("on", k === topicIdx));
  if (!scopeAll && s && s.topics[topicIdx]) $("#scope").value = s.topics[topicIdx].id;
  refreshWrongBtn();
  refreshTiles();
}
function goTo(i) {
  topicIdx = i;
  const b = $("#topics");
  b.scrollTo({ left: i * b.clientWidth, behavior: "smooth" });
  updateNav();
}
let scrollTimer;
$("#topics").addEventListener("scroll", () => {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    const b = $("#topics"), s = subj();
    const i = Math.round(b.scrollLeft / b.clientWidth);
    if (s && s.topics[i] && i !== topicIdx) { topicIdx = i; updateNav(); }
  }, 80);
});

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
