# Plan: Lernhelfer

**Entscheidung (7. Dezember 2026):** Die App wird **erst einmal nicht veröffentlicht**. Nur ich nutze sie, als Android-APK und auf dem iPhone über Xcode. Wie es danach weitergeht, entscheide ich später.

**Technik:**
- **Capacitor** macht aus der Web-App (`www/`) eine Android- und eine iPhone-App.
- **KI direkt über die Claude API:** Ich trage meinen eigenen API-Schlüssel in den Einstellungen der App ein. Er bleibt nur auf meinem Handy und kommt **nie ins Repository**. Ein eigener Server ist dafür nicht nötig.
- **Daten** bleiben auf dem Gerät, ohne Konto. An die KI geht nur der Text der jeweiligen Anfrage.

**Kosten:** Nur die KI-Anfragen, mit dem günstigen Modell Claude Haiku 5.5 meist unter 1 € im Monat. In der Anthropic Console stelle ich ein Ausgabenlimit ein (z. B. 5 €), mehr kann es dann nicht kosten. Server, Domain und Gebühren fallen weg.

Abhaken mit `[x]`.

**Stand 21. Dezember 2026 (zum Weitermachen):** Alles ist committet und auf GitHub. Heute gemacht: neuer Startbildschirm mit Pixel-Maskottchen, neues dunkles Design mit Ordner-Karten, Lernzeit und Einstellungen als eigene Seiten, Fächer als Ordner-Karten, Thema in drei Schritten (Blätter → Lernen → Test) mit KI im Hintergrund, Animationen. Die APK ist jetzt immer gleich signiert und liegt als Direkt-Download hier: https://github.com/Nihad3300/Lernhelfer-/releases/download/test-apk/Lernhelfer.apk
- **Nächster Schritt:** „KI einbauen“ (siehe unten). Ohne das erstellt die KI in der APK nichts. ⚠️ Kostet Geld: vorher API-Konto in der Anthropic Console (volljährige Person), Ausgabenlimit einstellen, Schlüssel erzeugen.
- Kostenlos möglich: Safe Areas, Ohne Internet, Kamera.
- [ ] **Pull Request** von `claude/lern-app-aufbau-d2wuqo` nach `main` von Hand anlegen: https://github.com/Nihad3300/Lernhelfer-/compare/main...claude/lern-app-aufbau-d2wuqo?expand=1 (`gh` fehlt auf dem Mac).
- Hinweis: Der GitHub-Token auf dem Mac darf keine Dateien in `.github/workflows/` ändern. Solche Änderungen über die GitHub-Webseite hochladen.

---

## Erledigt: App verbessern und Lernfunktionen

**Aufräumen und Fehler**
- [x] CSS-Schichten zusammengeführt, Schrift liegt lokal in `www/fonts/` (kein Google-Fonts-Abruf mehr)
- [x] Fehler behoben: KI-Knöpfe sperren, Text kürzen, feste Fachfarben, „Ganzes Fach“ bleibt, Speicherfehler-Hinweis, Notiz von der Startseite öffnen
- [x] Rückgängig für gelöschte Themen und Fächer

**Lernen ohne KI**
- [x] **Karteikarten speichern** pro Thema, selbst schreiben und bearbeiten
- [x] **Wiederholen mit Abständen:** „Wusste ich“ schiebt die Karte nach 1, 3, 7, 14, 30, 60 Tagen wieder nach vorn, „Nochmal“ holt sie morgen zurück. Startseite zeigt, wie viele Karten heute fällig sind.
- [x] **Lernplan bis zur Klassenarbeit:** Beim Termin Fach und Themen wählen, die App verteilt die Themen auf die Tage davor.
- [x] **Fortschritt pro Thema:** Quiz-Ergebnisse und sichere Karten als Ampel. Falsch beantwortete Fragen gezielt üben.
- [x] **Lerntimer** (25 Minuten lernen, 5 Minuten Pause) und **Lernserie** („5 Tage in Folge“). Keine Ranglisten, kein Vergleich mit anderen.
- [x] **Erinnerungen** als lokale Benachrichtigung (`@capacitor/local-notifications`): am Vortag eines Termins um 17 Uhr, täglich um 16 Uhr für Karteikarten und am Ende des Lerntimers. *Eingebaut, Test auf dem Handy steht noch aus (siehe Phase 1).*

**Mit KI**
- [x] „Erklär's mir anders“: einfacher, mit Beispiel oder als Eselsbrücke
- [x] Im Quiz bei falscher Antwort: „Warum ist das falsch?“
- [x] Abfragen mit offenen Fragen: Antwort selbst eintippen, die KI bewertet sie
- [x] KI-Karteikarten und falsche Quizfragen in die eigenen Karteikarten übernehmen

