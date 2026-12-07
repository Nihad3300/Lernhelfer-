// App starten. Wird als Letztes geladen, wenn alle anderen Dateien bereit sind.

applyTheme();
render();
go("home");
scheduleReminders();
restoreNative(); // auf dem Handy: gesicherten Stand prüfen (speicher.js)
