"use client"

import { useState } from "react"
import { ArrowDownUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Field } from "@/components/common"
import { CopyButton } from "@/components/code"
import { Markdown } from "@/components/markdown"
import { formatJson, fromBase64, regexMatches, toBase64 } from "@/lib/tools"
import { cn } from "@/lib/utils"

const mono = "font-mono text-[13px]"

export function RegexTester() {
  const [pattern, setPattern] = useState("(\\d{2})\\.(\\d{2})\\.(\\d{4})")
  const [flags, setFlags] = useState("g")
  const [text, setText] = useState("Abgabe am 14.01.2027, Klausur am 09.02.2027.")
  const { matches, error } = regexMatches(pattern, flags, text)
  // Highlight matches in the text (zero-length matches are skipped).
  const parts: { t: string; hit: boolean }[] = []
  let last = 0
  for (const m of matches) {
    if (!m.text || m.index < last) continue
    parts.push({ t: text.slice(last, m.index), hit: false }, { t: m.text, hit: true })
    last = m.index + m.text.length
  }
  parts.push({ t: text.slice(last), hit: false })
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <Field label="Muster"><Input value={pattern} onChange={(e) => setPattern(e.target.value)} className={mono} spellCheck={false} aria-invalid={!!error} /></Field>
        <Field label="Flags"><Input value={flags} onChange={(e) => setFlags(e.target.value.replace(/[^dgimsuvy]/g, ""))} className={mono} placeholder="gim" /></Field>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Field label="Testtext"><Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} className={mono} spellCheck={false} /></Field>
      <div>
        <p className="mb-1.5 text-xs text-muted-foreground">{matches.length} Treffer</p>
        <pre className={cn("rounded-lg border bg-muted/30 p-3 whitespace-pre-wrap", mono)}>
          {parts.map((p, i) => (p.hit ? <mark key={i} className="rounded bg-primary/25 px-0.5 text-foreground">{p.t}</mark> : p.t))}
        </pre>
      </div>
      {matches.some((m) => m.groups.length) && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 pr-3">#</th><th className="pr-3">Treffer</th>{matches[0].groups.map((_, i) => <th key={i} className="pr-3">Gruppe {i + 1}</th>)}</tr></thead>
            <tbody className={mono}>
              {matches.slice(0, 50).map((m, i) => (
                <tr key={i} className="border-t border-border/50"><td className="py-1 pr-3 text-muted-foreground">{i + 1}</td><td className="pr-3">{m.text}</td>{m.groups.map((g, j) => <td key={j} className="pr-3">{g ?? "–"}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export function JsonFormatter() {
  const [input, setInput] = useState('{"modul":"Datenbanken","ects":6,"themen":["SQL","Normalisierung"]}')
  const [indent, setIndent] = useState<number | "min">(2)
  const { output, error } = formatJson(input, indent)
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {([2, 4, "min"] as const).map((v) => (
          <Button key={v} size="sm" variant={indent === v ? "secondary" : "ghost"} onClick={() => setIndent(v)}>{v === "min" ? "Minifizieren" : `${v} Leerzeichen`}</Button>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Field label="Eingabe"><Textarea rows={14} value={input} onChange={(e) => setInput(e.target.value)} className={mono} spellCheck={false} aria-invalid={!!error} /></Field>
        <div>
          <div className="mb-1.5 flex items-center justify-between"><span className="text-sm font-medium">{error ? "Fehler" : "Ergebnis"}</span>{output && <CopyButton text={output} />}</div>
          {error ? <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>
            : <pre className={cn("max-h-80 overflow-auto rounded-lg border bg-muted/30 p-3", mono)}>{output}</pre>}
        </div>
      </div>
    </div>
  )
}

export function Base64Tool() {
  const [plain, setPlain] = useState("Hallo StudyOS ✓")
  const [encoded, setEncoded] = useState(() => toBase64("Hallo StudyOS ✓"))
  const [error, setError] = useState("")
  return (
    <div className="grid gap-3">
      <Field label="Text (UTF-8)">
        <Textarea rows={5} value={plain} className={mono} onChange={(e) => { setPlain(e.target.value); setEncoded(toBase64(e.target.value)); setError("") }} />
      </Field>
      <ArrowDownUp className="mx-auto size-4 text-muted-foreground" />
      <Field label="Base64">
        <Textarea rows={5} value={encoded} className={mono} aria-invalid={!!error} spellCheck={false} onChange={(e) => {
          setEncoded(e.target.value)
          try { setPlain(fromBase64(e.target.value)); setError("") } catch { setError("Kein gültiges Base64 (oder kein UTF-8-Text).") }
        }} />
        {error && <p className="text-xs text-destructive">{error}</p>}
      </Field>
    </div>
  )
}

export function MarkdownPreview() {
  const [md, setMd] = useState("# Überschrift\n\n**Fett**, *kursiv*, `code`\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n$$E = mc^2$$\n\n```java\nSystem.out.println(\"Hallo\");\n```")
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Textarea rows={18} value={md} onChange={(e) => setMd(e.target.value)} className={mono} aria-label="Markdown" />
      <div className="max-h-[28rem] overflow-auto rounded-lg border p-4"><Markdown>{md}</Markdown></div>
    </div>
  )
}
