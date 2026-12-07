# KAIZEN 改善 – Trainingslogbuch (PWA)

„Kaizen“ heißt ständige Verbesserung – passend zum Motto „1% better everyday“.

Mobiloptimierte, installierbare Trainingslogbuch-App auf Deutsch. HTML, CSS und Vanilla JavaScript – ohne Frameworks, ohne Backend.

## Starten
Die App muss über HTTP(S) ausgeliefert werden, damit Service Worker und Installation funktionieren:

```bash
cd overdrive
python3 -m http.server 8080
# dann http://localhost:8080 öffnen
```

Für die Installation auf dem Smartphone auf einem beliebigen statischen Hosting mit HTTPS ablegen
(z. B. GitHub Pages, Netlify) und über „Zum Startbildschirm hinzufügen“ bzw. „App installieren“ installieren.

## Struktur
- `index.html` – App-Gerüst, Kopfzeile mit KAIZEN-Emblem und Rang-Karte, untere Navigation (Torii · Katana · Quests)
- `css/app.css` – Anime-„System“-Design: Nachtindigo, System-Cyan, Sakura-Pink, XP-Gold; HUD-Fenster mit Eckklammern, Fokuslinien, Kanji (Chakra Petch + Manrope + DM Mono)
- `fonts/` – selbst gehostete Schriften (offline verfügbar)
- `assets/` – KAIZEN-Emblem (`kaizen-logo.svg`) und App-Icons, Navigationsgrafiken, Quest-Symbole, Rang-Abzeichen E–SSS
- `assets/muscles/` – Muskelbilder je Muskelgruppe (WebP)
- `js/data.js` – Muskeln, 91 Übungen mit Varianten und Ausführungshinweisen, Beispielvorlagen, Ränge
- `js/muscles.js` – Zuordnung Muskel → Bild und Muskel-Kacheln (Trainingsintensität, Haupt-/Hilfsmuskeln)
- `js/app.js` – Logik: Training, Vorlagen, Bibliothek, Fortschritt, Quests, XP, Speicherung
- `sw.js`, `manifest.webmanifest` – PWA (Offline-Cache, installierbar)

## Quests & Ränge
- Täglich 3 Tagesquests (Körpergewicht/Ausdauer, selbst abhaken) und 2 Trainingsquests (aus den heute gespeicherten Einheiten berechnet).
- Jede Quest bringt pro Tag einmal XP und lässt sich am selben Tag rückgängig machen. Mengen steigen pro Rang um 10 %.
- Höchstens ein Tag pro Woche mit Critical Quest (doppelte Menge, vierfache XP).
- Rang E → SSS ergibt sich nur aus der XP-Summe.

## Übernahme alter Daten
Läuft die App auf derselben Domain wie die Vorgängerversion, werden deren Daten (`replog-*`) beim ersten Start einmalig übernommen.

## Datenspeicherung
Alles liegt ausschließlich lokal im `localStorage` des Browsers, getrennt nach Schlüsseln (`overdrive.*.v1`):
Trainings, laufende Einheit, eigene Übungen, Übungsanpassungen, ausgeblendete Übungen, Vorlagen,
ausgeblendete Vorlagen, Einstellungen (Pausen-Timer), Spielstand (XP-Buch, Streak). Keine Cloud-Synchronisierung.
In den Einstellungen kann man eine Sicherungsdatei (JSON) exportieren und importieren.

## Umzug von der alten App (trainwithoverdrive.netlify.app)
1. Den Inhalt dieses Ordners (bzw. `kaizen-netlify.zip`) im bestehenden Netlify-Projekt veröffentlichen: Netlify → Projekt → Deploys → Datei/Ordner in das Upload-Feld ziehen.
2. Die vorhandene Verknüpfung auf dem Home-Bildschirm öffnen, schließen und noch einmal öffnen (beim ersten Start lädt der Service Worker die neue Version).
3. KAIZEN übernimmt beim ersten Start automatisch: Trainings, XP und Quest-Tage, eigene und geänderte Übungen, ausgeblendete Übungen/Vorlagen, eigene Vorlagen und die Pausenzeit. Die alten Daten bleiben unverändert gespeichert.
4. Optional für das neue Icon: Einstellungen → Sicherung exportieren (Teilen → „In Dateien sichern“), dann die Seite in Safari erneut „Zum Home-Bildschirm“ hinzufügen und dort die Sicherung importieren. Die alte Verknüpfung erst danach löschen.
