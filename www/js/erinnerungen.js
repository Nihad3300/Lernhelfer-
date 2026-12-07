// Erinnerungen als Benachrichtigung (nur in der App auf dem Handy)

// ---------- Erinnerungen (nur in der App auf dem Handy) ----------
// Nutzt das Capacitor-Plugin @capacitor/local-notifications. Im Browser gibt es das nicht, dann passiert nichts.
const NOTE_EVENTS = 1000, NOTE_DAILY = 8000, NOTE_TIMER = 9000; // ID-Bereiche
let notifierCache;
function notifier() {
  if (notifierCache !== undefined) return notifierCache;
  const C = window.Capacitor;
  notifierCache = null;
  try {
    if (C && C.isNativePlatform && C.isNativePlatform())
      notifierCache = (C.Plugins && C.Plugins.LocalNotifications) || (C.registerPlugin ? C.registerPlugin("LocalNotifications") : null);
  } catch (e) {}
  return notifierCache;
}
async function setRemind(on) {
  const ln = notifier();
  if (!ln) return;
  if (on) {
    try {
      const p = await ln.requestPermissions();
      if (p.display !== "granted") { on = false; toast("Ohne Erlaubnis gibt es keine Erinnerungen. Du kannst sie in den Einstellungen des Handys erlauben.", null, null, 8000); }
    } catch (e) { on = false; }
  }
  state.settings.remind = on; save();
  renderSettings(); scheduleReminders();
}
async function scheduleReminders() {
  const ln = notifier();
  if (!ln) return;
  try {
    const pend = await ln.getPending();
    const ours = (pend.notifications || []).filter(n => n.id >= NOTE_EVENTS && n.id < NOTE_TIMER);
    if (ours.length) await ln.cancel({ notifications: ours.map(n => ({ id: n.id })) });
    if (!state.settings.remind) return;
    const list = [], now = Date.now();
    state.events.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach(e => {
      const at = fromIso(e.date); at.setDate(at.getDate() - 1); at.setHours(17, 0, 0, 0);
      if (at.getTime() > now && list.length < 50)
        list.push({ id: NOTE_EVENTS + list.length, title: "Morgen: " + e.title, body: (e.time ? "Um " + e.time + " Uhr. " : "") + "Schau heute noch einmal in deinen Lernplan.", schedule: { at, allowWhileIdle: true } });
    });
    if (allCards().length)
      list.push({ id: NOTE_DAILY, title: "Deine Karteikarten warten", body: "Ein paar Minuten Wiederholen reichen schon.", schedule: { on: { hour: 16, minute: 0 }, allowWhileIdle: true } });
    if (list.length) await ln.schedule({ notifications: list });
  } catch (e) {}
}
async function scheduleTimerNote() {
  const ln = notifier();
  if (!ln || !state.settings.remind || !tm.endAt) return;
  try {
    await ln.schedule({ notifications: [{ id: NOTE_TIMER, title: tm.phase === "focus" ? FOCUS_MIN + " Minuten geschafft!" : "Die Pause ist vorbei", body: tm.phase === "focus" ? "Zeit für eine Pause." : "Weiter geht's.", schedule: { at: new Date(tm.endAt), allowWhileIdle: true } }] });
  } catch (e) {}
}
async function cancelTimerNote() {
  const ln = notifier();
  if (!ln) return;
  try { await ln.cancel({ notifications: [{ id: NOTE_TIMER }] }); } catch (e) {}
}
// Wenn die App in den Hintergrund geht, Erinnerungen auf den neuesten Stand bringen
document.addEventListener("visibilitychange", () => { if (document.hidden) scheduleReminders(); else if (tm.endAt) tmCheck(); });
