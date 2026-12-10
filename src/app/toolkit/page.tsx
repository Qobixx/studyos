"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Binary, Braces, Database, FileCode2, GitBranch, Regex, Sigma } from "lucide-react"
import { Page, PageHeader } from "@/components/common"
import { Formulas, GitCheatsheet, SqlNotes } from "@/components/tools/references"
import { Base64Tool, JsonFormatter, MarkdownPreview, RegexTester } from "@/components/tools/text-tools"
import { cn } from "@/lib/utils"

const TOOLS = {
  regex: { label: "Regex-Tester", icon: Regex, el: RegexTester },
  json: { label: "JSON-Formatter", icon: Braces, el: JsonFormatter },
  base64: { label: "Base64", icon: Binary, el: Base64Tool },
  markdown: { label: "Markdown-Vorschau", icon: FileCode2, el: MarkdownPreview },
  sql: { label: "SQL-Notizen", icon: Database, el: SqlNotes },
  git: { label: "Git-Befehle", icon: GitBranch, el: GitCheatsheet },
  formeln: { label: "Formelsammlung", icon: Sigma, el: Formulas },
} as const
type Tool = keyof typeof TOOLS

export default function ToolkitPage() {
  const params = useSearchParams()
  const router = useRouter()
  const tool = (params.get("tool") as Tool) in TOOLS ? (params.get("tool") as Tool) : "regex"
  const Active = TOOLS[tool].el
  return (
    <Page className="max-w-6xl">
      <PageHeader title="Developer Toolkit" description="Werkzeuge fürs Programmieren – laufen komplett lokal im Browser" />
      <div className="grid gap-4 md:grid-cols-[200px_minmax(0,1fr)]">
        <nav className="flex gap-1 overflow-x-auto md:flex-col" aria-label="Werkzeuge">
          {(Object.entries(TOOLS) as [Tool, (typeof TOOLS)[Tool]][]).map(([k, t]) => (
            <button key={k} onClick={() => router.replace(`/toolkit?tool=${k}`)} aria-current={k === tool ? "page" : undefined}
              className={cn("flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground", k === tool && "bg-muted text-foreground")}>
              <t.icon className="size-4" /> {t.label}
            </button>
          ))}
        </nav>
        <div className="surface min-w-0 p-5"><Active /></div>
      </div>
    </Page>
  )
}
