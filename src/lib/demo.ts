"use client"

import { addDays, isoDate } from "./dates"
import { ALL_TABLES, db, insertRow, reloadAll } from "./db/store"
import { syncLinks } from "./knowledge-db"
import { clozeAnswers, newCardFields, review } from "./srs"
import type { CardKind, DocumentCategory, Flashcard, EventType, KnowledgeKind, KnowledgeStatus, Priority, TaskCategory, TaskStatus } from "./types"

// All rows created here carry is_demo = true and can be removed via removeDemoData().

const day = (n: number) => isoDate(addDays(new Date(), n))
const at = (n: number, h: number, m = 0) => {
  const d = addDays(new Date(), n)
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}
/** Date-time of this week's weekday (0 = Monday) at hh:mm. */
const weekday = (wd: number, h: number, m = 0) => {
  const now = new Date()
  return at(wd - ((now.getDay() + 6) % 7) - 14, h, m) // series starts two weeks ago
}

const MODULES = [
  { key: "prog", name: "Programmierung 2", code: "INF-102", lecturer: "Prof. Dr. Keller", ects: 8, color: "#7072ff", icon: "code", progress: 62, importance: 3, description: "Objektorientierte Programmierung in Java, Generics, Collections, Streams und Unit-Tests." },
  { key: "mathe", name: "Mathematik 2", code: "MAT-201", lecturer: "Prof. Dr. Brandt", ects: 6, color: "#f59e0b", icon: "sigma", progress: 41, importance: 2, description: "Lineare Algebra, Matrizen, Eigenwerte und Grundlagen der Analysis." },
  { key: "db", name: "Datenbanken", code: "INF-210", lecturer: "Dr. Lehmann", ects: 6, color: "#38bdf8", icon: "database", progress: 34, importance: 3, description: "Relationales Modell, SQL, Normalisierung, ER-Modelle und Transaktionen." },
  { key: "algo", name: "Algorithmen und Datenstrukturen", code: "INF-220", lecturer: "Prof. Dr. Wagner", ects: 8, color: "#a78bfa", icon: "network", progress: 55, importance: 3, description: "Sortierverfahren, Graphen, Bäume, Hashing und Komplexitätsanalyse." },
  { key: "web", name: "Webentwicklung", code: "INF-230", lecturer: "M.Sc. Schulz", ects: 5, color: "#34d399", icon: "globe", progress: 78, importance: 1, description: "HTML, CSS, JavaScript, React und REST-APIs." },
] as const

type Key = (typeof MODULES)[number]["key"]

