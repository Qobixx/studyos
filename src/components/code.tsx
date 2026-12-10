"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"
import { TOKEN_CLASS, tokenize } from "@/lib/highlight"
import { cn } from "@/lib/utils"

/** Highlighted code (no wrapper). */
export function Highlighted({ code, language }: { code: string; language: string }) {
  return <>{tokenize(code, language).map((t, i) => (t.kind === "plain" ? t.text : <span key={i} className={TOKEN_CLASS[t.kind]}>{t.text}</span>))}</>
}

export function CopyButton({ text, className }: { text: string; className?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button type="button" aria-label="Code kopieren" title="Kopieren" className={cn("rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground", className)}
      onClick={async () => { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1200) }}>
      {done ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
    </button>
  )
}

/** Code block with highlighting and a copy button. */
export function CodeBlock({ code, language, className }: { code: string; language: string; className?: string }) {
  return (
    <div className={cn("group relative", className)}>
      <pre className="overflow-x-auto rounded-lg border bg-muted/40 p-3 font-mono text-[13px] leading-relaxed"><code><Highlighted code={code} language={language} /></code></pre>
      <CopyButton text={code} className="absolute top-1.5 right-1.5 bg-card/80 opacity-0 group-hover:opacity-100 focus:opacity-100" />
    </div>
  )
}
