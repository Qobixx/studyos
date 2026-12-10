"use client"

import Link from "next/link"
import { FolderGit2, GitBranch, Plus, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge, EmptyState, ModuleTag, Page, PageHeader, PriorityBadge, Progress, Segmented, Skeleton } from "@/components/common"
import { daysUntil, fmtDate } from "@/lib/dates"
import { useTable } from "@/lib/db/store"
import { PROJECT_STATUS } from "@/lib/meta"
import { projectProgress, repoName } from "@/lib/projects"
import { openDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"
import { useState } from "react"

type Filter = "offen" | "abgeschlossen" | "alle"

export default function ProjectsPage() {
  const { rows: projects, loading } = useTable("projects")
  const { rows: modules } = useTable("modules")
  const { rows: milestones } = useTable("milestones")
  const { rows: tasks } = useTable("tasks")
  const [filter, setFilter] = useState<Filter>("offen")
  const shown = projects
    .filter((p) => filter === "alle" || (filter === "abgeschlossen") === (p.status === "abgeschlossen"))
    .sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"))

  return (
    <Page className="max-w-6xl">
      <PageHeader title="Programmierprojekte" description="Projekte mit Meilensteinen, Aufgaben, Dokumentation, Dateien und Snippets"
        actions={<Button onClick={() => openDialog({ kind: "project" })}><Plus /> Neues Projekt</Button>} />
      <div className="mb-4">
        <Segmented<Filter> value={filter} onChange={setFilter} options={[{ value: "offen", label: "Laufend" }, { value: "abgeschlossen", label: "Abgeschlossen" }, { value: "alle", label: "Alle" }]} />
      </div>
      {loading ? <Skeleton className="h-48" /> : !projects.length ? (
        <div className="surface p-8">
          <EmptyState icon={FolderGit2} title="Noch keine Projekte" text="Lege Software-Projekte aus deinem Studium an, z. B. das SWT-Teamprojekt."
            action={<Button size="sm" onClick={() => openDialog({ kind: "project" })}><Plus /> Erstes Projekt</Button>} />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => {
            const mod = modules.find((m) => m.id === p.module_id)
            const progress = projectProgress(p, milestones, tasks)
            const days = p.deadline ? daysUntil(p.deadline) : null
            const repo = repoName(p.github_url)
            return (
              <Link key={p.id} href={`/projekte/${p.id}`} className="surface surface-hover flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{p.name}</p>
                  <Badge className={PROJECT_STATUS[p.status].className}>{PROJECT_STATUS[p.status].label}</Badge>
                </div>
                {p.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <PriorityBadge priority={p.priority} />
                  <ModuleTag module={mod} />
                  {p.team.length > 0 && <span className="inline-flex items-center gap-1"><Users className="size-3" />{p.team.length}</span>}
                  {repo && <span className="inline-flex items-center gap-1 font-mono"><GitBranch className="size-3" />{repo}</span>}
                </div>
                <div className="mt-auto pt-4">
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className={cn("text-muted-foreground", days !== null && days < 0 && p.status !== "abgeschlossen" && "text-destructive")}>
                      {p.deadline ? `Deadline ${fmtDate(p.deadline)}${days !== null && p.status !== "abgeschlossen" ? ` · ${days < 0 ? `${-days} Tage drüber` : `noch ${days} Tage`}` : ""}` : "Keine Deadline"}
                    </span>
                    <span className="tabular-nums">{progress}&nbsp;%</span>
                  </div>
                  <Progress value={progress} color={mod?.color} />
                </div>
              </Link>
            )
          })}
          {!shown.length && <p className="col-span-full py-8 text-center text-sm text-muted-foreground">Keine Projekte in dieser Ansicht.</p>}
        </div>
      )}
    </Page>
  )
}