export async function seedDemoData() {
  const is_demo = true
  const sem = await insertRow("semesters", {
    name: "Wintersemester 2026/27", start_date: "2026-10-01", end_date: "2027-03-31", is_current: true, archived: false, is_demo,
  })
  const ids = {} as Record<Key, string>
  for (const m of MODULES) {
    const { key, ...rest } = m
    const examDay = { prog: 44, mathe: 30, db: 5, algo: 19, web: 58 }[key]
    const row = await insertRow("modules", { ...rest, semester_id: sem.id, status: "aktiv", exam_date: day(examDay), grade: null, is_demo })
    ids[key] = row.id
  }

  const lectures: [Key, number, string, number][] = [
    ["db", 1, "Einführung und relationales Modell", -42], ["db", 2, "SQL Grundlagen: SELECT und WHERE", -35], ["db", 3, "JOINs und Unterabfragen", -28], ["db", 4, "Normalisierung", -21],
    ["prog", 1, "Klassen und Objekte", -40], ["prog", 2, "Vererbung und Interfaces", -33], ["prog", 3, "Generics und Collections", -26],
    ["algo", 1, "Komplexität und O-Notation", -41], ["algo", 2, "Sortierverfahren", -34], ["algo", 3, "Bäume und Heaps", -27],
  ]
  const lectureIds: Record<string, string> = {}
  for (const [k, number, title, d] of lectures) {
    lectureIds[`${k}${number}`] = (await insertRow("lectures", { module_id: ids[k], number, title, date: day(d), is_demo })).id
  }

  const tasks: [Key, string, TaskCategory, Priority, TaskStatus, number, number, boolean][] = [
    ["db", "Übungsblatt 6: SQL-JOINs", "uebung", "hoch", "in_bearbeitung", 2, 120, true],
    ["db", "ER-Modell für Bibliothekssystem", "hausarbeit", "mittel", "offen", 9, 180, true],
    ["db", "Altklausur 2025 durcharbeiten", "pruefungsvorbereitung", "dringend", "offen", 3, 150, false],
    ["prog", "Programmieraufgabe: Generische Warteschlange", "programmieraufgabe", "hoch", "offen", 4, 240, true],
    ["prog", "JUnit-Tests für Bankkonto-Klasse", "programmieraufgabe", "mittel", "erledigt", -3, 90, true],
    ["mathe", "Übungsblatt 8: Eigenwerte", "uebung", "mittel", "offen", -1, 120, true],
    ["mathe", "Matrizenrechnung wiederholen", "pruefungsvorbereitung", "niedrig", "offen", 12, 60, false],
    ["algo", "Implementierung Dijkstra-Algorithmus", "programmieraufgabe", "hoch", "in_bearbeitung", 6, 180, true],
    ["algo", "Zusammenfassung Sortierverfahren", "pruefungsvorbereitung", "mittel", "erledigt", -5, 60, false],
    ["web", "React-Projekt: Todo-App mit API", "projekt", "mittel", "in_bearbeitung", 14, 300, true],
    ["web", "Präsentation REST vs. GraphQL", "praesentation", "niedrig", "offen", 0, 90, false],
  ]
  let firstTask = ""
  for (const [k, title, category, priority, status, due, est, sub] of tasks) {
    const t = await insertRow("tasks", {
      module_id: ids[k], project_id: null, title, description: "", category, priority, status, due_date: day(due), estimated_minutes: est, notes: "",
      is_submission: sub, recurrence: "none", archived: false, completed_at: status === "erledigt" ? at(due, 18) : null, is_demo,
    })
    firstTask ||= t.id
  }
  for (const [i, title] of ["Aufgabe 1: INNER JOIN", "Aufgabe 2: LEFT JOIN", "Aufgabe 3: Selbst-Join", "Abgabe als PDF hochladen"].entries()) {
    await insertRow("subtasks", { task_id: firstTask, title, done: i < 2, position: i, is_demo })
  }

  const events: [Key | null, string, EventType, string, string, string, string, boolean][] = [
    ["prog", "Programmierung 2", "vorlesung", weekday(0, 8, 15), weekday(0, 9, 45), "H 1.12", "Prof. Dr. Keller", true],
    ["mathe", "Mathematik 2", "vorlesung", weekday(0, 10, 0), weekday(0, 11, 30), "A 0.04", "Prof. Dr. Brandt", true],
    ["db", "Datenbanken", "vorlesung", weekday(1, 10, 0), weekday(1, 11, 30), "H 2.01", "Dr. Lehmann", true],
    ["db", "Datenbanken Übung", "uebung", weekday(2, 14, 0), weekday(2, 15, 30), "Labor 3", "Dr. Lehmann", true],
    ["algo", "Algorithmen und Datenstrukturen", "vorlesung", weekday(3, 8, 15), weekday(3, 9, 45), "H 1.12", "Prof. Dr. Wagner", true],
    ["algo", "AlgoDat Tutorium", "tutorium", weekday(3, 12, 0), weekday(3, 13, 0), "S 2.14", "Tutorin Mia", true],
    ["web", "Webentwicklung", "vorlesung", weekday(4, 10, 0), weekday(4, 11, 30), "Labor 1", "M.Sc. Schulz", true],
    ["db", "Lernsession: SQL-JOINs", "lernsession", at(0, 16), at(0, 17), "Bibliothek", "", false],
    [null, "Lerngruppe Mathe", "persoenlich", at(2, 18), at(2, 19, 30), "Discord", "", false],
  ]
  for (const [k, title, type, start_at, end_at, location, lecturer, weekly] of events) {
    await insertRow("events", {
      module_id: k ? ids[k] : null, title, type, start_at, end_at, location, lecturer, notes: "",
      recurrence: weekly ? "weekly" : "none", recurrence_until: weekly ? "2027-02-12" : null, is_demo,
    })
  }

  const exams: [Key, number, string, number, string][] = [
    ["db", 5, "H 2.01", 32, "SQL (SELECT, JOIN, GROUP BY)\nNormalisierung (1NF–3NF)\nER-Modelle\nTransaktionen und ACID"],
    ["algo", 19, "Audimax", 50, "O-Notation\nSortierverfahren\nGraphalgorithmen\nHashing"],
    ["mathe", 30, "A 0.04", 38, "Matrizen\nDeterminanten\nEigenwerte\nFolgen und Reihen"],
    ["prog", 44, "H 1.12", 60, "OOP\nGenerics\nCollections\nStreams"],
  ]
  for (const [k, d, room, progress, topics] of exams) {
    const m = MODULES.find((x) => x.key === k)!
    await insertRow("exams", { module_id: ids[k], title: `Klausur ${m.name}`, date: at(d, 10), exam_type: "klausur", room, topics, progress, is_demo })
  }

  const notes: [Key, string, string[], string][] = [
    ["db", "SQL-JOINs im Überblick", ["SQL", "Zusammenfassung"], "# SQL-JOINs\n\n| JOIN | Ergebnis |\n|---|---|\n| INNER | nur passende Zeilen |\n| LEFT | alle links, passende rechts |\n| FULL | alle Zeilen beider Seiten |\n\n```sql\nSELECT s.name, k.titel\nFROM studierende s\nLEFT JOIN belegung b ON b.matrikel = s.matrikel\nLEFT JOIN kurse k ON k.id = b.kurs_id;\n```\n\n- [x] INNER JOIN verstanden\n- [ ] Selbst-Join üben"],
    ["db", "Normalformen", ["Zusammenfassung"], "# Normalformen\n\n1. **1NF**: atomare Werte\n2. **2NF**: keine partiellen Abhängigkeiten\n3. **3NF**: keine transitiven Abhängigkeiten"],
    ["algo", "Laufzeiten der Sortierverfahren", ["Zusammenfassung"], "# Sortierverfahren\n\n| Verfahren | Durchschnitt | Worst Case |\n|---|---|---|\n| Quicksort | $O(n \\log n)$ | $O(n^2)$ |\n| Mergesort | $O(n \\log n)$ | $O(n \\log n)$ |\n| Insertion Sort | $O(n^2)$ | $O(n^2)$ |"],
    ["mathe", "Eigenwerte berechnen", ["Formel"], "# Eigenwerte\n\nCharakteristisches Polynom:\n\n$$\\det(A - \\lambda I) = 0$$\n\nNullstellen $\\lambda_i$ sind die Eigenwerte."],
    ["prog", "Generics in Java", ["Java"], "# Generics\n\n```java\npublic class Box<T> {\n  private T value;\n  public T get() { return value; }\n}\n```"],
  ]
  for (const [k, title, tags, content] of notes) {
    await insertRow("notes", { module_id: ids[k], project_id: null, title, tags, content, pinned: k === "db", is_demo })
  }

  const docs: [Key, string, DocumentCategory, string | null, string][] = [
    ["db", "DB_VL03_JOINs.md", "folien", "db3", "# Vorlesung 3: JOINs\n\n(Demodatei – ersetze sie durch deine echten Folien.)"],
    ["db", "Altklausur_2025.txt", "pruefung", null, "Demodatei: Altklausur Datenbanken 2025."],
    ["prog", "Uebung_Generics.md", "uebung", "prog3", "# Übung Generics\n\nDemodatei."],
  ]
  for (const [k, name, category, lec, text] of docs) {
    const file = new File([text], name, { type: name.endsWith(".md") ? "text/markdown" : "text/plain" })
    const storage_path = `${crypto.randomUUID()}-${name}`
    await db.uploadFile(storage_path, file)
    await insertRow("documents", {
      module_id: ids[k], project_id: null, lecture_id: lec ? lectureIds[lec] : null, name, mime_type: file.type, size: file.size, category, storage_path, favorite: false, is_demo,
    })
  }

  // Study sessions of the last 14 days (demo values, flagged as such in the UI).
  const minutes = [45, 90, 0, 60, 120, 30, 75, 50, 0, 95, 40, 110, 65, 25]
  const keys: Key[] = ["db", "algo", "prog", "mathe", "web"]
  for (const [i, min] of minutes.entries()) {
    if (!min) continue
    await insertRow("study_sessions", { module_id: ids[keys[i % keys.length]], task_id: null, started_at: at(-i, 15), duration_minutes: min, kind: "pomodoro", notes: "", is_demo })
  }
  await seedKnowledgeDemo(ids)
  await seedLearningDemo(ids)
  await seedDevDemo(ids)
  localStorage.setItem("studyos:seeded", "1")
  localStorage.setItem("studyos:seeded:dev", "1")
  localStorage.setItem("studyos:seeded:kb", "1")
  localStorage.setItem("studyos:seeded:learn", "1")
}