**Kleinere Verbesserungen**
- [x] Themen und Fächer umsortieren (mit ◀ ▶, Ziehen wäre eine spätere Verbesserung)
- [x] Suche über Notizen, Themen, Karteikarten und Termine
- [x] Design-Schalter: automatisch, hell oder dunkel
- [x] Notizen einem Fach zuordnen und danach filtern

---

## Phase 1: Die App für mich fertig machen

- [x] Projektstruktur mit Capacitor (`www/`, `android/`, `ios/`)
- [x] Testversion zum Herunterladen: Android-APK über GitHub Actions, iPhone über Xcode (siehe `TESTEN.md`)
- [x] Überflüssigen Code entfernt
- [x] **JavaScript in mehrere Dateien aufteilen**, damit `index.html` übersichtlich bleibt
- [x] **Speicherung absichern:** iOS kann den `localStorage` einer App löschen, wenn der Speicher knapp wird. Die App speichert deshalb zusätzlich mit `@capacitor/preferences` und nimmt beim Start den neueren Stand (`www/js/speicher.js`). *Test auf dem Handy steht noch aus.*
- [x] **Export und Import** aller Daten als Datei, z. B. für ein neues Handy (Startseite → Einstellungen → „Sicherung speichern“ / „Sicherung laden“; auf dem Handy über „Teilen“)
- [ ] **KI einbauen:** Alle KI-Aufrufe laufen über eine Funktion `callAI()`, die direkt die Claude API anspricht (statt `window.claude`). In den Einstellungen gibt es ein Feld für den API-Schlüssel. Dazu ein kurzer Hinweis, dass KI-Antworten Fehler enthalten können.
  - ⚠️ *Kostet Geld (pro Anfrage).* Vorher: API-Konto in der Anthropic Console anlegen (muss eine volljährige Person haben), Ausgabenlimit einstellen, Schlüssel erzeugen.
- [ ] Kamera: `@capacitor/camera` statt des Browser-Dateiwählers, mit deutschen Begründungstexten für die Berechtigung
- [x] App-Icon und Startbildschirm mit `@capacitor/assets`: zwei Karteikarten mit Haken auf Blau. Ändern: `assets/quelle/zeichen.svg` bearbeiten, dann `node assets/quelle/bauen.js` und `npx capacitor-assets generate --android --ios`
- [x] **Neuer Startbildschirm** (21. Dezember 2026): Pixel-Maskottchen in der Mitte mit Begrüßung und „Los geht's“-Knopf, oben Lernserie (Flamme) und fällige Karten (Blitz), darunter Schnellwahl (Karteikarten, Quiz, Notiz, Kalender, Lernzeit) und ein Feld „Frag den Lernhelfer …“. Die schwebende KI-Sprechblase ist weg; der Chat öffnet sich jetzt über dieses Feld auf der Startseite. Leichter Pixel-Look nur auf dem Startbildschirm. Das Maskottchen steht als Pixelbild in `www/js/start.js` (`MASCOT`).
- [x] **Aufgeräumt** (21. Dezember 2026): Startseite zeigt nur noch Startbildschirm, Suche und „Heute lernen“. **Lernzeit** ist ein eigener Reiter (Timer, Tagesziel, Balken für die Woche). **Einstellungen** öffnen sich über das Zahnrad oben rechts, dort gibt es jetzt auch das Tagesziel. **Fächer** hat oben eine Übersicht: Statistik-Karten, Lernfortschritt als Kreisdiagramm (sicher / am Lernen / neu) und „Heute“ (Lernziel, fällige Karten, nächster Termin).
- [x] **Neues Design für die ganze App** (21. Dezember 2026): dunkel und weich abgerundet, Systemschrift wie beim iPhone, keine harten Schatten mehr. In Fächer zeigt „Aktivität“ vier bunte Ordner-Karten mit Leuchten (Lernzeit, Lernserie, Themen, Karteikarten). Die Regeln stehen am Ende des `<style>` in `www/index.html` unter „Neues Design“.
- [x] **Fächer neu geordnet** (21. Dezember 2026): „Heute lernen“ ist von der Startseite weg. Der Reiter Fächer zeigt zuerst „Deine Fächer“ als bunte Ordner-Karten (plus Karte „Neues Fach“), darunter Aktivität, Lernfortschritt und Heute. Ein Fach öffnet sich als eigene Ansicht mit „‹ Alle Fächer“, Themen-Reitern (+ für neues Thema) und sechs Lern-Kacheln: Karteikarten, Karten erstellen, Quiz, Zusammenfassung, Test, Abfragen. Darunter steht das Material zum Thema (Text oder Foto).
- [x] **Thema in drei Schritten** (21. Dezember 2026, `www/js/thema.js`): 1. Blätter einfügen (Text oder Foto), 2. Lernen (Zusammenfassung, Karteikarten, Quiz, Abfragen), 3. Test. Sobald Material eingefügt ist, erstellt die KI im Hintergrund Zusammenfassung, Karteikarten, Quiz und Test (gespeichert unter `t.gen`). Ändert sich das Material, gibt es „Neu erstellen“. Dazu Animationen: Seiten gleiten herein, Kacheln ploppen auf, Karteikarten drehen sich, richtige/falsche Antworten wackeln, Kreisdiagramm füllt sich, Konfetti bei guten Ergebnissen. *Funktioniert in der APK erst, wenn „KI einbauen“ erledigt ist.*
- [ ] Safe Areas (Notch und Home-Leiste) für die Tab-Leiste und den Chat-Knopf prüfen
- [ ] Ohne Internet: Fächer, Karten, Notizen und Kalender funktionieren, die KI zeigt einen verständlichen Hinweis
- [ ] Auf meinen Geräten testen, auch die **Erinnerungen**
- [ ] **Repository auf privat stellen** (GitHub → Settings → General → Change repository visibility), damit nur ich Code und APK sehe

