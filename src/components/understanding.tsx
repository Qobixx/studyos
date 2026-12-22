"use client"

import { updateRow } from "@/lib/db/store"
import { UNDERSTANDING, UNDERSTANDING_ORDER, understandingSummary } from "@/lib/understanding"
import { cn } from "@/lib/utils"
import type { StudyDocument } from "@/lib/types"

/** Three-step self-assessment for one file. Clicking the active step clears it. */
export function UnderstandingPicker({ doc }: { doc: StudyDocument }) {
  const current = doc.understanding ?? null
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={`Verständnis ${doc.name}`}>
      {UNDERSTANDING_ORDER.map((k) => {
        const u = UNDERSTANDING[k]
        const active = current === k
        return (
          <button key={k} type="button" aria-pressed={active} title={u.label}
            onClick={() => void updateRow("documents", doc.id, { understanding: active ? null : k })}
            className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] transition-colors",
              active ? cn("border-current bg-current/10", u.text) : "text-muted-foreground hover:text-foreground")}>
            <span className={cn("size-1.5 rounded-full", u.dot)} />{u.short}
          </button>
        )
      })}
    </div>
  )
}

/** Understanding summed up over files (of a lecture or a module): stacked bar (unklar / teilweise / sitzt / offen) and a score. */
export function UnderstandingBar({ files, label = "Verständnis gesamt", compact }: { files: StudyDocument[]; label?: string; compact?: boolean }) {
  const s = understandingSummary(files)
  if (!s.total && !compact) return <p className="text-sm text-muted-foreground">Noch keine Dateien in den Vorlesungen. Lade welche hoch und bewerte sie dort einzeln.</p>
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
        <span>{label}</span>
        <span className="tabular-nums">{!s.total ? "keine Dateien" : s.score === null ? "noch nicht bewertet" : `${s.rated < s.total ? `${s.rated} von ${s.total} Dateien bewertet · ` : ""}${s.score} %`}</span>
      </div>
      <div className="mt-1.5 flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted" role="img"
        aria-label={UNDERSTANDING_ORDER.map((k) => `${UNDERSTANDING[k].label}: ${s.counts[k]}`).join(", ") + `, nicht bewertet: ${s.counts.offen}`}>
        {s.total > 0 && UNDERSTANDING_ORDER.map((k) => s.counts[k] > 0 && <span key={k} className={UNDERSTANDING[k].dot} style={{ width: `${(s.counts[k] / s.total) * 100}%` }} />)}
      </div>
      {!compact && (
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {UNDERSTANDING_ORDER.map((k) => (
            <li key={k} className="inline-flex items-center gap-1.5"><span className={cn("size-2 rounded-full", UNDERSTANDING[k].dot)} />{UNDERSTANDING[k].label} <span className="text-muted-foreground tabular-nums">{s.counts[k]}</span></li>
          ))}
          <li className="inline-flex items-center gap-1.5 text-muted-foreground"><span className="size-2 rounded-full bg-muted-foreground/40" />Nicht bewertet <span className="tabular-nums">{s.counts.offen}</span></li>
        </ul>
      )}
    </div>
  )
}