// [key, parent key, module, title, kind, status, content]
const PAGES: [string, string | null, Key, string, KnowledgeKind, KnowledgeStatus, string][] = [
  ["db", null, "db", "Datenbanken – Themenübersicht", "thema", "in_bearbeitung", "Alle Themen der Vorlesung. Prüfungsrelevant sind vor allem [[SQL]], [[Normalisierung]] und [[Transaktionen und ACID]]."],
  ["sql", "db", "db", "SQL", "thema", "in_bearbeitung", "SQL ist deklarativ: man beschreibt *was*, nicht *wie*.\n\n- [[SELECT und WHERE]]\n- [[JOIN]]\n- [[GROUP BY und Aggregation]]\n\nTheoretische Grundlage: [[Relationale Algebra]]."],
  ["select", "sql", "db", "SELECT und WHERE", "seite", "gut_verstanden", "```sql\nSELECT name, semester\nFROM studierende\nWHERE semester >= 3\nORDER BY name;\n```\n\n`WHERE` filtert **Zeilen** vor der Gruppierung, `HAVING` filtert **Gruppen** danach (siehe [[GROUP BY und Aggregation]])."],
  ["join", "sql", "db", "JOIN", "seite", "grundkenntnisse", "Ein JOIN verknüpft Tabellen über gemeinsame Attribute – formal ein Verbund aus der [[Relationale Algebra|Relationalen Algebra]].\n\n| JOIN | Ergebnis |\n|---|---|\n| INNER | nur passende Paare |\n| LEFT | alle Zeilen links |\n| FULL | alle Zeilen beider Seiten |\n\n- [x] INNER JOIN\n- [ ] Self-Join üben\n- [ ] Anti-Join mit `NOT EXISTS`"],
  ["group", "sql", "db", "GROUP BY und Aggregation", "seite", "nicht_gelernt", "Aggregatfunktionen: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`.\n\n```sql\nSELECT modul, AVG(note)\nFROM pruefungen\nGROUP BY modul\nHAVING AVG(note) < 2.5;\n```"],
  ["norm", "db", "db", "Normalisierung", "zusammenfassung", "in_bearbeitung", "Ziel: Redundanz und Anomalien vermeiden. Basis ist die [[Funktionale Abhängigkeit]].\n\n1. **1NF** – atomare Werte\n2. **2NF** – keine partiellen Abhängigkeiten vom Schlüssel\n3. **3NF** – keine transitiven Abhängigkeiten"],
  ["fd", "norm", "db", "Funktionale Abhängigkeit", "definition", "grundkenntnisse", "$X \\to Y$ gilt, wenn zwei Tupel, die in $X$ übereinstimmen, auch in $Y$ übereinstimmen."],
  ["er", "db", "db", "ER-Modelle", "seite", "gut_verstanden", "Entitäten, Beziehungen und Kardinalitäten (1:1, 1:n, n:m). Eine n:m-Beziehung wird im relationalen Modell zu einer eigenen Tabelle."],
  ["acid", "db", "db", "Transaktionen und ACID", "seite", "nicht_gelernt", "**A**tomicity, **C**onsistency, **I**solation, **D**urability.\n\nIsolationsstufen: Read Uncommitted, Read Committed, Repeatable Read, Serializable."],
  ["ra", "db", "db", "Relationale Algebra", "seite", "grundkenntnisse", "Operationen: Selektion $\\sigma$, Projektion $\\pi$, Verbund $\\bowtie$, Vereinigung $\\cup$, Differenz $-$.\n\nRelationen sind Mengen von Tupeln – siehe [[Mengenlehre]]."],
  ["sets", null, "mathe", "Mengenlehre", "definition", "gut_verstanden", "$A \\cup B$, $A \\cap B$, $A \\setminus B$, kartesisches Produkt $A \\times B$.\n\nAnwendung in der Informatik: [[Relationale Algebra]]."],
  ["eigen", null, "mathe", "Eigenwerte und Eigenvektoren", "formel", "in_bearbeitung", "$$\\det(A - \\lambda I) = 0$$\n\nDie Nullstellen $\\lambda_i$ des charakteristischen Polynoms sind die Eigenwerte."],
  ["ds", null, "prog", "Datenstrukturen in Java", "seite", "gut_verstanden", "`ArrayList`, `LinkedList`, `HashMap`, `TreeMap`.\n\n`HashMap` basiert auf [[Hashtabellen]], typsicher durch [[Generics]]."],
  ["gen", "ds", "prog", "Generics", "code", "pruefungssicher", "```java\npublic class Box<T extends Comparable<T>> {\n  private T value;\n  public T get() { return value; }\n}\n```"],
  ["hash", null, "algo", "Hashtabellen", "seite", "in_bearbeitung", "Erwartete Laufzeit $O(1)$ für Suchen und Einfügen, im Worst Case $O(n)$ – siehe [[O-Notation]].\n\nKollisionsauflösung: Verkettung oder offene Adressierung. In Java: [[Datenstrukturen in Java]]."],
  ["onot", null, "algo", "O-Notation", "definition", "pruefungssicher", "$f \\in O(g) \\iff \\exists c > 0, n_0 : \\forall n \\ge n_0 : f(n) \\le c \\cdot g(n)$"],
  ["sort", null, "algo", "Sortierverfahren", "zusammenfassung", "grundkenntnisse", "| Verfahren | Durchschnitt | Worst Case |\n|---|---|---|\n| Quicksort | $O(n \\log n)$ | $O(n^2)$ |\n| Mergesort | $O(n \\log n)$ | $O(n \\log n)$ |\n\nLaufzeiten in [[O-Notation]]."],
]

