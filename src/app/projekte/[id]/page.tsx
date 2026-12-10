"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useState } from "react"
import { ArrowLeft, CalendarClock, Code2, ExternalLink, FileText, FolderGit2, GitBranch, Milestone as MilestoneIcon, NotebookPen, Pencil, Plus, Upload, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge, Card, EmptyState, ModuleTag, Page, PriorityBadge, Progress, Skeleton } from "@/components/common"
import { CodeBlock } from "@/components/code"
import { DocumentPreview } from "@/components/files/document-preview"
import { DocumentTable } from "@/components/files/document-table"
import { Documentation } from "@/components/projects/documentation"
import { Milestones } from "@/components/projects/milestones"
import { TaskList, sortTasks } from "@/components/tasks/task-list"
import { daysUntil, fmtDate } from "@/lib/dates"
import { useTable } from "@/lib/db/store"
import { LANGUAGES } from "@/lib/highlight"
import { PROJECT_STATUS } from "@/lib/meta"
import { projectProgress, repoName } from "@/lib/projects"
import { openDialog } from "@/lib/ui"
import type { StudyDocument } from "@/lib/types"

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { rows: projects, loading } = useTable("projects")
  const { rows: modules } = useTable("modules")
  const { rows: milestones } = useTable("milestones")
  const { rows: tasks } = useTable("tasks")
  const { rows: docs } = useTable("documents")
  const { rows: notes } = useTable("notes")
  const { rows: snippets } = useTable("code_snippets")
  const [preview, setPreview] = useState<StudyDocument | null>(null)
  const p = projects.find((x) => x.id === id)

  if (loading) return <Page><Skeleton className="h-40" /></Page>
  if (!p) return <Page><EmptyState icon={FolderGit2} title="Projekt nicht gefunden" action={<Link href="/projekte" className="text-sm text-primary">Zu den Projekten</Link>} /></Page>

  const mod = modules.find((m) => m.id === p.module_id)
  const pTasks = sortTasks(tasks.filter((t) => t.project_id === p.id && !t.archived))
  const pDocs = docs.filter((d) => d.project_id === p.id)
  const pNotes = notes.filter((n) => n.project_id === p.id).sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  const pSnippets = snippets.filter((s) => s.project_id === p.id)
  const progress = projectProgress(p, milestones, tasks)
  const repo = repoName(p.github_url)
  const days = p.deadline ? daysUntil(p.deadline) : null

  return (
    <Page className="max-w-6xl">
      <Link href="/projekte" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Projekte</Link>
      <div className="mb-6 flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{p.name}</h1>
            <Badge className={PROJECT_STATUS[p.status].className}>{PROJECT_STATUS[p.status].label}</Badge>
            <PriorityBadge priority={p.priority} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <ModuleTag module={mod} />
            {p.deadline && <span className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" />{fmtDate(p.deadline, { day: "2-digit", month: "long", year: "numeric" })}{days !== null && days >= 0 && p.status !== "abgeschlossen" && ` · noch ${days} Tage`}</span>}
            {p.team.length > 0 && <span className="inline-flex items-center gap-1"><Users className="size-3.5" />{p.team.join(", ")}</span>}
          </div>
        </div>
        <Button variant="outline" onClick={() => openDialog({ kind: "project", initial: p })}><Pencil /> Bearbeiten</Button>
      </div>

      <Tabs defaultValue="uebersicht">
        <TabsList className="mb-4 max-w-full justify-start overflow-x-auto [scrollbar-width:none] *:flex-none">
          <TabsTrigger value="uebersicht">Übersicht</TabsTrigger>
          <TabsTrigger value="aufgaben">Aufgaben ({pTasks.filter((t) => t.status !== "erledigt").length})</TabsTrigger>
          <TabsTrigger value="doku">Dokumentation</TabsTrigger>
          <TabsTrigger value="dateien">Dateien ({pDocs.length})</TabsTrigger>
          <TabsTrigger value="notizen">Notizen ({pNotes.length})</TabsTrigger>
          <TabsTrigger value="snippets">Snippets ({pSnippets.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="uebersicht">
          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <Card title="Meilensteine" icon={MilestoneIcon}><Milestones projectId={p.id} /></Card>
            <div className="space-y-4">
              <Card title="Fortschritt">
                <div className="mb-1.5 flex justify-between text-sm"><span className="text-muted-foreground">Meilensteine + Aufgaben</span><span className="tabular-nums">{progress}&nbsp;%</span></div>
                <Progress value={progress} color={mod?.color} />
              </Card>
              <Card title="Repository" icon={GitBranch}>
                {repo ? (
                  <a href={p.github_url!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-mono text-sm text-primary hover:underline">{repo} <ExternalLink className="size-3.5" /></a>
                ) : <p className="text-sm text-muted-foreground">Kein GitHub-Link hinterlegt.</p>}
                <p className="mt-2 text-xs text-muted-foreground">Nur Verknüpfung per Link. Commits, Issues und Pull Requests werden nicht abgerufen (keine GitHub-API angebunden).</p>
              </Card>
              {p.description && <Card title="Beschreibung"><p className="text-sm whitespace-pre-wrap">{p.description}</p></Card>}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="aufgaben">
          <div className="surface p-2">
            <div className="flex justify-end p-2"><Button size="sm" variant="outline" onClick={() => openDialog({ kind: "task", initial: { project_id: p.id, module_id: p.module_id, category: "projekt" } })}><Plus /> Aufgabe</Button></div>
            <TaskList tasks={pTasks} modules={modules} empty={<EmptyState icon={Plus} title="Keine Aufgaben im Projekt" />} />
          </div>
        </TabsContent>

        <TabsContent value="doku"><Documentation key={p.id} project={p} /></TabsContent>

        <TabsContent value="dateien">
          <div className="space-y-3">
            <div className="flex justify-end"><Button size="sm" variant="outline" onClick={() => openDialog({ kind: "upload", moduleId: p.module_id, projectId: p.id })}><Upload /> Datei hochladen</Button></div>
            {pDocs.length ? <DocumentTable docs={pDocs} modules={modules} onPreview={setPreview} /> : <EmptyState icon={FileText} title="Keine Dateien im Projekt" />}
          </div>
        </TabsContent>

        <TabsContent value="notizen">
          <div className="space-y-2">
            <div className="flex justify-end"><Button size="sm" variant="outline" onClick={() => openDialog({ kind: "note", initial: { project_id: p.id, module_id: p.module_id } })}><Plus /> Notiz</Button></div>
            {pNotes.map((n) => (
              <Link key={n.id} href={`/notizen?note=${n.id}`} className="surface surface-hover flex items-center gap-3 p-3">
                <NotebookPen className="size-4 text-muted-foreground" /><span className="flex-1 truncate text-sm">{n.title}</span>
                <span className="text-xs text-muted-foreground">{fmtDate(n.updated_at)}</span>
              </Link>
            ))}
            {!pNotes.length && <EmptyState icon={NotebookPen} title="Keine Notizen im Projekt" />}
          </div>
        </TabsContent>

        <TabsContent value="snippets">
          <div className="space-y-3">
            <div className="flex justify-end"><Button size="sm" variant="outline" onClick={() => openDialog({ kind: "snippet", initial: { project_id: p.id, module_id: p.module_id } })}><Plus /> Snippet</Button></div>
            {pSnippets.map((s) => (
              <div key={s.id} className="surface p-4">
                <div className="mb-2 flex items-center gap-2">
                  <p className="font-medium">{s.title}</p>
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{LANGUAGES[s.language] ?? s.language}</span>
                  <Button size="icon" variant="ghost" className="ml-auto size-7" aria-label="Bearbeiten" onClick={() => openDialog({ kind: "snippet", initial: s })}><Pencil className="size-3.5" /></Button>
                </div>
                <CodeBlock code={s.code} language={s.language} />
              </div>
            ))}
            {!pSnippets.length && <EmptyState icon={Code2} title="Keine Snippets im Projekt" />}
          </div>
        </TabsContent>
      </Tabs>
      <DocumentPreview doc={preview} onClose={() => setPreview(null)} />
    </Page>
  )
}