## Phase 2: Benutzen und beobachten

- [ ] Ein paar Wochen im Alltag benutzen und Wünsche oder Fehler hier notieren
- [ ] KI-Kosten in der Anthropic Console ansehen, Modell oder Limit anpassen
- [ ] Entscheiden: bleibt die App privat, gebe ich sie an Freunde weiter oder will ich sie veröffentlichen?

---

## Später, falls ich veröffentlichen will

Diese Schritte sind nur nötig, wenn die App in den App Store oder zu Google Play soll. Dann ändert sich vor allem: Der API-Schlüssel darf **nicht** mehr in der App stehen, es braucht einen eigenen Server, ein Abo für die KI-Kosten und die rechtlichen Pflichten eines Anbieters. Frühere Entscheidungen dafür: Zielgruppe Schüler auch unter 16, KI-Kosten über ein Abo per In-App-Kauf, **RevenueCat** für die Abos, Server mit Node.js und Hono in der EU.

### A. Rechtliches klären

- [ ] **Volljährigkeit:** Entwicklerkonten und Verträge für bezahlte Apps (Apple „Paid Apps Agreement“, Google-Händlerkonto) müssen von einer volljährigen Person gehalten werden. Bist du unter 18, läuft das über deine Eltern.
- [ ] **Gewerbe und Steuern:** Wer Abos verkauft, braucht in Deutschland meist eine Gewerbeanmeldung. Die Umsatzsteuer führen Apple und Google ab, die Einnahmen musst du trotzdem versteuern. Wenn nötig, kurz beim Finanzamt oder bei einer Steuerberatung nachfragen.
- [ ] **EU-Händlerstatus (DSA):** In beiden Stores als „Trader“ eintragen. Dann sind Adresse, Telefon und E-Mail öffentlich sichtbar.
- [ ] **Datenschutz bei Minderjährigen (DSGVO):** Festlegen, auf welcher Rechtsgrundlage die Arbeitsblatt-Texte an den Server und an Anthropic (USA) gehen. Bei unter 16-Jährigen ist dafür eventuell die Einwilligung der Eltern nötig. *Empfehlung: von jemandem mit Datenschutzerfahrung prüfen lassen.*
- [ ] **Anthropic-Regeln für Minderjährige:** Für Apps, die Claude Minderjährigen anbieten, verlangt Anthropic zusätzliche Schutzmaßnahmen. Die Nutzungsrichtlinien lesen und die Vorgaben in den Plan übernehmen. Außerdem den Auftragsverarbeitungsvertrag (DPA) von Anthropic prüfen.
- [ ] **Entscheidung Mindestalter:** Unter 13 löst zusätzlich Googles *Families Policy* aus. Bei Apple wäre dann die *Kids-Kategorie* sinnvoll, mit Elternsperre vor Käufen und Links und ohne Analyse-Tools von Drittanbietern. *Empfehlung: Mindestalter 13, wenn das zu deiner Zielgruppe passt.*
- [ ] Datenschutzerklärung und Impressum schreiben und auf einer eigenen Webseite veröffentlichen. Beide Stores verlangen eine öffentliche Link-Adresse dafür.

### B. Code für die Veröffentlichung

- [ ] `callAI()` (aus Phase 1) auf den eigenen Server umstellen statt direkt auf die Claude API. Der API-Schlüssel darf dann nicht mehr in der App stehen.
- [ ] **Keine fertigen Prompts aus der App schicken.** Die App sendet nur die Art der Anfrage (Zusammenfassung, Quiz, Karteikarten, Test, Frage, Chat) und das Material. Den Prompt baut der Server. So kann niemand den Server als kostenlosen KI-Zugang missbrauchen.
- [ ] **„Antwort melden“-Knopf** bei jeder KI-Antwort. Google verlangt so etwas für Apps mit KI-generierten Inhalten.

