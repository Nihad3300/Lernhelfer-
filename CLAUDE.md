# Lernhelfer: Hinweise für Claude

Lern-App für die Schule (Fächer, Themen, Karteikarten, Quiz, Notizen, Kalender, KI-Hilfe). Der Nutzer ist Schüler und baut seine erste App. Er nutzt sie erst einmal nur selbst (Android-APK, iPhone über Xcode). Veröffentlichen kommt vielleicht später.

## So arbeiten wir
- **Immer auf Deutsch antworten**, einfach und ohne Fachchinesisch.
- **Tokens sparen:** nur die Dateien lesen, die man für die Aufgabe braucht. Im Browser testen und Screenshots nur, wenn es nötig ist oder der Nutzer darum bittet.
- **Vor allem, was Geld kostet, warnen** und die Kosten nennen, z. B. den eigenen Claude-API-Schlüssel beim Schritt „KI einbauen“. Nichts Kostenpflichtiges ohne Zustimmung anlegen.
- API-Schlüssel und Passwörter gehören nie ins Repository.
- Fortschritt steht in `PLAN.md`. Erledigte Punkte dort abhaken.

## Aufbau
- `www/index.html`: HTML und CSS (Farben als CSS-Variablen in `:root`, dazu ein Dunkelmodus)
- `www/js/`: klassische Skripte ohne Build-Schritt und ohne Module. Sie teilen globale Variablen, deshalb ist die Reihenfolge in `index.html` wichtig: core → speicher → faecher → ki → lernen → thema → notizen → kalender → start → erinnerungen → app
  - `core.js`: Daten (`state`, `save()`, `useData()`), Hilfen (`el()`, `$`, `toast()`, Datum)
  - `speicher.js`: sicheres Speichern mit @capacitor/preferences, Sicherung exportieren und importieren
  - `faecher.js`: Fächer und Themen · `ki.js`: KI-Funktionen und Chat · `lernen.js`: Karteikarten, Fortschritt, Lernplan, Timer
  - `thema.js`: ein Thema in drei Schritten (Blätter → Lernen → Test), KI erstellt den Lernstoff im Hintergrund
  - `notizen.js`, `kalender.js` · `start.js`: Startseite, Navigation, Suche, Einstellungen · `erinnerungen.js`: Benachrichtigungen
- Daten liegen im `localStorage` unter `lernhelfer-v1` und zusätzlich in Capacitor Preferences.
- Die KI nutzt im Moment `window.claude` (funktioniert nur auf claude.ai, nicht in der APK). Geplant ist `callAI()` mit eigenem API-Schlüssel (siehe PLAN.md).
- Capacitor 8 (`android/`, `ios/`), App-ID `de.lernhelfer.app`. Nach Änderungen in `www/`: `npx cap copy`. Nach neuen Plugins: `npx cap sync`.
- Icon und Startbild: `assets/quelle/` (siehe PLAN.md)

## Technik auf diesem Mac
- Node liegt in `/usr/local/bin`: in Bash zuerst `export PATH="/usr/local/bin:$PATH"`.
- Vorschau im Browser: `python3 -m http.server 8765` im Ordner `www`.
- Branch `claude/lern-app-aufbau-d2wuqo`. Commits mit `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit`. Nur committen und pushen, wenn der Nutzer es möchte.
- Bei jedem Push mit Änderungen in `www/` oder `android/` baut GitHub Actions die APK (Artifact „Lernhelfer-Android-Test“). Startet der Bau nicht von selbst: unter Actions „Run workflow“ wählen.
