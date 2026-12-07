// Notizen

let editingId = null;
let noteFilter = null; // null = alle, sonst Fach-ID
const subjById = id => state.subjects.find(s => s.id === id);
const sortedNotes = () => state.notes.map((n, i) => [n, i]).sort((a, b) => (b[0].starred ? 1 : 0) - (a[0].starred ? 1 : 0) || a[1] - b[1]).map(x => x[0]);
function noteLine(n) { return (n.title || "").trim() || (n.text || "").trim().split("\n")[0] || "Leere Notiz"; }
function notePreview(n) { return ((n.title || "").trim() ? (n.text || "") : (n.text || "").trim().split("\n").slice(1).join(" ")).trim().slice(0, 70); }
function removeNote(n) {
  const idx = state.notes.indexOf(n);
  if (idx < 0) return;
  state.notes.splice(idx, 1); save();
  offerUndo("Notiz gelöscht", () => { state.notes.splice(Math.min(idx, state.notes.length), 0, n); renderNotes(); });
  renderNotes();
}
function finishNote(n) {
  editingId = null;
  if (!(n.title || "").trim() && !(n.text || "").trim()) state.notes = state.notes.filter(x => x.id !== n.id);
  save(); renderNotes();
}
function noteEditor(n, focus) {
  const ti = el("input", { placeholder: "Titel", "aria-label": "Titel der Notiz", maxlength: "80" }); ti.value = n.title || "";
  const ta = el("textarea", { placeholder: "Deine Notiz …", "aria-label": "Text der Notiz" }); ta.value = n.text || "";
  const info = el("small", {}, stamp(n));
  const upd = () => { n.title = ti.value; n.text = ta.value; n.ts = Date.now(); info.textContent = stamp(n); save(); };
  ti.addEventListener("input", upd); ta.addEventListener("input", upd);
  const label = () => n.starred ? "★ Wichtig" : "☆ Wichtig markieren";
  const star = el("button", { class: "ghost", onclick: () => { n.starred = !n.starred; n.ts = Date.now(); save(); star.textContent = label(); } }, label());
  const done = el("button", { onclick: () => finishNote(n) }, "Fertig");
  const del = el("button", { class: "ghost warn", onclick: () => { editingId = null; removeNote(n); } }, "Löschen");
  const fs = el("select", { "aria-label": "Fach der Notiz", style: "margin-top:8px" }, el("option", { value: "" }, "Kein Fach"));
  state.subjects.forEach(s => fs.append(el("option", { value: s.id }, "Fach: " + s.name)));
  fs.value = subjById(n.subjectId) ? n.subjectId : "";
  fs.addEventListener("change", () => { n.subjectId = fs.value || undefined; save(); });
  if (focus) setTimeout(() => ti.focus(), 0);
  return el("div", { class: "note" }, ti, ta, fs, info, el("div", { class: "row", style: "margin-top:8px" }, done, star, del));
}
function noteRow(n) {
  const fg = el("div", { class: "srow", role: "button", tabindex: "0", "aria-label": noteLine(n) + ". Tippen zum Bearbeiten" },
    el("span", { class: "bul", "aria-hidden": "true" }, "•"),
    el("div", { class: "stx" }, el("strong", {}, noteLine(n)), el("small", {}, ...noteSub(n))));
  if (n.starred) fg.append(el("span", { class: "star", "aria-label": "Wichtig" }, "★"));
  const wrap = el("div", { class: "swrap" },
    el("div", { class: "sbg star-bg" }, n.starred ? "★ Markierung entfernen" : "★ Wichtig"),
    el("div", { class: "sbg del-bg" }, "Löschen"),
    fg);
  let sx = 0, sy = 0, dx = 0, drag = false, moved = false, pid = null;
  fg.addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; dx = 0; drag = true; moved = false; pid = e.pointerId; });
  fg.addEventListener("pointermove", e => {
    if (!drag) return;
    const mx = e.clientX - sx, my = e.clientY - sy;
    if (!moved) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { drag = false; return; }
      if (Math.abs(mx) < 8) return;
      moved = true;
      try { fg.setPointerCapture(pid); } catch (x) {}
    }
    dx = Math.max(-140, Math.min(140, mx));
    fg.style.transition = "none"; fg.style.transform = "translateX(" + dx + "px)";
    wrap.classList.toggle("toStar", dx > 0); wrap.classList.toggle("toDel", dx < 0);
  });
  const end = () => {
    if (!drag) return;
    drag = false;
    fg.style.transition = "transform .2s"; fg.style.transform = "";
    const d = dx; dx = 0;
    if (!moved) return;
    if (d > 80) { n.starred = !n.starred; n.ts = Date.now(); save(); renderNotes(); }
    else if (d < -80) removeNote(n);
    else { wrap.classList.remove("toStar", "toDel"); }
  };
  fg.addEventListener("pointerup", end);
  fg.addEventListener("pointercancel", end);
  const open = () => { editingId = n.id; renderNotes(n.id); };
  fg.addEventListener("click", () => { if (!moved) open(); });
  fg.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  return wrap;
}
function noteSub(n) {
  const s = subjById(n.subjectId), p = notePreview(n);
  if (!s) return p ? [p] : [];
  return [el("span", { class: "tag", style: "color:" + tabColor(s) }, s.name), p ? " · " + p : ""];
}
function renderNoteFilter() {
  const box = $("#noteFilter"); box.replaceChildren();
  const used = state.subjects.filter(s => state.notes.some(n => n.subjectId === s.id));
  if (noteFilter && !subjById(noteFilter)) noteFilter = null;
  if (!used.length && !noteFilter) return;
  const chip = (label, val, color) => el("button", { class: "chip" + (noteFilter === val ? " on" : ""), style: "--tab:" + color, onclick: () => { noteFilter = val; renderNotes(); } }, label);
  box.append(chip("Alle", null, "var(--ac)"));
  const list = used.slice();
  if (noteFilter && !list.some(s => s.id === noteFilter)) list.push(subjById(noteFilter));
  list.forEach(s => box.append(chip(s.name, s.id, tabColor(s))));
}
function renderNotes(focusId) {
  renderNoteFilter();
  const box = $("#noteList"); box.replaceChildren();
  const list = sortedNotes().filter(n => !noteFilter || n.subjectId === noteFilter || n.id === editingId);
  if (!list.length) { box.append(el("div", { class: "empty" }, noteFilter ? "Noch keine Notiz zu diesem Fach. Tippe auf „Neue Notiz“." : "Noch keine Notiz. Tippe auf „Neue Notiz“.")); return; }
  box.append(el("p", { class: "hint" }, "Nach rechts wischen: wichtig. Nach links wischen: löschen. Tippen: bearbeiten."));
  list.forEach(n => box.append(n.id === editingId ? noteEditor(n, n.id === focusId) : noteRow(n)));
}
function newNote() {
  const n = { id: uid(), title: "", text: "", ts: Date.now() };
  if (noteFilter && !$("#v-notes").hidden) n.subjectId = noteFilter;
  state.notes.unshift(n); editingId = n.id; save();
  go("notes"); renderNotes(n.id);
}
$("#addNote").addEventListener("click", newNote);
