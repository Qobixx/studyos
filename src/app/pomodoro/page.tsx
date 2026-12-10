"use client"

import Link from "next/link"
import { useState } from "react"
import { Bell, Maximize2, Settings2, Timer } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, Field, ModuleTag, Page, PageHeader } from "@/components/common"
import { SessionContext } from "@/components/timer/session-context"
import { TimerControls } from "@/components/timer/timer"
import { useTable } from "@/lib/db/store"
import { fmtMinutes, fmtTime, isoDate } from "@/lib/dates"
import { saveSettings, useTimerSettings, type TimerSettings } from "@/lib/timer"

function SettingsCard() {
  const current = useTimerSettings()
  const [s, setS] = useState<TimerSettings>(current)
  const field = (k: keyof TimerSettings, label: string, max: number) => (
    <Field label={label}>
      <Input type="number" min={1} max={max} value={s[k]} onChange={(e) => setS({ ...s, [k]: Math.max(1, Math.min(max, Number(e.target.value) || 1)) })} />
    </Field>
  )
  const changed = JSON.stringify(s) !== JSON.stringify(current)
  return (
    <Card title="Intervalle" icon={Settings2}>
      <div className="grid grid-cols-2 gap-3">
        {field("work", "Fokus (min)", 180)}
        {field("short", "Kurze Pause (min)", 60)}
        {field("long", "Lange Pause (min)", 90)}
        {field("every", "Lange Pause nach … Sessions", 12)}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" disabled={!changed} onClick={() => { saveSettings(s); toast.success("Intervalle gespeichert") }}>Speichern</Button>
        <Button size="sm" variant="ghost" onClick={() => setS({ work: 25, short: 5, long: 15, every: 4 })}>Standard 25/5/15</Button>
        {typeof Notification !== "undefined" && Notification.permission === "default" && (
          <Button size="sm" variant="ghost" onClick={() => Notification.requestPermission()}><Bell /> Desktop-Hinweise erlauben</Button>
        )}
      </div>
    </Card>
  )
}

export default function PomodoroPage() {
  const { rows: sessions } = useTable("study_sessions")
  const { rows: modules } = useTable("modules")
  const today = sessions.filter((x) => isoDate(new Date(x.started_at)) === isoDate()).sort((a, b) => b.started_at.localeCompare(a.started_at))
  const minutes = today.reduce((a, x) => a + x.duration_minutes, 0)

  return (
    <Page className="max-w-5xl">
      <PageHeader title="Pomodoro Timer" description="Fokus-Sessions werden automatisch als Lernzeit gespeichert"
        actions={<Button variant="outline" asChild><Link href="/study-mode"><Maximize2 /> Study Mode</Link></Button>} />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="surface space-y-6 p-6">
          <TimerControls />
          <SessionContext />
        </div>
        <div className="space-y-4">
          <SettingsCard />
          <Card title={`Heute · ${fmtMinutes(minutes)}`} icon={Timer}>
            {today.length ? (
              <ul className="-mx-1 space-y-1">
                {today.map((x) => (
                  <li key={x.id} className="flex items-center gap-2 rounded-md px-1 py-1 text-sm">
                    <span className="w-12 text-xs text-muted-foreground tabular-nums">{fmtTime(x.started_at)}</span>
                    <span className="flex-1 truncate">{x.notes?.split("\n")[0] || (x.kind === "pomodoro" ? "Pomodoro" : "Lernzeit")}</span>
                    <ModuleTag module={modules.find((m) => m.id === x.module_id)} />
                    <span className="w-14 text-right text-xs tabular-nums">{x.duration_minutes} min</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">Heute noch keine Session.</p>}
          </Card>
        </div>
      </div>
    </Page>
  )
}
