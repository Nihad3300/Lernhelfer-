// Kalender und Termine mit Lernplan

let calY, calM, selDate, pendingEv = null;
let evPick = new Set(); // gewählte Themen für den Lernplan
(() => { const t = new Date(); calY = t.getFullYear(); calM = t.getMonth(); selDate = todayIso(); })();
function evsOn(d) { return state.events.filter(e => e.date === d).sort((a, b) => (a.time || "00:00").localeCompare(b.time || "00:00")); }
function upcoming() {
  const t = todayIso();
  return state.events.filter(e => e.date >= t).sort((a, b) => (a.date + (a.time || "00:00")).localeCompare(b.date + (b.time || "00:00"))).slice(0, 3);
}
function renderCal() {
  $("#calTitle").textContent = MONTHS[calM] + " " + calY;
  const g = $("#calGrid"); g.replaceChildren();
  ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].forEach(w => g.append(el("div", { class: "wd" }, w)));
  const lead = (new Date(calY, calM, 1).getDay() + 6) % 7;
  const days = new Date(calY, calM + 1, 0).getDate();
  for (let i = 0; i < lead; i++) g.append(el("div", {}));
  for (let d = 1; d <= days; d++) {
    const k = iso(calY, calM, d);
    const has = state.events.some(e => e.date === k);
    g.append(el("button", { class: "day" + (k === selDate ? " sel" : "") + (k === todayIso() ? " today" : ""), "aria-label": fmtDate(k) + (has ? ", Termine vorhanden" : ""), onclick: () => { selDate = k; pendingEv = null; renderCal(); } }, String(d), has ? el("i", {}) : ""));
  }
  $("#dayTitle").textContent = fmtDate(selDate);
  renderEvForm();
  const list = $("#evList"); list.replaceChildren();
  const evs = evsOn(selDate);
  if (!evs.length) list.append(el("div", { class: "empty" }, "Keine Termine an diesem Tag."));
  evs.forEach(e => list.append(el("div", { class: "ev" },
    el("span", { class: "evt" }, e.time || "ganztägig"),
    el("span", { class: "evx" }, e.title, ...evSub(e)),
    el("button", { class: "ghost" + (pendingEv === e.id ? " warn" : ""), "aria-label": "Termin löschen: " + e.title, onclick: () => {
      if (pendingEv === e.id) { state.events = state.events.filter(x => x.id !== e.id); pendingEv = null; save(); scheduleReminders(); }
      else pendingEv = e.id;
      renderCal();
    } }, pendingEv === e.id ? "Löschen?" : "×"))));
}
function evSub(e) {
  const s = e.subjectId && subjById(e.subjectId);
  if (!s) return [];
  const names = (e.topicIds || []).map(id => (s.topics.find(t => t.id === id) || {}).name).filter(Boolean);
  return [el("small", { class: "evs" }, "Lernplan: " + s.name + (names.length ? " · " + names.join(", ") : " · alle Themen"))];
}
function renderEvForm() {
  const sel = $("#evSubj"), prev = sel.value;
  sel.replaceChildren(el("option", { value: "" }, "Ohne Lernplan"));
  state.subjects.forEach(s => sel.append(el("option", { value: s.id }, "Lernplan für " + s.name)));
  sel.value = subjById(prev) ? prev : "";
  const box = $("#evTopics"); box.replaceChildren();
  const s = subjById(sel.value);
  if (!s) { evPick.clear(); return; }
  if (!s.topics.length) { box.append(el("div", { class: "empty" }, "Dieses Fach hat noch keine Themen.")); return; }
  box.append(el("small", { class: "hint", style: "flex-basis:100%" }, "Welche Themen kommen dran? Ohne Auswahl: alle."));
  s.topics.forEach(t => box.append(el("button", { class: "chip" + (evPick.has(t.id) ? " on" : ""), style: "--tab:" + tabColor(s), "aria-pressed": String(evPick.has(t.id)), onclick: () => {
    evPick.has(t.id) ? evPick.delete(t.id) : evPick.add(t.id); renderEvForm();
  } }, t.name)));
}
$("#evSubj").addEventListener("change", () => { evPick.clear(); renderEvForm(); });
function addEvent() {
  const t = $("#evTitle").value.trim();
  if (!t) { $("#evTitle").focus(); return; }
  const e = { id: uid(), date: selDate, time: $("#evTime").value || "", title: t };
  const s = subjById($("#evSubj").value);
  if (s) { e.subjectId = s.id; e.topicIds = s.topics.filter(x => evPick.has(x.id)).map(x => x.id); }
  state.events.push(e);
  $("#evTitle").value = ""; $("#evTime").value = ""; $("#evSubj").value = ""; evPick.clear();
  save(); renderCal(); scheduleReminders();
}
function showEvent(e) { const p = fromIso(e.date); calY = p.getFullYear(); calM = p.getMonth(); selDate = e.date; go("cal"); }
$("#calPrev").addEventListener("click", () => { calM--; if (calM < 0) { calM = 11; calY--; } renderCal(); });
$("#calNext").addEventListener("click", () => { calM++; if (calM > 11) { calM = 0; calY++; } renderCal(); });
$("#calToday").addEventListener("click", () => { const t = new Date(); calY = t.getFullYear(); calM = t.getMonth(); selDate = todayIso(); renderCal(); });
$("#evAdd").addEventListener("click", addEvent);
$("#evTitle").addEventListener("keydown", e => { if (e.key === "Enter") addEvent(); });
