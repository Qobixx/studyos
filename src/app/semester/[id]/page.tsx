"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useState } from "react"
import { ArrowLeft, BookMarked, CalendarRange, FileText, FolderGit2, NotebookPen, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge, EmptyState, ModuleIcon, ModuleTag, Page, Progress, Skeleton } from "@/components/common"
import { DocumentPreview } from "@/components/files/document-preview"
import { DocumentTable } from "@/components/files/document-table"
import { TaskList, sortTasks } from "@/components/tasks/task-list"
import { fmtDate, fmtMinutes, fmtTime } from "@/lib/dates"
import { useTable } from "@/lib/db/store"
import { MODULE_STATUS } from "@/lib/meta"
import { ectsSummary, fmtGrade, gradeAverage } from "@/lib/semester"
import { openDialog } from "@/lib/ui"
import type { StudyDocument } from "@/lib/types"

/** Everything that belongs to one semester (via its modules). Works the same for archived semesters. */
export default function SemesterDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { rows: semesters, loading } = useTable("semesters")
  const { rows: modules } = useTable("modules")
  const { rows: docs } = useTable("documents")
  const { rows: tasks } = useTable("tasks")
  const { rows: exams } = useTable("exams")
  const { rows: notes } = useTable("notes")
  const { rows: projects } = useTable("projects")
  const { rows: sessions } = useTable("study_sessions")
  const [preview, setPreview] = useState<StudyDocument | null>(null)
  const s = semesters.find((x) => x.id === id)

  if (loading) return <Page><Skeleton className="h-40" /></Page>
  if (!s) return <Page><EmptyState icon={CalendarRange} title="Semester nicht gefunden" action={<Link href="/semester" className="text-sm text-primary">Zur Semesterplanung</Link>} /></Page>

  const mods = modules.filter((m) => m.semester_id === s.id)
  const ids = new Set(mods.map((m) => m.id))
  const sDocs = docs.filter((d) => d.module_id && ids.has(d.module_id))
  const submissions = sortTasks(tasks.filter((t) => t.module_id && ids.has(t.module_id) && t.is_submission))
  const sExams = exams.filter((e) => e.module_id && ids.has(e.module_id)).sort((a, b) => a.date.localeCompare(b.date))
  const sNotes = notes.filter((n) => n.module_id && ids.has(n.module_id)).sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  const sProjects = projects.filter((p) => p.module_id && ids.has(p.module_id))
  const inRange = sessions.filter((x) => x.module_id && ids.has(x.module_id))
  const minutes = inRange.reduce((a, x) => a + x.duration_minutes, 0)
  const e = ectsSummary(mods)

  return (
    <Page className="max-w-6xl">
      <Link href={s.archived ? "/archiv" : "/semester"} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> {s.archived ? "Archiv" : "Semesterplanung"}</Link>
      <div className="mb-6 flex flex-wrap items-start gap-3">
        <div className="min-w-[min(100%,16rem)] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{s.name}</h1>
            {s.is_current && <Badge className="bg-primary/15 text-primary">Aktuell</Badge>}
            {s.archived && <Badge className="bg-muted text-muted-foreground">Archiviert</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{fmtDate(s.start_date, { day: "2-digit", month: "long", year: "numeric" })} – {fmtDate(s.end_date, { day: "2-digit", month: "long", year: "numeric" })} · {e.done}/{e.total} ECTS · Schnitt {fmtGrade(gradeAverage(mods))} · {fmtMinutes(minutes)} Lernzeit</p>
        </div>
        <Button variant="outline" onClick={() => openDialog({ kind: "semester", initial: s })}><Pencil /> Bearbeiten</Button>
      </div>

      <Tabs defaultValue="module">
        <TabsList className="mb-4 max-w-full justify-start overflow-x-auto [scrollbar-width:none] *:flex-none">
          <TabsTrigger value="module">Module ({mods.length})</TabsTrigger>
          <TabsTrigger value="unterlagen">Unterlagen ({sDocs.length})</TabsTrigger>
          <TabsTrigger value="abgaben">Abgaben ({submissions.length})</TabsTrigger>
          <TabsTrigger value="pruefungen">Prüfungen ({sExams.length})</TabsTrigger>
          <TabsTrigger value="notizen">Notizen ({sNotes.length})</TabsTrigger>
          <TabsTrigger value="projekte">Projekte ({sProjects.length})</TabsTrigger>
          <TabsTrigger value="statistik">Lernstatistik</TabsTrigger>
        </TabsList>
        <TabsContent value="module">
          <div className="grid gap-3 md:grid-cols-2">
            {mods.map((m) => (
              <Link key={m.id} href={`/module/${m.id}`} className="surface surface-hover flex items-center gap-3 p-4">
                <ModuleIcon module={m} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{m.name}</p>
                  <p className="text-xs text-muted-foreground">{m.code && `${m.code} · `}{m.ects} ECTS · {MODULE_STATUS[m.status]}</p>
                </div>
                <span className="text-sm tabular-nums">{fmtGrade(m.grade ?? null)}</span>
              </Link>
            ))}
            {!mods.length && <EmptyState icon={BookMarked} title="Keine Module in diesem Semester" text="Ordne Module im Modul-Dialog einem Semester zu." />}
          </div>
        </TabsContent>
        <TabsContent value="unterlagen">
          {sDocs.length ? <DocumentTable docs={sDocs} modules={modules} onPreview={setPreview} /> : <EmptyState icon={FileText} title="Keine Unterlagen" />}
        </TabsContent>
        <TabsContent value="abgaben"><div className="surface p-2"><TaskList tasks={submissions} modules={modules} empty={<EmptyState icon={FileText} title="Keine Abgaben" />} /></div></TabsContent>
        <TabsContent value="pruefungen">
          <ul className="space-y-2">
            {sExams.map((x) => (
              <li key={x.id} className="surface flex items-center gap-3 p-3 text-sm">
                <span className="flex-1">{x.title}</span><ModuleTag module={modules.find((m) => m.id === x.module_id)} />
                <span className="text-muted-foreground tabular-nums">{fmtDate(x.date, { day: "2-digit", month: "short", year: "numeric" })}, {fmtTime(x.date)}</span>
              </li>
            ))}
            {!sExams.length && <EmptyState icon={BookMarked} title="Keine Prüfungen" />}
          </ul>
        </TabsContent>
        <TabsContent value="notizen">
          <div className="space-y-2">
            {sNotes.map((n) => (
              <Link key={n.id} href={`/notizen?note=${n.id}`} className="surface surface-hover flex items-center gap-3 p-3 text-sm">
                <NotebookPen className="size-4 text-muted-foreground" /><span className="flex-1 truncate">{n.title}</span>
                {n.tags.map((t) => <span key={t} className="text-xs text-muted-foreground">#{t}</span>)}
              </Link>
            ))}
            {!sNotes.length && <EmptyState icon={NotebookPen} title="Keine Notizen" />}
          </div>
        </TabsContent>
        <TabsContent value="projekte">
          <div className="grid gap-3 md:grid-cols-2">
            {sProjects.map((p) => <Link key={p.id} href={`/projekte/${p.id}`} className="surface surface-hover p-4 font-medium">{p.name}</Link>)}
            {!sProjects.length && <EmptyState icon={FolderGit2} title="Keine Projekte" />}
          </div>
        </TabsContent>
        <TabsContent value="statistik">
          <div className="surface space-y-3 p-5">
            <p className="text-sm">Lernzeit gesamt: <span className="font-semibold">{fmtMinutes(minutes)}</span> in {inRange.length} Sessions</p>
            {mods.map((m) => {
              const min = inRange.filter((x) => x.module_id === m.id).reduce((a, x) => a + x.duration_minutes, 0)
              return (
                <div key={m.id}>
                  <div className="mb-1 flex justify-between text-sm"><span>{m.name}</span><span className="tabular-nums text-muted-foreground">{fmtMinutes(min)}</span></div>
                  <Progress value={minutes ? (min / minutes) * 100 : 0} color={m.color} />
                </div>
              )
            })}
          </div>
        </TabsContent>
      </Tabs>
      <DocumentPreview doc={preview} onClose={() => setPreview(null)} />
    </Page>
  )
}
