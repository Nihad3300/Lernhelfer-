# Plan: Lernhelfer in den App Store und zu Google Play

**Ausgangslage:** eine HTML-Datei (`lernhelfer.html`), deren KI über `window.claude` läuft. Das gibt es nur auf claude.ai, in einer Store-App fehlt es.

**Entscheidungen bisher:**
- Mac, Apple-Entwicklerkonto und Google-Play-Konto sind vorhanden.
- Zielgruppe: Schüler, **auch unter 16**.
- KI-Kosten: **Abo per In-App-Kauf**.
- Daten: **bleiben nur auf dem Gerät**, ohne Konto. Der Server bekommt nur den Text für die jeweilige KI-Anfrage.

**Gewählte Technik (Empfehlung):**
- **Capacitor** macht aus der Web-App eine iOS- und eine Android-App. Der vorhandene Code bleibt fast komplett erhalten.
- Ein **kleiner eigener Server** (Node.js mit Hono, gehostet in der EU) hält den Claude-API-Schlüssel geheim und spricht mit der KI.
- **RevenueCat** übernimmt die Abos bei Apple und Google. Der Server fragt dort nach, ob jemand ein aktives Abo hat.

Abhaken mit `[x]`. Wir arbeiten die Phasen der Reihe nach ab.

---

## Phase 0: Rechtliches klären (vor allem anderen)

- [ ] **Volljährigkeit:** Entwicklerkonten und Verträge für bezahlte Apps (Apple „Paid Apps Agreement“, Google-Händlerkonto) müssen von einer volljährigen Person gehalten werden. Bist du unter 18, läuft das über deine Eltern.
- [ ] **Gewerbe und Steuern:** Wer Abos verkauft, braucht in Deutschland meist eine Gewerbeanmeldung. Die Umsatzsteuer führen Apple und Google ab, die Einnahmen musst du trotzdem versteuern. Wenn nötig, kurz beim Finanzamt oder bei einer Steuerberatung nachfragen.
- [ ] **EU-Händlerstatus (DSA):** In beiden Stores als „Trader“ eintragen. Dann sind Adresse, Telefon und E-Mail öffentlich sichtbar.
- [ ] **Datenschutz bei Minderjährigen (DSGVO):** Festlegen, auf welcher Rechtsgrundlage die Arbeitsblatt-Texte an den Server und an Anthropic (USA) gehen. Bei unter 16-Jährigen ist dafür eventuell die Einwilligung der Eltern nötig. *Empfehlung: von jemandem mit Datenschutzerfahrung prüfen lassen.*
- [ ] **Anthropic-Regeln für Minderjährige:** Für Apps, die Claude Minderjährigen anbieten, verlangt Anthropic zusätzliche Schutzmaßnahmen. Die Nutzungsrichtlinien lesen und die Vorgaben in den Plan übernehmen. Außerdem den Auftragsverarbeitungsvertrag (DPA) von Anthropic prüfen.
- [ ] **Entscheidung Mindestalter:** Unter 13 löst zusätzlich Googles *Families Policy* aus. Bei Apple wäre dann die *Kids-Kategorie* sinnvoll, mit Elternsperre vor Käufen und Links und ohne Analyse-Tools von Drittanbietern. *Empfehlung: Mindestalter 13, wenn das zu deiner Zielgruppe passt.*
- [ ] Datenschutzerklärung und Impressum schreiben und auf einer eigenen Webseite veröffentlichen. Beide Stores verlangen eine öffentliche Link-Adresse dafür.

## Phase 1: Code vorbereiten

- [x] Projektstruktur anlegen: `www/index.html` (bisher `lernhelfer.html`), Capacitor mit `android/` und `ios/` (`server/` folgt in Phase 2)
- [x] Testversion zum Herunterladen: Android-APK über GitHub Actions, iPhone über Xcode (siehe `TESTEN.md`)
- [ ] Alle KI-Aufrufe (`ask()`, `gen()`, `chatSend()`) über **eine** Funktion `callAI(art, daten)` leiten. Diese ruft per `fetch` den eigenen Server auf statt `window.claude`.
- [ ] **Keine fertigen Prompts aus der App schicken.** Die App sendet nur die Art der Anfrage (Zusammenfassung, Quiz, Karteikarten, Test, Frage, Chat) und das Material. Den Prompt baut der Server. So kann niemand den Server als kostenlosen KI-Zugang missbrauchen.
- [ ] Überflüssigen Code entfernen (z. B. die nie ausgeführte Zeile `void (() => ask(…))`).
- [ ] Speicherung absichern: iOS kann den `localStorage` einer App-WebView löschen, wenn der Speicher knapp wird. Daten deshalb mit `@capacitor/preferences` bzw. `@capacitor/filesystem` speichern.
- [ ] Export und Import der Daten als Datei, damit beim Gerätewechsel nichts verloren geht. Es gibt ja kein Konto.
- [ ] Hinweis in der App, dass die Antworten von einer KI kommen und Fehler enthalten können.
- [ ] **„Antwort melden“-Knopf** bei jeder KI-Antwort. Google verlangt so etwas für Apps mit KI-generierten Inhalten.

## Phase 2: Eigener KI-Server

