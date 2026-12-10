"use client"

import { CheckCircle2, Flag, GraduationCap, Pencil, Plus, Target } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { EmptyState, ModuleTag, Page, PageHeader, Skeleton } from "@/components/common"
import { daysUntil, fmtDate } from "@/lib/dates"
import { updateRow, useTable } from "@/lib/db/store"
import { openDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"
import type { LearningGoal, Module } from "@/lib/types"

async function setProgress(g: LearningGoal, progress: number) {
  const achieved = progress >= 100
  await updateRow("learning_goals", g.id, { progress, achieved_at: achieved ? (g.achieved_at ?? new Date().toISOString()) : null })
  if (achieved && !g.achieved_at) toast.success("Lernziel erreicht", { description: g.title })
}

function GoalRow({ g, module }: { g: LearningGoal; module?: Module }) {
  const days = g.target_date ? daysUntil(g.target_date) : null
  const late = days !== null && days < 0 && !g.achieved_at
  return (
    <li className="surface flex flex-wrap items-center gap-4 p-4">
      <div className="min-w-[min(100%,14rem)] flex-1">
        <p className={cn("font-medium", g.achieved_at && "text-muted-foreground")}>{g.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <ModuleTag module={module} />
          {g.target_date && <span className={cn(late && "text-destructive")}>bis {fmtDate(g.target_date, { weekday: "short", day: "2-digit", month: "short" })}{days !== null && !g.achieved_at && ` · ${days < 0 ? `${-days} Tage drüber` : days === 0 ? "heute" : `noch ${days} Tage`}`}</span>}
          {g.achieved_at && <span className="text-success">erreicht am {fmtDate(g.achieved_at)}</span>}
        </div>
      </div>
      <div className="flex w-full items-center gap-3 sm:w-64">
        <input type="range" min={0} max={100} step={5} value={g.progress} aria-label={`Fortschritt ${g.title}`}
          onChange={(e) => void setProgress(g, Number(e.target.value))} className="flex-1 accent-[var(--primary)]" />
        <span className="w-10 text-right text-sm tabular-nums">{g.progress}&nbsp;%</span>
      </div>
      <div className="flex gap-1">
        {!g.achieved_at && <Button size="sm" variant="ghost" onClick={() => void setProgress(g, 100)}><CheckCircle2 /> Erreicht</Button>}
        <Button size="icon" variant="ghost" aria-label="Bearbeiten" onClick={() => openDialog({ kind: "goal", initial: g })}><Pencil /></Button>
      </div>
    </li>
  )
}

export default function GoalsPage() {
  const { rows: goals, loading } = useTable("learning_goals")
  const { rows: modules } = useTable("modules")
  const sorted = [...goals].sort((a, b) => (a.target_date ?? "9999").localeCompare(b.target_date ?? "9999"))
  const active = sorted.filter((g) => !g.achieved_at)
  const groups = [
    { title: "Modulziele", icon: GraduationCap, list: active.filter((g) => g.module_id) },
    { title: "Semester- und persönliche Ziele", icon: Flag, list: active.filter((g) => !g.module_id) },
    { title: "Erreicht", icon: CheckCircle2, list: sorted.filter((g) => g.achieved_at).sort((a, b) => b.achieved_at!.localeCompare(a.achieved_at!)) },
  ]

  return (
    <Page className="max-w-4xl">
      <PageHeader title="Ziele" description={`${active.length} aktiv · ${goals.length - active.length} erreicht`}
        actions={<Button onClick={() => openDialog({ kind: "goal" })}><Plus /> Neues Ziel</Button>} />
      {loading ? <Skeleton className="h-48" /> : !goals.length ? (
        <div className="surface p-8">
          <EmptyState icon={Target} title="Noch keine Lernziele" text="Zum Beispiel: „Ich möchte bis Freitag SQL-JOINs sicher beherrschen.“"
            action={<Button size="sm" onClick={() => openDialog({ kind: "goal" })}><Plus /> Erstes Ziel</Button>} />
        </div>
      ) : (
        <div className="space-y-6">
          {groups.filter((g) => g.list.length).map((grp) => (
            <section key={grp.title}>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-muted-foreground"><grp.icon className="size-4" /> {grp.title}</p>
              <ul className="space-y-2">{grp.list.map((g) => <GoalRow key={g.id} g={g} module={modules.find((m) => m.id === g.module_id)} />)}</ul>
            </section>
          ))}
        </div>
      )}
    </Page>
  )
}
