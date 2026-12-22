# StudyOS

Dein persönliches Betriebssystem für das Informatikstudium: Module, Aufgaben, Kalender, Dateien, Notizen und Prüfungen in einer App.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · Lucide · Framer Motion · Recharts · Supabase (PostgreSQL, Auth, Storage, RLS)

## Schnellstart

```bash
npm install
npm run dev
```

Dann <http://localhost:3000> öffnen.

Ohne Supabase-Zugangsdaten läuft StudyOS im **lokalen Modus**: Alle Daten liegen nur in diesem Browser (localStorage, Dateien in IndexedDB). Beim ersten Start werden Demodaten geladen. Sie sind überall als „Demodaten“ markiert und lassen sich unter *Einstellungen → Demodaten entfernen* vollständig löschen.

## Supabase einrichten (dauerhafte Speicherung mit Login)

1. Projekt auf <https://supabase.com> anlegen.
2. Im SQL-Editor nacheinander die Dateien in `supabase/migrations/` ausführen:
   - `0001_init.sql` legt alle Tabellen, Row Level Security, Trigger und den privaten Storage-Bucket `documents` an.
   - `0002_learning.sql` ergänzt Karteikarten-Typen und FSRS-Felder, Session-Notizen und die Tabelle `plan_items` (Daily Planner).
   - `0003_projects.sql` ergänzt Projektzuordnung für Aufgaben, Notizen, Dateien und Snippets, Meilenstein-Reihenfolge und Modulnoten.
   - `0004_grants.sql` gibt angemeldeten Nutzern Zugriff auf die Tabellen (neue Supabase-Projekte vergeben das nicht mehr automatisch; ohne diese Datei kommt Fehler 42501).
   - `0005_lecture_links_status.sql` entfernt den Aufgabenstatus „Wartet“ (bestehende Aufgaben werden „In Bearbeitung“) und ergänzt Links bei Vorlesungen.
   - `0006_lecture_understanding.sql` speichert das Verständnis je Vorlesung (Noch unklar / Teilweise verstanden / Sitzt).
   - `0007_calendar_feed.sql` ergänzt das Kalender-Abo (geheimer Link je Nutzer und die Funktion `calendar_feed()`).
   - `0008_calendar_feed_timetable.sql` nimmt Stundenplan und alle Kalendertermine ins Abo auf.
   - `0009_document_understanding.sql` speichert das Verständnis je Datei und übernimmt die bisherigen Vorlesungsbewertungen auf deren Dateien.
3. `.env.example` nach `.env.local` kopieren und unter *Project Settings → API* die Werte eintragen:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=…
   ```
4. `npm run dev` neu starten. Es erscheint ein Login (E-Mail + Passwort über Supabase Auth). Nach der Registrierung kannst du unter *Einstellungen* Demodaten laden.

Daten aus dem lokalen Modus werden dabei nicht automatisch übertragen. Exportiere sie vorher unter *Einstellungen → Backup*.

### Online stellen (kostenlos: Vercel Hobby + Supabase Free)

1. Supabase wie oben einrichten. Als Key funktioniert der „Publishable key“ (`sb_publishable_…`) oder der alte „anon“-Key – beide kommen in `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Code in ein privates GitHub-Repository pushen.
3. Auf <https://vercel.com> mit GitHub anmelden (Hobby-Plan), *Add New → Project*, Repository importieren, unter *Environment Variables* die beiden `NEXT_PUBLIC_SUPABASE_*`-Werte eintragen, *Deploy*.
4. In Supabase unter *Authentication → URL Configuration* die Vercel-Adresse als *Site URL* eintragen (sonst führen Bestätigungsmails auf `localhost`).
5. Nach der eigenen Registrierung unter *Authentication → Sign In / Providers* „Allow new users to sign up“ ausschalten, damit niemand sonst Konten anlegt.
6. Lokale Daten mitnehmen: lokal *Einstellungen → Backup exportieren*, online einloggen, *Backup importieren*. Hochgeladene Dateien sind nicht im Backup und müssen neu hochgeladen werden.

Free-Plan: Supabase pausiert Projekte nach 7 Tagen ohne Datenbankaktivität (Warnmail vorher, im Dashboard mit einem Klick wieder aktivierbar). Kein automatisches Backup im Free-Plan – regelmäßig selbst exportieren.

### Sicherheit

- Jede Tabelle hat Row Level Security: Nutzer sehen und ändern nur eigene Zeilen (`user_id = auth.uid()`).
- Fremdschlüssel sind zusammengesetzt (`id, user_id`), damit sich keine Zeilen anderer Nutzer verknüpfen lassen.
- Dateien liegen im privaten Bucket unter `<user_id>/…` und werden nur über kurzlebige Signed URLs (10 min) geöffnet.
- Der Anon Key ist öffentlich vorgesehen; geheime Schlüssel (z. B. für einen späteren KI-Assistenten) gehören nur in serverseitige Variablen ohne `NEXT_PUBLIC_`.
- Markdown wird ohne rohes HTML gerendert (kein XSS über Notizen).