/** Demo knowledge base with nested topics and cross-module [[links]]. */
export async function seedKnowledgeDemo(ids: Record<string, string>) {
  const pageIds: Record<string, string> = {}
  const created: { id: string; content: string }[] = []
  for (const [i, [key, parent, mod, title, kind, status, content]] of PAGES.entries()) {
    const row = await insertRow("knowledge_pages", {
      module_id: ids[mod] ?? null, parent_id: parent ? pageIds[parent] : null, title, kind, status, content, position: i, is_demo: true,
    })
    pageIds[key] = row.id
    created.push(row)
  }
  for (const p of created) await syncLinks(p.id, p.content)
  // Link rows are derived from content; mark them as demo so they go with the pages.
  for (const l of (await db.list("knowledge_links")).filter((l) => created.some((p) => p.id === (l as unknown as { source_id: string }).source_id))) {
    await db.update("knowledge_links", l.id, { is_demo: true })
  }
}

// [module, kind, front, back, options, topic, past reviews as [days ago, grade]]
const CARDS: [Key, CardKind, string, string, string[], string, [number, 1 | 2 | 3 | 4][]][] = [
  ["db", "basic", "Was unterscheidet `WHERE` von `HAVING`?", "`WHERE` filtert Zeilen **vor** der Gruppierung, `HAVING` filtert Gruppen **nach** `GROUP BY`.", [], "SQL", [[9, 3], [6, 3]]],
  ["db", "luecke", "Ein {{INNER JOIN}} liefert nur Zeilen, die in beiden Tabellen einen Partner haben; ein {{LEFT JOIN}} behält alle Zeilen der linken Tabelle.", "", [], "SQL", [[4, 1]]],
  ["db", "mc", "Welche Normalform verbietet transitive Abhängigkeiten vom Schlüssel?", "3NF", ["1NF", "2NF", "BCNF"], "Normalisierung", []],
  ["db", "wahr_falsch", "Eine n:m-Beziehung wird im relationalen Modell als eigene Tabelle abgebildet.", "wahr", [], "ER-Modelle", [[12, 4], [5, 3]]],
  ["db", "basic", "Wofür steht das **I** in ACID?", "Isolation: parallel laufende Transaktionen beeinflussen sich nicht gegenseitig.", [], "Transaktionen", []],
  ["algo", "mc", "Worst-Case-Laufzeit von Quicksort?", "$O(n^2)$", ["$O(n \\log n)$", "$O(n)$", "$O(\\log n)$"], "Sortierverfahren", [[7, 2], [3, 1]]],
  ["algo", "basic", "Definition: $f \\in O(g)$", "$\\exists c > 0, n_0 : \\forall n \\ge n_0 : f(n) \\le c \\cdot g(n)$", [], "O-Notation", [[30, 3], [22, 3], [2, 4]]],
  ["algo", "wahr_falsch", "Mergesort ist ein in-place-Sortierverfahren.", "falsch", [], "Sortierverfahren", []],
  ["prog", "code", "Was gibt dieser Code aus?\n\n```java\nList<Integer> xs = List.of(3, 1, 2);\nSystem.out.println(xs.stream().sorted().map(x -> x * 2).toList());\n```", "`[2, 4, 6]`", [], "Streams", [[5, 3]]],
  ["prog", "luecke", "Mit `<T extends {{Comparable}}<T>>` wird der Typparameter nach oben {{beschränkt}}.", "", [], "Generics", []],
  ["mathe", "basic", "Wie berechnet man die Eigenwerte einer Matrix $A$?", "Nullstellen des charakteristischen Polynoms: $\\det(A - \\lambda I) = 0$", [], "Eigenwerte", [[3, 2]]],
  ["web", "mc", "Welcher HTTP-Statuscode bedeutet „Created“?", "201", ["200", "204", "301"], "REST", [[20, 4], [8, 4]]],
]

