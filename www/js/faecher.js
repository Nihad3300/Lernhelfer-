// Fächer und Themen: Reiter, Heftseiten, Sortieren

function render() {
  renderDash();
  const box = $("#subjects");
  box.replaceChildren();
  box.append(el("button", { class: "chip plus", "aria-label": "Neues Fach anlegen", onclick: () => { const a = $("#subjectAdd"); a.hidden = !a.hidden; if (!a.hidden) $("#newSubject").focus(); } }, "+"));
  if (!state.subjects.length) box.append(el("div", { class: "empty" }, "Noch kein Fach. Tippe auf das Plus, um dein erstes anzulegen."));
  state.subjects.forEach(s => {
    box.append(el("button", { class: "chip" + (s.id === cur && isOpen ? " on" : ""), style: "--tab:" + tabColor(s), onclick: () => switchSubject(s.id) }, s.name));
  });
  const s = subj();
  $("#subjectView").hidden = !s;
  if (!s) return;
  $("#subjectTitle").textContent = s.name;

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
    const cardsBtn = el("button", { onclick: () => manageCards(s, t) }, "Karteikarten (" + t.cards.length + ")" + (st.due ? " · " + st.due + " fällig" : ""));
    const left = el("button", { class: "ghost", "aria-label": "Thema nach links schieben", onclick: () => moveTopic(s, i, -1) }, "◀");
    const right = el("button", { class: "ghost", "aria-label": "Thema nach rechts schieben", onclick: () => moveTopic(s, i, 1) }, "▶");
    if (i === 0) left.disabled = true;
    if (i === s.topics.length - 1) right.disabled = true;
    tbox.append(el("section", { class: "page" },
      el("h3", {}, t.name),
      el("small", { class: "cnt" }, "Seite " + (i + 1) + " von " + s.topics.length + ", wische zum Blättern"),
      el("small", { class: "prog" }, el("i", { style: "background:" + ampel(st.val) }), st.text),
      ta, el("div", { class: "row" }, cardsBtn, photoBtn(t, ta)), el("div", { class: "row" }, left, right, del)));
  });
  const dots = $("#dots");
  dots.replaceChildren();
  s.topics.forEach((t, i) => dots.append(el("button", { class: "dot", "aria-label": "Zu " + t.name, onclick: () => goTo(i) })));
  requestAnimationFrame(() => tbox.scrollTo({ left: topicIdx * tbox.clientWidth }));
  tbox.classList.toggle("shut", !topicsOpen);
  $("#helpBox").classList.toggle("shut", !topicsOpen);
  const tc = $("#tchips");
  tc.replaceChildren();
  s.topics.forEach((t, i) => tc.append(el("button", { class: "chip" + (i === topicIdx && topicsOpen ? " on" : ""), style: "--tab:" + tabColor(s), onclick: () => tapTopic(i) }, t.name)));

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

$("#addSubject").addEventListener("click", () => {
  const v = $("#newSubject").value.trim();
  if (!v) return;
  const s = { id: uid(), name: v, color: nextColor(), topics: [], results: [], wrong: [] };
  state.subjects.push(s); cur = s.id; topicIdx = 0; isOpen = true; $("#subjectView").classList.remove("shut"); $("#newSubject").value = ""; $("#subjectAdd").hidden = true; save(); render();
});
$("#addTopic").addEventListener("click", () => {
  const v = $("#newTopic").value.trim(), s = subj();
  if (!v || !s) return;
  s.topics.push({ id: uid(), name: v, text: "", cards: [] }); topicIdx = s.topics.length - 1; topicsOpen = true; $("#newTopic").value = ""; save(); render();
});
$("#delSubject").addEventListener("click", () => {
  if (pendingDel === "subject") {
    const idx = state.subjects.findIndex(x => x.id === cur), s = state.subjects[idx];
    state.subjects.splice(idx, 1);
    cur = state.subjects[0] ? state.subjects[0].id : null; pendingDel = null; save();
    offerUndo("Fach gelöscht", () => {
      state.subjects.splice(Math.min(idx, state.subjects.length), 0, s);
      cur = s.id; isOpen = true; topicIdx = 0; topicsOpen = true;
      $("#subjectView").classList.remove("shut"); render();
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
  document.querySelectorAll("#tchips .chip").forEach((c, k) => c.classList.toggle("on", k === topicIdx && topicsOpen));
  if (!scopeAll && s && s.topics[topicIdx]) $("#scope").value = s.topics[topicIdx].id;
  refreshWrongBtn();
}
function goTo(i) {
  topicIdx = i;
  const b = $("#topics");
  b.scrollTo({ left: i * b.clientWidth, behavior: "smooth" });
  updateNav();
}
function switchSubject(id) {
  const v = $("#subjectView");
  pendingDel = null;
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (id === cur && isOpen) {
    isOpen = false; render();
    if (reduce) { v.classList.add("shut"); return; }
    v.classList.remove("opening"); v.classList.add("closing");
    setTimeout(() => { v.classList.remove("closing"); v.classList.add("shut"); }, 240);
    return;
  }
  if (!isOpen || reduce || v.hidden) {
    cur = id; topicIdx = 0; topicsOpen = true; isOpen = true; render();
    v.classList.remove("shut", "closing");
    if (!reduce && !v.hidden) v.classList.add("opening");
    return;
  }
  v.classList.remove("opening");
  v.classList.add("closing");
  setTimeout(() => {
    cur = id; topicIdx = 0; topicsOpen = true; render();
    v.classList.remove("closing");
    v.classList.add("opening");
  }, 240);
}
$("#subjectView").addEventListener("animationend", () => $("#subjectView").classList.remove("opening"));

function wipeHelp(open, reduce) {
  const h = $("#helpBox");
  h.classList.remove("opening", "closing");
  if (open) {
    h.classList.remove("shut");
    if (!reduce) h.classList.add("opening");
  } else {
    if (reduce) { h.classList.add("shut"); return; }
    h.classList.add("closing");
    setTimeout(() => { h.classList.remove("closing"); h.classList.add("shut"); }, 240);
  }
}
$("#helpBox").addEventListener("animationend", () => $("#helpBox").classList.remove("opening"));
function tapTopic(i) {
  const b = $("#topics");
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (i === topicIdx && topicsOpen) {
    topicsOpen = false; updateNav();
    wipeHelp(false, reduce);
    if (reduce) { b.classList.add("shut"); return; }
    b.classList.remove("opening"); b.classList.add("closing");
    setTimeout(() => { b.classList.remove("closing"); b.classList.add("shut"); }, 240);
    return;
  }
  const wasShut = !topicsOpen;
  topicsOpen = true; topicIdx = i;
  if (wasShut) wipeHelp(true, reduce);
  b.classList.remove("shut", "closing");
  if (wasShut && !reduce) b.classList.add("opening");
  requestAnimationFrame(() => b.scrollTo({ left: i * b.clientWidth, behavior: wasShut ? "auto" : "smooth" }));
  updateNav();
}
$("#topics").addEventListener("animationend", () => $("#topics").classList.remove("opening"));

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