## Was funktioniert (Phase 1–6, ohne KI)

| Bereich | Funktionen |
|---|---|
| Layout | Einklappbare Sidebar, mobile Navigation, Topbar mit Suche, Quick Add, Benachrichtigungen, Profilmenü, Dark/Light Mode |
| Command Palette | `⌘K` / `Strg K`: Suche über Module, Aufgaben, Wissensseiten und Notizen (Volltext), Dateien, Prüfungen, Termine + Aktionen |
| Dashboard | Begrüßung, 6 Kennzahlen, Today's Focus (regelbasiert), Deadlines, Modulkarten, Lernzeit-Chart, Lernserie + Aktivitäts-Heatmap, nächste Prüfung, Quick Actions, zuletzt bearbeitet |
| Module | Anlegen, bearbeiten, archivieren, löschen; Detailseite mit 10 Tabs |
| Aufgaben | Liste, Kanban mit Drag-and-drop, Kalender, nach Modul, nach Priorität; Teilaufgaben, wöchentliche Wiederholung, Abgaben, Archiv, Filter |
| Kalender | Tag, Woche, Monat, Semester; Abgaben und Prüfungen eingeblendet; Farben pro Modul |
| Kalender-Abo | Geheimer `webcal://`-Link (*Einstellungen → Kalender-Abo* oder *Kalender → Apple Kalender*): Stundenplan (wöchentliche Serien), Termine, offene Aufgaben mit Datum (ganztägig, Erinnerung am Vortag 9 Uhr), Abgaben und Prüfungen erscheinen automatisch in Apple Kalender, Google Kalender oder Outlook; erledigte Aufgaben verschwinden. Link jederzeit neu erzeugbar. Nur mit Supabase |
| Stundenplan | Wöchentliche Veranstaltungen mit Raum, Dozent, Zeitraum |
| Dateien | Upload (auch Drag-and-drop), Inbox, Zuordnung zu Modul/Vorlesung/Kategorie, Vorschau (PDF, Bilder, Text, Markdown), Download, Umbenennen, Verschieben, Favoriten, Suche, Sortierung |
| Knowledge Base | Wissensseiten pro Modul als Themenbaum (Unterseiten), Arten (Definition, Zusammenfassung, Formel, Code …), Wissensstatus (nicht gelernt … prüfungssicher), interne Links `[[Titel]]` bzw. `[[Titel\|Text]]` mit Auswahl beim Tippen von `[[`, Backlinks, Umbenennen passt Links an, fehlende Seiten per Klick anlegen, interaktiver Wissensgraph (ziehen, zoomen, filtern), Volltextsuche, Bilder und Dateianhänge, Export `.md`; Themenübersicht je Modul |
| Notizen | Markdown-Editor mit Live-Vorschau, Tabellen, Checklisten, Code, LaTeX, Autosave, Tags, Anheften, Import/Export `.md` |
| Prüfungen | Countdown, Vorbereitungsstand, Themen, Lernvorschlag; Prüfungsvorbereitung mit Themenstatus (aus der Knowledge Base), Themenliste als Wissensseiten anlegen, automatischer Lernplan bis zur Prüfung (Minuten pro Tag einstellbar, letzter Tag = Wiederholung), Übernahme in den Daily Planner |
| Daily Planner | Tageszeitleiste 6–23 Uhr mit Terminen aus dem Kalender, Vorschläge (Aufgaben, schwache Themen vor Prüfungen, fällige Karteikarten, Pause) per Drag-and-drop oder +, Blöcke verschieben/verlängern/abhaken/löschen, Session direkt im Study Mode starten, Tagesabschluss (Lernzeit, Erledigtes, Offenes auf morgen verschieben, Vorschläge für morgen) |
| Karteikarten | Typen Frage/Antwort, Code, Multiple Choice, Wahr/Falsch, Lückentext `{{…}}`; Markdown, Code, LaTeX, Bilder; Zuordnung zu Modul, Wissensseite, Thema, Tags; Statistik je Modul (fällig, neu, schwierig, gelernt) |
| Lernen (FSRS) | Spaced Repetition mit `ts-fsrs`: Antwort aufdecken (Leertaste), bewerten mit 1–4, Intervall-Vorschau je Button, jede Bewertung wird gespeichert |
| Quiz | Zufällige Auswahl nach Modul/Typ, automatische Prüfung bei MC, Wahr/Falsch und Lückentext, Selbsteinschätzung bei Freitext und Code, Auswertung mit Fehlerliste; ändert die Wiederholungstermine nicht |
| Pomodoro & Study Mode | 25/5/15 (anpassbar), Start, Pause, Fortsetzen, Abbrechen, Abschließen; läuft seitenübergreifend weiter (Timer in der Topbar), Ton und optional Desktop-Hinweis; Session mit Modul, Aufgabe, Lernziel und Notizen wird automatisch als Lernzeit gespeichert; Study Mode als Vollbild-Fokusansicht |
| Ziele | Lernziele pro Modul und Semester/persönlich, Zieldatum, Fortschritt, „erreicht“ |
| Lernstatistiken | Lernzeit pro Woche/Monat/Modul, erledigte Aufgaben, wiederholte Karten, Streak-Heatmap, ECTS-Fortschritt, Ziele; Hinweis, wenn Demodaten enthalten sind |
| Programmierprojekte | Status, Priorität, Deadline, Team, Modul, GitHub-Link; Meilensteine; Fortschritt aus Meilensteinen + Aufgaben; Tabs für Aufgaben, Markdown-Dokumentation (Autosave), Dateien, Notizen, Snippets |
| Code Snippets | Java, Python, JS/TS, C/C++, SQL, HTML, CSS, Bash, JSON; eigenes Syntax-Highlighting ohne Zusatzpaket (auch in Markdown-Codeblöcken), Kopieren, Suche, Filter nach Sprache/Modul |
| Developer Toolkit | Regex-Tester mit Gruppen, JSON-Formatter/Validator, Base64, Markdown-Vorschau, SQL-Notizen (= SQL-Snippets), Git-Befehle, Formelsammlung (= Wissensseiten vom Typ Formel); alles lokal im Browser |
| GitHub | Übersicht der Projekte mit Repository-Link und offenen Aufgaben. Nur Links – keine GitHub-API, kein Token |
| Semester & Archiv | Semester anlegen, als aktuell setzen, archivieren/wiederherstellen; Detailseite mit Modulen, Unterlagen, Abgaben, Prüfungen, Notizen, Projekten, Lernstatistik; Modulnoten mit ECTS-gewichtetem Schnitt. Archivieren löscht nie Daten |
| Import | JSON-Backup wieder einspielen (ergänzt nur, nichts wird überschrieben), Kalender aus `.ics` (z. B. Hochschul-Stundenplan, wöchentliche Serien), Karteikarten aus CSV oder Anki-Textexport |
| Einstellungen | Anzeigename, Theme, Speichermodus, Demodaten, JSON-Backup Export/Import, Tastenkürzel |