- [ ] Server mit Node.js und Hono, ein Endpunkt `POST /ai`.
- [ ] Claude-API-Schlüssel nur als geheime Umgebungsvariable auf dem Server, niemals in der App.
- [ ] Prompts aus der App auf den Server verschieben, inklusive Sicherheitsregeln für junge Nutzer (nur Lernthemen, altersgerecht, nichts erfinden).
- [ ] Modell wählen: ein günstiges, schnelles Claude-Modell für Karteikarten und Quiz, für den Abschlusstest eventuell ein stärkeres. Kosten pro Anfrage messen.
- [ ] Eingaben begrenzen: Textlänge (die App kürzt schon auf 30 000 Zeichen), Bildgröße und Anzahl der Bilder.
- [ ] **Abo-Prüfung:** Bei jeder Anfrage über RevenueCat prüfen, ob die anonyme Nutzer-ID ein aktives Abo hat (siehe Phase 3).
- [ ] **Limits pro Nutzer und Tag**, auch mit Abo, damit die Kosten planbar bleiben.
- [ ] Missbrauchsschutz: Apple *App Attest* und Google *Play Integrity* prüfen, ob die Anfrage wirklich aus deiner App kommt.
- [ ] Datensparsamkeit: Arbeitsblatt-Inhalte nicht speichern und nicht loggen.
- [ ] Hosting in der EU, z. B. ein kleiner Server in Deutschland. HTTPS mit eigener Domain.
- [ ] Ausgabenlimit und Warn-E-Mail in der Anthropic Console einstellen.

## Phase 3: Abo einrichten

- [ ] In App Store Connect und in der Play Console: Abo-Produkte anlegen (z. B. monatlich und jährlich), dazu Preise und eventuell eine Gratis-Testphase.
- [ ] Bankdaten und Steuerformulare in beiden Konsolen hinterlegen. Ohne sie lassen sich Abos nicht freischalten.
- [ ] RevenueCat-Projekt anlegen, beide Stores verbinden und eine Berechtigung `pro` definieren.
- [ ] Plugin `@revenuecat/purchases-capacitor` in die App einbauen. Dazu eine Abo-Seite mit Preis, Laufzeit, „Käufe wiederherstellen“ und Links zu Datenschutz und Nutzungsbedingungen (Apple verlangt das alles).
- [ ] Entscheiden, was ohne Abo geht: Notizen, Kalender und Fächer kostenlos, die KI nur mit Abo (eventuell ein paar Gratis-Anfragen zum Ausprobieren).
- [ ] Mit Sandbox-Testkonten (Apple) und Lizenztestern (Google) Käufe testen.

## Phase 4: Native Apps mit Capacitor bauen

- [ ] Capacitor installieren, App-ID festlegen (z. B. `de.deinname.lernhelfer`). Die ID lässt sich später nicht mehr ändern.
- [ ] Plattformen hinzufügen: `npx cap add ios` und `npx cap add android`.
- [ ] Kamera und Fotos: `@capacitor/camera` statt des Browser-Dateiwählers. Begründungstexte für die Berechtigungen auf Deutsch (z. B. `NSCameraUsageDescription` bei iOS).
- [ ] App-Icon und Startbildschirm mit `@capacitor/assets` erzeugen.
- [ ] Safe Areas (Notch und Home-Leiste) für die untere Tab-Leiste und den Chat-Knopf prüfen.
- [ ] Ohne Internet: Notizen, Kalender und Fächer müssen funktionieren, die KI zeigt dann einen verständlichen Hinweis.
- [ ] Auf echten Geräten testen (ein iPhone und ein Android-Handy).

## Phase 5: Testphase

- [ ] **iOS:** Build über Xcode in App Store Connect hochladen und mit TestFlight testen.
- [ ] **Android:** Neue private Entwicklerkonten bei Google müssen vor der Veröffentlichung einen **geschlossenen Test mit mindestens 12 Testern über 14 Tage** durchführen. Früh starten, Tester z. B. aus der Klasse suchen (bei Minderjährigen mit Einverständnis der Eltern).
- [ ] Feedback einarbeiten und die KI-Kosten pro Nutzer beobachten.

## Phase 6: Store-Einträge

- [ ] Name, Untertitel, Beschreibung, Schlüsselwörter, Kategorie „Bildung“.
- [ ] Screenshots für die geforderten Bildschirmgrößen (iPhone, eventuell iPad, Android-Handy).
- [ ] **Apple:** Altersfreigabe-Fragebogen ausfüllen, „App-Datenschutz“-Angaben machen, Datenschutzlink eintragen.
- [ ] **Google:** Inhaltsfreigabe (IARC), Zielgruppe und Inhalte, **Datensicherheit**-Formular, Datenschutzlink, Erklärung zu KI-Inhalten.
- [ ] Vor dem ersten Senden an die KI um Zustimmung bitten und dabei klar sagen, dass Daten an einen externen KI-Anbieter gehen (Apple-Richtlinie 5.1.2).
- [ ] Hinweise für die Prüfer schreiben: wie man das Abo testet und wo die KI-Funktionen sind.

## Phase 7: Veröffentlichung und Betrieb

- [ ] Zur Prüfung einreichen. Bei Ablehnung die Begründung lesen, gemeinsam korrigieren und neu einreichen.
- [ ] Nach dem Start: Serverfehler und KI-Kosten im Blick behalten, Limits und Preise anpassen.
- [ ] Updates: Änderungen am Web-Code mit `npx cap sync` übernehmen, neue Versionsnummer vergeben und neu einreichen.