/** Demo flashcards (all question types, some with simulated past reviews), goals and today's plan. */
export async function seedLearningDemo(ids: Record<string, string>) {
  const is_demo = true
  for (const [k, kind, front, back, options, topic, history] of CARDS) {
    let fields = newCardFields(new Date(Date.now() - 40 * 86_400_000))
    for (const [ago, grade] of history) {
      const { patch } = review({ ...fields, front, back } as unknown as Flashcard, grade, addDays(new Date(), -ago))
      fields = { ...fields, ...patch }
    }
    if (!history.length) fields = newCardFields()
    await insertRow("flashcards", { module_id: ids[k], page_id: null, kind, front, back: kind === "luecke" ? clozeAnswers(front).join(", ") : back, options, topic, tags: [], ...fields, is_demo })
  }
  const goals: [Key | null, string, number | null, number][] = [
    ["db", "SQL-JOINs sicher beherrschen", 4, 40],
    ["algo", "Alle Sortierverfahren erklären können", 10, 60],
    ["prog", "Übungsblätter Programmierung 2 vollständig abgeben", 45, 70],
    [null, "Jeden Tag mindestens 60 Minuten lernen", null, 50],
  ]
  for (const [k, title, inDays, progress] of goals) {
    await insertRow("learning_goals", { module_id: k ? ids[k] : null, semester_id: null, title, target_date: inDays === null ? null : day(inDays), progress, achieved_at: null, is_demo })
  }
  const plan: [Key | null, "lernen" | "pause", string, number, number][] = [
    ["db", "lernen", "JOIN-Übungen (Demo)", 9 * 60, 60],
    [null, "pause", "Pause", 10 * 60, 15],
    ["algo", "lernen", "Sortierverfahren wiederholen (Demo)", 14 * 60, 45],
  ]
  for (const [k, kind, title, start, dur] of plan) {
    await insertRow("plan_items", { date: day(0), start_minute: start, duration_minutes: dur, kind, title, module_id: k ? ids[k] : null, page_id: null, task_id: null, done: false, is_demo })
  }
}