**Today's Focus** ist transparent regelbasiert (`src/lib/priority.ts`): Priorität, Fälligkeit, Aufwand, Wichtigkeit des Moduls, nahe Prüfungen und Lernstand ergeben Punkte; jede Empfehlung zeigt ihre Gründe. Lernvorschläge verteilen die offene Vorbereitung (Annahme: 20 h je Prüfung) auf die verbleibenden Tage.

## Nicht eingerichtet: KI-Assistent

Der KI-Assistent ist in der Sidebar als „optional“ markiert und **funktioniert nicht**, solange kein API-Key hinterlegt ist. Ein Anthropic-API-Key wird separat vom Claude-Abo abgerechnet. Vorbereitet sind die pgvector-Tabelle `document_chunks` und die Funktion `match_chunks()` im Schema (für RAG über eigene Unterlagen). Für den Einbau braucht es eine serverseitige Route mit einem Key ohne `NEXT_PUBLIC_`-Präfix.

## Bekannte Grenzen

- Kalender-Abo: Der Kalender holt Änderungen selbst ab (Apple: je nach Einstellung alle 5 Minuten bis wöchentlich, auf dem iPhone oft nur alle paar Stunden). Termine lassen sich dort nur lesen, nicht bearbeiten.

- ICS-Import: Zeiten mit `TZID` werden als lokale Zeit gelesen; nur wöchentliche Serien werden übernommen (andere Regeln nur als erster Termin), `EXDATE` wird ignoriert.
- Backup-Import ergänzt nur. Hochgeladene Dateien sind nicht im Backup; Dateieinträge ohne gespeicherten Inhalt werden übersprungen.
- Prüfungsvorbereitung ordnet Themen nur bei exakt gleichem Titel einer Wissensseite zu.

## Entwicklung

```bash
npm run lint
npm test        # Logik-Tests (Priorisierung, Terminserien, Wissenslinks, FSRS, Highlighting, Tools, Import) mit dem Node-Test-Runner
npm run build
```

Struktur:

```
src/app/            Seiten (App Router)
src/components/     UI: layout/, dashboard/, forms/, tasks/, calendar/, files/, ui/ (shadcn)
src/lib/db/         Datenschicht: store.ts (Cache + Hooks), supabase.ts, local.ts
src/lib/            Typen, Datum, Priorisierung, Demodaten, Navigation
supabase/migrations SQL-Schema mit RLS
```
