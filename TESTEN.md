# Lernhelfer auf dem eigenen Handy testen

Die App-Oberfläche steht in `www/index.html`. Capacitor packt sie in eine Android-App (`android/`) und eine iPhone-App (`ios/`).

> **Hinweis:** In dieser Testversion funktionieren Fächer, Notizen und Kalender. Die KI-Funktionen gehen erst, wenn sie über die Claude API eingebaut sind (Phase 1 in `PLAN.md`).

## Android: APK herunterladen und installieren

Bei jeder Änderung an der App baut GitHub automatisch eine neue Testversion.

**Am einfachsten, direkt auf dem Handy:**

1. Diesen Link im Handy-Browser öffnen: https://github.com/Nihad3300/Lernhelfer-/releases/tag/test-apk
2. Unten bei **Assets** auf **Lernhelfer.apk** tippen. Die Datei wird direkt heruntergeladen, ohne ZIP.
3. Die heruntergeladene Datei öffnen. Beim ersten Mal fragt Android, ob der Browser Apps installieren darf: **Zulassen**.
4. **Installieren** tippen, fertig.

Der Link bleibt immer gleich und zeigt nach jedem Bau die neueste Version.

**Alternative über Actions** (braucht eine Anmeldung bei GitHub): Actions → neuester Lauf von „Android-Test-App bauen“ → unten bei **Artifacts** „Lernhelfer-Android-Test“ herunterladen, ZIP entpacken, `app-debug.apk` öffnen.

**„App nicht installiert“?**
- Die ZIP-Datei muss erst entpackt werden. Öffne die Datei `app-debug.apk`, nicht die ZIP.
- Bis zum 21. Dezember 2026 hatte jede APK einen anderen Schlüssel. Deshalb lässt sich eine neue APK nicht über eine alte installieren. **Einmalig:** In der alten App unter Einstellungen „Sicherung speichern“, dann die alte App deinstallieren, die neue installieren und die Sicherung laden. Seitdem haben alle APKs denselben Schlüssel (`android/app/lernhelfer-test.keystore`), und Updates klappen direkt.

Einen neuen Lauf kannst du jederzeit selbst starten: Actions → „Android-Test-App bauen“ → **Run workflow**.

## iPhone: App über den Mac installieren

Einmalig auf dem Mac:

1. **Xcode** aus dem Mac App Store installieren und einmal öffnen.
2. **Node.js 22** (oder neuer) von nodejs.org installieren.
3. Im Terminal das Repository holen:
   ```bash
   git clone https://github.com/Nihad3300/Lernhelfer-.git
   cd Lernhelfer-
   git checkout claude/lern-app-aufbau-d2wuqo
   npm install
   ```

Jedes Mal, wenn du testen willst:

1. ```bash
   git pull
   npx cap sync ios
   npx cap open ios
   ```
   Damit öffnet sich das Projekt in Xcode.
2. In Xcode links auf **App** klicken, dann **Signing & Capabilities** → bei **Team** dein Apple-Entwicklerkonto auswählen.
3. iPhone per Kabel anschließen und oben in Xcode als Ziel auswählen.
4. Auf ▶︎ (Run) klicken.
5. Beim ersten Mal auf dem iPhone den **Entwicklermodus** einschalten (Einstellungen → Datenschutz & Sicherheit → Entwicklermodus) und das Handy neu starten.

Später verteilen wir die iPhone-Version über **TestFlight**. Dann können auch Freunde testen, ohne dass ihr Handy am Mac hängt.

## Was du auf dem Handy ausprobieren solltest

- **Speichern:** Ein Fach mit Karten anlegen, die App ganz schließen (aus der App-Übersicht wischen) und wieder öffnen. Alles muss noch da sein.
- **Sicherung:** Startseite → Einstellungen → „Sicherung speichern“. Das Teilen-Menü öffnet sich, dort z. B. „In Dateien sichern“ oder Google Drive wählen. Danach mit „Sicherung laden“ die Datei wieder auswählen.
- **Erinnerungen:** In den Einstellungen einschalten und erlauben, dann einen Termin für morgen eintragen. Die Erinnerung kommt am Vortag um 17 Uhr.