const SNIPPETS: [Key, string, string, string, string, string[]][] = [
  ["algo", "Binäre Suche", "java", "public static int binarySearch(int[] a, int key) {\n  int lo = 0, hi = a.length - 1;\n  while (lo <= hi) {\n    int mid = (lo + hi) >>> 1; // kein Overflow\n    if (a[mid] < key) lo = mid + 1;\n    else if (a[mid] > key) hi = mid - 1;\n    else return mid;\n  }\n  return -1;\n}", "Nur auf sortierten Arrays. Laufzeit O(log n).", ["Suche", "Arrays"]],
  ["db", "Anzahl Studierende je Modul", "sql", "-- Module mit mehr als 30 Anmeldungen\nSELECT m.name, COUNT(*) AS anzahl\nFROM anmeldung a\nJOIN modul m ON m.id = a.modul_id\nGROUP BY m.name\nHAVING COUNT(*) > 30\nORDER BY anzahl DESC;", "GROUP BY + HAVING, siehe Wissensseite.", ["JOIN", "Aggregation"]],
  ["web", "fetch mit Fehlerbehandlung", "typescript", "async function getJson<T>(url: string): Promise<T> {\n  const res = await fetch(url)\n  if (!res.ok) throw new Error(`HTTP ${res.status}`)\n  return res.json() as Promise<T>\n}", "", ["REST"]],
  ["prog", "Liste filtern und sortieren", "python", "studierende = [(\"Lena\", 1.7), (\"Murat\", 2.3), (\"Jonas\", 1.3)]\nbeste = sorted((s for s in studierende if s[1] < 2.0), key=lambda s: s[1])\nprint(beste)  # [('Jonas', 1.3), ('Lena', 1.7)]", "", ["Listen"]],
]

