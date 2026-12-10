"use client"

import { addDays, isoDate, sameDay, startOfWeek } from "@/lib/dates"
import { cn } from "@/lib/utils"

export interface CalItem {
  id: string
  date: Date
  label: string
  color: string
  time?: string
  onClick: () => void
}

export const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]

/** First visible day (Monday) and the 42 days of a month grid. */
export function monthDays(month: Date): Date[] {
  const first = startOfWeek(new Date(month.getFullYear(), month.getMonth(), 1))
  return Array.from({ length: 42 }, (_, i) => addDays(first, i))
}

export function MonthGrid({ month, items, onDayClick }: { month: Date; items: CalItem[]; onDayClick?: (d: Date) => void }) {
  const days = monthDays(month)
  const today = new Date()
  const byDay = new Map<string, CalItem[]>()
  items.forEach((it) => byDay.set(isoDate(it.date), [...(byDay.get(isoDate(it.date)) ?? []), it]))
  return (
    <div className="surface overflow-hidden">
      <div className="grid grid-cols-7 border-b">
        {WEEKDAYS.map((d) => <div key={d} className="px-3 py-2 text-xs text-muted-foreground">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 grid-rows-6">
        {days.map((d) => {
          const list = byDay.get(isoDate(d)) ?? []
          const inMonth = d.getMonth() === month.getMonth()
          return (
            <div
              key={isoDate(d)}
              onDoubleClick={() => onDayClick?.(d)}
              className={cn("min-h-[104px] border-r border-b p-1.5 [&:nth-child(7n)]:border-r-0", !inMonth && "bg-muted/15")}
            >
              <div className={cn("mb-1 flex size-6 items-center justify-center rounded-full text-xs tabular-nums", sameDay(d, today) ? "bg-primary font-semibold text-primary-foreground" : inMonth ? "text-foreground/80" : "text-muted-foreground/50")}>
                {d.getDate()}
              </div>
              <div className="space-y-0.5">
                {list.slice(0, 3).map((it) => (
                  <button key={it.id} onClick={it.onClick} className="flex w-full items-center gap-1 truncate rounded px-1.5 py-0.5 text-left text-[11px] hover:brightness-125" style={{ background: `${it.color}22`, color: it.color }}>
                    {it.time && <span className="shrink-0 opacity-75">{it.time}</span>}
                    <span className="truncate text-foreground/90">{it.label}</span>
                  </button>
                ))}
                {list.length > 3 && <p className="px-1.5 text-[11px] text-muted-foreground">+{list.length - 3} weitere</p>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
