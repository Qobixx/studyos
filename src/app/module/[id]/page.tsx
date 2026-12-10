"use client"

import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { Archive, ArrowLeft, BookMarked, CheckSquare, Layers, Library, Lightbulb, NotebookPen, Pencil, Plus, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, EmptyState, ModuleIcon, Page, Progress, Skeleton } from "@/components/common"
import { DocumentPreview } from "@/components/files/document-preview"
import { DocumentTable } from "@/components/files/document-table"
import { PageTree, StatusBar } from "@/components/knowledge/page-tree"
import { LectureList } from "@/components/lectures"
import { UnderstandingBar } from "@/components/understanding"
import { Markdown } from "@/components/markdown"
import { TaskList, sortTasks } from "@/components/tasks/task-list"
import { daysUntil, fmtDate, fmtTime } from "@/lib/dates"
import { updateRow, useTable } from "@/lib/db/store"
import { createPage } from "@/lib/knowledge-db"
import { MODULE_STATUS } from "@/lib/meta"
import { studySuggestions } from "@/lib/priority"
import { openDialog } from "@/lib/ui"
import type { DocumentCategory, StudyDocument } from "@/lib/types"

const TABS = [
  ["uebersicht", "Übersicht"], ["folien", "Vorlesungsfolien"], ["skripte", "Skripte"], ["uebungen", "Übungen"], ["aufgaben", "Aufgaben"],
  ["abgaben", "Abgaben"], ["notizen", "Lernnotizen"], ["karteikarten", "Karteikarten"], ["themen", "Themenübersicht"], ["pruefung", "Prüfungsvorbereitung"],
] as const

