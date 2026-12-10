"use client"

import { Timer } from "lucide-react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Card } from "@/components/common"
import { addDays, fmtMinutes, isoDate, startOfDay } from "@/lib/dates"
import type { StudySession } from "@/lib/types"

export function StudyTimeChart({ sessions }: { sessions: StudySession[] }) {
  const today = startOfDay(new Date())
  const data = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6)
    const key = isoDate(d)
    const min = sessions.filter((s) => isoDate(new Date(s.started_at)) === key).reduce((a, s) => a + s.duration_minutes, 0)
    return { day: d.toLocaleDateString("de-DE", { weekday: "short" }), min }
  })
  const total = data.reduce((a, d) => a + d.min, 0)
  const demo = sessions.some((s) => s.is_demo)
  return (
    <Card title="Lernzeit · letzte 7 Tage" icon={Timer} action={<span className="text-xs tabular-nums text-muted-foreground">{fmtMinutes(total)}{demo && " · inkl. Demodaten"}</span>}>
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ left: -24, right: 4, top: 6 }}>
            <defs>
              <linearGradient id="studyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7c7cff" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#7c7cff" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="rgb(128 128 128 / 0.15)" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "#8a90a2", fontSize: 11 }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fill: "#8a90a2", fontSize: 11 }} allowDecimals={false} />
            <Tooltip
              cursor={{ stroke: "rgb(128 128 128 / 0.3)" }}
              contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }}
              formatter={(v) => [fmtMinutes(Number(v)), "Lernzeit"]}
            />
            <Area type="monotone" dataKey="min" stroke="#7c7cff" strokeWidth={2} fill="url(#studyFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