/** Demo projects with milestones and tasks, code snippets and an archived past semester. */
export async function seedDevDemo(ids: Record<string, string>) {
  const is_demo = true
  const swt = await insertRow("projects", {
    module_id: ids.prog, name: "Teamprojekt: Mensa-App", description: "Android-App zum Anzeigen des Mensaplans mit Bewertungen. Gruppenprojekt in Programmierung 2.",
    status: "aktiv", priority: "hoch", deadline: day(38), team: ["Lena", "Murat", "Jonas"], github_url: null,
    documentation: "# Mensa-App\n\n## Architektur\n\n- MVVM mit `ViewModel` und `LiveData`\n- REST-Schnittstelle der Mensa (JSON)\n\n## Setup\n\n```bash\n./gradlew assembleDebug\n```", is_demo,
  })
  const shop = await insertRow("projects", {
    module_id: ids.web, name: "Portfolio-Website", description: "Eigene Website mit React und einem kleinen REST-Backend.",
    status: "geplant", priority: "mittel", deadline: day(70), team: [], github_url: null, documentation: "", is_demo,
  })
  const ms: [string, string, number, boolean][] = [
    [swt.id, "Anforderungen und Mockups", -10, true], [swt.id, "Prototyp mit Mensaplan", 9, false], [swt.id, "Bewertungen + Tests", 30, false],
    [shop.id, "Design festlegen", 14, false],
  ]
  for (const [i, [project_id, title, due, done]] of ms.entries()) await insertRow("milestones", { project_id, title, due_date: day(due), done, position: i, is_demo })
  const tasks: [string, string, number, "offen" | "in_bearbeitung" | "erledigt"][] = [
    [swt.id, "API der Mensa anbinden", 5, "in_bearbeitung"], [swt.id, "Unit-Tests für Parser schreiben", 12, "offen"], [swt.id, "Mockups abstimmen", -12, "erledigt"],
  ]
  for (const [project_id, title, due, status] of tasks) {
    await insertRow("tasks", {
      module_id: ids.prog, project_id, title, description: "", category: "projekt", priority: "mittel", status, due_date: day(due), estimated_minutes: 90, notes: "",
      is_submission: false, recurrence: "none", archived: false, completed_at: status === "erledigt" ? at(-12, 18) : null, is_demo,
    })
  }
  for (const [k, title, language, code, description, tags] of SNIPPETS) {
    await insertRow("code_snippets", { module_id: ids[k], project_id: null, title, language, code, description, tags, is_demo })
  }
  // A finished, archived semester so the archive is not empty.
  const past = await insertRow("semesters", { name: "Sommersemester 2026", start_date: "2026-04-01", end_date: "2026-09-30", is_current: false, archived: true, is_demo })
  const old: [string, string, number, number][] = [["Programmierung 1", "INF-101", 8, 1.7], ["Mathematik 1", "MAT-101", 6, 2.3]]
  for (const [name, code, ects, grade] of old) {
    await insertRow("modules", {
      semester_id: past.id, name, code, lecturer: "", ects, description: "Demo: abgeschlossenes Modul aus dem Vorsemester.", color: "#64748b", icon: "book",
      status: "abgeschlossen", progress: 100, importance: 1, exam_date: null, grade, is_demo,
    })
  }
}