export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { rows: modules, loading } = useTable("modules")
  const { rows: tasks } = useTable("tasks")
  const { rows: docs } = useTable("documents")
  const { rows: notes } = useTable("notes")
  const { rows: exams } = useTable("exams")
  const { rows: sessions } = useTable("study_sessions")
  const { rows: pages } = useTable("knowledge_pages")
  const { rows: lectures } = useTable("lectures")
  const router = useRouter()
  const [preview, setPreview] = useState<StudyDocument | null>(null)
  const m = modules.find((x) => x.id === id)

  if (loading) return <Page><Skeleton className="h-40" /></Page>
  if (!m) return <Page><EmptyState icon={BookMarked} title="Modul nicht gefunden" action={<Link href="/module" className="text-sm text-primary">Zu den Modulen</Link>} /></Page>

  const modLectures = lectures.filter((l) => l.module_id === m.id)
  const modTasks = sortTasks(tasks.filter((t) => t.module_id === m.id && !t.archived))
  const open = modTasks.filter((t) => t.status !== "erledigt")
  const modDocs = docs.filter((d) => d.module_id === m.id)
  const modNotes = notes.filter((n) => n.module_id === m.id).sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  const modPages = pages.filter((p) => p.module_id === m.id)
  const modExams = exams.filter((e) => e.module_id === m.id).sort((a, b) => a.date.localeCompare(b.date))
  const nextExam = modExams.find((e) => daysUntil(e.date) >= 0)
  const minutes = sessions.filter((s) => s.module_id === m.id).reduce((a, s) => a + s.duration_minutes, 0)
  const suggestion = nextExam && studySuggestions([nextExam], modules, new Date(), 60)[0]

  const docTab = (cat: DocumentCategory, label: string) => {
    const list = modDocs.filter((d) => d.category === cat)
    return (
      <div className="space-y-3">
        <div className="flex justify-end"><Button size="sm" variant="outline" onClick={() => openDialog({ kind: "upload", moduleId: m.id })}><Upload /> {label} hochladen</Button></div>
        {list.length ? <DocumentTable docs={list} modules={modules} onPreview={setPreview} /> : <EmptyState icon={Upload} title={`Keine ${label}`} text="Lade Dateien hoch und wähle die passende Kategorie." />}
      </div>
    )
  }

  return (
    <Page>
      <Link href="/module" className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Alle Module</Link>
      <div className="surface relative mb-6 overflow-hidden p-6">
        <div className="pointer-events-none absolute inset-0 opacity-60" style={{ background: `radial-gradient(600px 200px at 0% 0%, ${m.color}26, transparent 70%)` }} />
        <div className="relative flex flex-wrap items-start gap-4">
          <ModuleIcon module={m} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight">{m.name}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">{[m.code, m.lecturer, `${m.ects} ECTS`, MODULE_STATUS[m.status]].filter(Boolean).join(" · ")}</p>
            {m.description && <p className="mt-3 max-w-2xl text-sm text-foreground/80">{m.description}</p>}
          </div>
          <div className="flex gap-2">
            {m.status !== "archiviert" && <Button variant="ghost" size="sm" onClick={() => updateRow("modules", m.id, { status: "archiviert" })}><Archive /> Archivieren</Button>}
            {m.status === "archiviert" && <Button variant="ghost" size="sm" onClick={() => updateRow("modules", m.id, { status: "aktiv" })}>Wiederherstellen</Button>}
            <Button variant="outline" size="sm" onClick={() => openDialog({ kind: "module", initial: m })}><Pencil /> Bearbeiten</Button>
          </div>
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-muted-foreground">Lernfortschritt</p>
            <div className="mt-2 flex items-center gap-2"><Progress value={m.progress} color={m.color} /><span className="text-sm tabular-nums">{m.progress}&nbsp;%</span></div>
          </div>
          <div><p className="text-xs text-muted-foreground">Offene Aufgaben</p><p className="mt-1 text-lg font-semibold tabular-nums">{open.length}</p></div>
          <div><p className="text-xs text-muted-foreground">Prüfung</p><p className="mt-1 text-lg font-semibold">{nextExam ? `in ${daysUntil(nextExam.date)} Tagen` : m.exam_date ? fmtDate(m.exam_date) : "–"}</p></div>
          <div><p className="text-xs text-muted-foreground">Lernzeit gesamt</p><p className="mt-1 text-lg font-semibold tabular-nums">{Math.round(minutes / 60)} h</p></div>
        </div>
      </div>

      <Tabs defaultValue="uebersicht">
        <TabsList variant="line" className="mb-4 w-full justify-start overflow-x-auto border-b pb-2 group-data-horizontal/tabs:h-auto [scrollbar-width:none] *:flex-none">
          {TABS.map(([k, label]) => <TabsTrigger key={k} value={k} className="text-[13px]">{label}</TabsTrigger>)}
        </TabsList>

        <TabsContent value="uebersicht" className="grid gap-4 lg:grid-cols-2">
          <Card title="Nächste Aufgaben" icon={CheckSquare} action={<Button size="xs" variant="ghost" onClick={() => openDialog({ kind: "task", initial: { module_id: m.id } })}><Plus /> Aufgabe</Button>}>
            <TaskList tasks={open.slice(0, 6)} modules={modules} empty={<p className="text-sm text-muted-foreground">Keine offenen Aufgaben.</p>} />
          </Card>
          <Card title="Prüfung" icon={BookMarked}>
            {nextExam ? (
              <div>
                <p className="font-medium">{nextExam.title}</p>
                <p className="text-xs text-muted-foreground">{fmtDate(nextExam.date, { weekday: "long", day: "2-digit", month: "long" })} · {fmtTime(nextExam.date)} Uhr · {nextExam.room}</p>
                <div className="mt-3 flex items-center gap-2"><Progress value={nextExam.progress} color={m.color} /><span className="text-xs tabular-nums">{nextExam.progress}&nbsp;%</span></div>
                {suggestion && <p className="mt-3 rounded-lg bg-primary/8 p-3 text-[13px]">{suggestion.text}</p>}
              </div>
            ) : (
              <EmptyState icon={BookMarked} title="Keine Prüfung eingetragen" action={<Button size="sm" variant="outline" onClick={() => openDialog({ kind: "exam", initial: { module_id: m.id, title: `Klausur ${m.name}` } })}><Plus /> Prüfung</Button>} />
            )}
          </Card>
          <Card title="Letzte Notizen" icon={NotebookPen}>
            {modNotes.length ? (
              <ul className="-mx-2">{modNotes.slice(0, 5).map((n) => <li key={n.id}><Link href={`/notizen?note=${n.id}`} className="block truncate rounded-lg px-2 py-1.5 text-sm hover:bg-muted/40">{n.title}</Link></li>)}</ul>
            ) : <p className="text-sm text-muted-foreground">Noch keine Notizen.</p>}
          </Card>
          <Card title="Verständnis" icon={Lightbulb}><UnderstandingBar lectures={modLectures} /></Card>
          <Card title="Vorlesungen" icon={Library}><LectureList moduleId={m.id} onPreview={setPreview} /></Card>
        </TabsContent>

        <TabsContent value="folien"><Card><LectureList moduleId={m.id} onPreview={setPreview} /></Card><div className="mt-4">{docTab("folien", "Folien")}</div></TabsContent>
        <TabsContent value="skripte">{docTab("skript", "Skripte")}</TabsContent>
        <TabsContent value="uebungen">{docTab("uebung", "Übungen")}</TabsContent>
        <TabsContent value="aufgaben">
          <div className="mb-3 flex justify-end"><Button size="sm" onClick={() => openDialog({ kind: "task", initial: { module_id: m.id } })}><Plus /> Aufgabe</Button></div>
          <div className="surface p-1.5"><TaskList tasks={modTasks.filter((t) => !t.is_submission)} modules={modules} empty={<div className="p-4"><EmptyState icon={CheckSquare} title="Keine Aufgaben" /></div>} /></div>
        </TabsContent>
        <TabsContent value="abgaben">
          <div className="mb-3 flex justify-end"><Button size="sm" onClick={() => openDialog({ kind: "task", initial: { module_id: m.id, is_submission: true } })}><Plus /> Abgabe</Button></div>
          <div className="surface p-1.5"><TaskList tasks={modTasks.filter((t) => t.is_submission)} modules={modules} empty={<div className="p-4"><EmptyState icon={CheckSquare} title="Keine Abgaben" /></div>} /></div>
          <div className="mt-4">{docTab("abgabe", "Abgaben")}</div>
        </TabsContent>
        <TabsContent value="notizen">
          <div className="mb-3 flex justify-end"><Button size="sm" onClick={() => openDialog({ kind: "note", initial: { module_id: m.id } })}><Plus /> Notiz</Button></div>
          {modNotes.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {modNotes.map((n) => (
                <Link key={n.id} href={`/notizen?note=${n.id}`} className="surface surface-hover block max-h-64 overflow-hidden p-4">
                  <p className="mb-2 font-medium">{n.title}</p>
                  <div className="pointer-events-none text-[13px] opacity-80 [mask-image:linear-gradient(black_60%,transparent)]"><Markdown>{n.content.slice(0, 600)}</Markdown></div>
                </Link>
              ))}
            </div>
          ) : <EmptyState icon={NotebookPen} title="Keine Lernnotizen" />}
        </TabsContent>
        <TabsContent value="karteikarten">
          <EmptyState icon={Layers} title="Karteikarten folgen in Phase 4" text="Karteikarten mit Spaced Repetition (FSRS) und Quiz-Modus werden hier pro Modul erscheinen." />
        </TabsContent>
        <TabsContent value="themen">
          <Card title="Themen & Wissensstand" icon={Library} action={
            <Button size="xs" variant="ghost" onClick={async () => router.push(`/wissen?page=${(await createPage({ module_id: m.id })).id}`)}><Plus /> Thema</Button>
          }>
            {modPages.length ? (
              <>
                <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{modPages.length} Themen</span>
                  <span>{modPages.filter((p) => p.status === "pruefungssicher").length} prüfungssicher</span>
                </div>
                <StatusBar pages={modPages} />
                <div className="mt-4">
                  <PageTree pages={modPages} selectedId={null} onOpen={(id) => router.push(`/wissen?page=${id}`)}
                    onAddChild={async (p) => router.push(`/wissen?page=${(await createPage({ module_id: m.id, parent_id: p.id })).id}`)} />
                </div>
              </>
            ) : <EmptyState icon={Library} title="Noch keine Themen" text="Lege Wissensseiten für dieses Modul an und verschachtele sie zu einem Themenbaum." />}
          </Card>
        </TabsContent>
        <TabsContent value="pruefung" className="space-y-4">
          {modExams.length === 0 && <EmptyState icon={BookMarked} title="Keine Prüfung eingetragen" />}
          {modExams.map((e) => (
            <Card key={e.id} title={e.title} icon={BookMarked} action={<Button size="xs" variant="ghost" onClick={() => openDialog({ kind: "exam", initial: e })}><Pencil /> Bearbeiten</Button>}>
              <p className="text-sm text-muted-foreground">{fmtDate(e.date, { weekday: "long", day: "2-digit", month: "long", year: "numeric" })} · {fmtTime(e.date)} Uhr · {e.room || "Raum offen"}</p>
              <div className="mt-3 flex items-center gap-2"><Progress value={e.progress} color={m.color} /><span className="text-xs tabular-nums">{e.progress}&nbsp;%</span></div>
              <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
                {e.topics.split("\n").filter(Boolean).map((t) => <li key={t} className="rounded-lg border bg-muted/20 px-3 py-2 text-sm">{t}</li>)}
              </ul>
              <div className="mt-4">{docTab("pruefung", "Prüfungsunterlagen")}</div>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
      <DocumentPreview doc={preview} onClose={() => setPreview(null)} />
    </Page>
  )
}
