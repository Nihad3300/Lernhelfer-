// Sicher speichern, Sicherung exportieren und importieren

// ---------- Sicher speichern (nur in der App auf dem Handy) ----------
// iOS darf den localStorage einer App löschen, wenn der Speicher knapp wird. Deshalb speichert die App
// zusätzlich mit dem Plugin @capacitor/preferences. Beim Start gewinnt der neuere der beiden Stände.
function plugin(name) {
  const C = window.Capacitor;
  try {
    if (C && C.isNativePlatform && C.isNativePlatform())
      return (C.Plugins && C.Plugins[name]) || (C.registerPlugin ? C.registerPlugin(name) : null);
  } catch (e) {}
  return null;
}
let nativeJson = null, nativeTimer = null;
function storeNative(json) {
  if (!plugin("Preferences")) return;
  nativeJson = json;
  clearTimeout(nativeTimer);
  nativeTimer = setTimeout(flushNative, 400); // beim schnellen Tippen nicht jeden Buchstaben einzeln speichern
}
function flushNative() {
  clearTimeout(nativeTimer);
  const P = plugin("Preferences");
  if (!P || nativeJson === null) return;
  const json = nativeJson;
  nativeJson = null;
  P.set({ key: KEY, value: json }).catch(() => {});
}
// Wenn die App in den Hintergrund geht, sofort speichern.
document.addEventListener("visibilitychange", () => { if (document.hidden) flushNative(); });
window.addEventListener("pagehide", flushNative);

async function restoreNative() {
  const P = plugin("Preferences");
  if (!P) return;
  try {
    const { value } = await P.get({ key: KEY });
    const d = value ? JSON.parse(value) : null;
    if (d && (d.savedAt || 0) > (state.savedAt || 0)) {
      // Der localStorage wurde gelöscht oder ist älter: gesicherten Stand übernehmen.
      useData(d);
      try { localStorage.setItem(KEY, value); } catch (e) {}
      render();
      go("home");
    } else if (!d || (state.savedAt || 0) > (d.savedAt || 0) || !state.savedAt) {
      // Erster Start mit dieser Version oder localStorage ist neuer: Stand sichern.
      nativeJson = JSON.stringify(state);
      flushNative();
    }
  } catch (e) {}
}

// ---------- Sicherung als Datei ----------
const BACKUP_APP = "lernhelfer";
function backupName() { return "lernhelfer-sicherung-" + todayIso() + ".json"; }

async function exportData() {
  const json = JSON.stringify({ app: BACKUP_APP, version: 1, exportedAt: new Date().toISOString(), data: state }, null, 1);
  const FS = plugin("Filesystem"), Share = plugin("Share");
  if (FS && Share) {
    // Auf dem Handy: Datei anlegen und über „Teilen“ z. B. in Dateien, Google Drive oder per Nachricht sichern.
    try {
      const { uri } = await FS.writeFile({ path: backupName(), data: json, directory: "CACHE", encoding: "utf8" });
      await Share.share({ title: "Lernhelfer-Sicherung", url: uri, dialogTitle: "Sicherung speichern" });
    } catch (e) {
      if (!/cancel/i.test(String(e && (e.message || e)))) toast("Die Sicherung hat nicht geklappt.");
    }
    return;
  }
  // Im Browser: Datei herunterladen.
  const a = el("a", { href: URL.createObjectURL(new Blob([json], { type: "application/json" })), download: backupName() });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

function importData(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    let d;
    try {
      const j = JSON.parse(r.result);
      d = j && j.app === BACKUP_APP ? j.data : j;
    } catch (e) { d = null; }
    if (!d || typeof d !== "object" || !Array.isArray(d.subjects)) {
      toast("Diese Datei ist keine Lernhelfer-Sicherung.");
      return;
    }
    const before = JSON.stringify(state);
    useData(d);
    save();
    applyTheme(); render(); go("home"); scheduleReminders();
    toast("Sicherung geladen: " + plural(state.subjects.length, "Fach", "Fächer") + ", " + plural(state.notes.length, "Notiz", "Notizen"),
      "Rückgängig", () => { useData(JSON.parse(before)); save(); applyTheme(); render(); go("home"); scheduleReminders(); }, 10000);
  };
  r.onerror = () => toast("Die Datei konnte nicht gelesen werden.");
  r.readAsText(file);
}