### C. Eigener KI-Server

- [ ] Server mit Node.js und Hono, ein Endpunkt `POST /ai`.
- [ ] Claude-API-Schlüssel nur als geheime Umgebungsvariable auf dem Server, niemals in der App.
- [ ] Prompts aus der App auf den Server verschieben, inklusive Sicherheitsregeln für junge Nutzer (nur Lernthemen, altersgerecht, nichts erfinden).
- [ ] Modell wählen: ein günstiges, schnelles Claude-Modell für Karteikarten und Quiz, für den Abschlusstest eventuell ein stärkeres. Kosten pro Anfrage messen.
- [ ] Eingaben begrenzen: Textlänge (die App kürzt schon auf 30 000 Zeichen), Bildgröße und Anzahl der Bilder.
- [ ] **Abo-Prüfung:** Bei jeder Anfrage über RevenueCat prüfen, ob die anonyme Nutzer-ID ein aktives Abo hat (siehe E).
- [ ] **Limits pro Nutzer und Tag**, auch mit Abo, damit die Kosten planbar bleiben.
- [ ] Missbrauchsschutz: Apple *App Attest* und Google *Play Integrity* prüfen, ob die Anfrage wirklich aus deiner App kommt.
- [ ] Datensparsamkeit: Arbeitsblatt-Inhalte nicht speichern und nicht loggen.
- [ ] Hosting in der EU, z. B. ein kleiner Server in Deutschland. HTTPS mit eigener Domain.
- [ ] Ausgabenlimit und Warn-E-Mail in der Anthropic Console einstellen.

### D. Native Apps fertig machen

- [x] Capacitor eingerichtet, App-ID `de.lernhelfer.app` (lässt sich später nicht mehr ändern)
- Kamera, Icon, Safe Areas, Offline-Hinweis und Gerätetests stehen jetzt in Phase 1.

### E. Abo einrichten

- [ ] In App Store Connect und in der Play Console: Abo-Produkte anlegen (z. B. monatlich und jährlich), dazu Preise und eventuell eine Gratis-Testphase.
- [ ] Bankdaten und Steuerformulare in beiden Konsolen hinterlegen. Ohne sie lassen sich Abos nicht freischalten.
- [ ] RevenueCat-Projekt anlegen, beide Stores verbinden und eine Berechtigung `pro` definieren.
- [ ] Plugin `@revenuecat/purchases-capacitor` in die App einbauen. Dazu eine Abo-Seite mit Preis, Laufzeit, „Käufe wiederherstellen“ und Links zu Datenschutz und Nutzungsbedingungen (Apple verlangt das alles).
- [ ] Entscheiden, was ohne Abo geht: Notizen, Kalender und Fächer kostenlos, die KI nur mit Abo (eventuell ein paar Gratis-Anfragen zum Ausprobieren).
- [ ] Mit Sandbox-Testkonten (Apple) und Lizenztestern (Google) Käufe testen.

### F. Testphase

- [ ] **iOS:** Build über Xcode in App Store Connect hochladen und mit TestFlight testen.
- [ ] **Android:** Neue private Entwicklerkonten bei Google müssen vor der Veröffentlichung einen **geschlossenen Test mit mindestens 12 Testern über 14 Tage** durchführen. Früh starten, Tester z. B. aus der Klasse suchen (bei Minderjährigen mit Einverständnis der Eltern).
- [ ] Feedback einarbeiten und die KI-Kosten pro Nutzer beobachten.

### G. Store-Einträge

- [ ] Name, Untertitel, Beschreibung, Schlüsselwörter, Kategorie „Bildung“.
- [ ] Screenshots für die geforderten Bildschirmgrößen (iPhone, eventuell iPad, Android-Handy).
- [ ] **Apple:** Altersfreigabe-Fragebogen ausfüllen, „App-Datenschutz“-Angaben machen, Datenschutzlink eintragen.
- [ ] **Google:** Inhaltsfreigabe (IARC), Zielgruppe und Inhalte, **Datensicherheit**-Formular, Datenschutzlink, Erklärung zu KI-Inhalten.
- [ ] Vor dem ersten Senden an die KI um Zustimmung bitten und dabei klar sagen, dass Daten an einen externen KI-Anbieter gehen (Apple-Richtlinie 5.1.2).
- [ ] Hinweise für die Prüfer schreiben: wie man das Abo testet und wo die KI-Funktionen sind.

### H. Veröffentlichung und Betrieb

- [ ] Zur Prüfung einreichen. Bei Ablehnung die Begründung lesen, gemeinsam korrigieren und neu einreichen.
- [ ] Nach dem Start: Serverfehler und KI-Kosten im Blick behalten, Limits und Preise anpassen.
- [ ] Updates: Änderungen am Web-Code mit `npx cap sync` übernehmen, neue Versionsnummer vergeben und neu einreichen.