/** One-time upgrades for existing demo data from before the knowledge base / learning / developer tools existed. */
export async function upgradeDemoData() {
  const kb = !localStorage.getItem("studyos:seeded:kb")
  const learn = !localStorage.getItem("studyos:seeded:learn")
  const dev = !localStorage.getItem("studyos:seeded:dev")
  if (!kb && !learn && !dev) return
  localStorage.setItem("studyos:seeded:kb", "1")
  localStorage.setItem("studyos:seeded:learn", "1")
  localStorage.setItem("studyos:seeded:dev", "1")
  const [modules, pages, cards, projects] = await Promise.all([db.list("modules"), db.list("knowledge_pages"), db.list("flashcards"), db.list("projects")])
  const byCode = Object.fromEntries(MODULES.map((m) => [m.key, (modules as unknown as { id: string; code: string; is_demo: boolean }[]).find((x) => x.is_demo && x.code === m.code)?.id]))
  if (!Object.values(byCode).some(Boolean)) return
  if (kb && !pages.length) await seedKnowledgeDemo(byCode as Record<string, string>)
  if (learn && !cards.length) await seedLearningDemo(byCode as Record<string, string>)
  if (dev && !projects.length) await seedDevDemo(byCode as Record<string, string>)
  await reloadAll()
}

export async function removeDemoData() {
  const docs = (await db.list("documents")).filter((d) => d.is_demo) as unknown as { storage_path: string }[]
  await Promise.all(docs.map((d) => db.removeFile(d.storage_path).catch(() => undefined)))
  for (const t of [...ALL_TABLES].reverse()) await db.removeDemo(t)
  await reloadAll()
}
