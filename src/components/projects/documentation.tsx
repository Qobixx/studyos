"use client"

import { useEffect, useRef, useState } from "react"
import { MarkdownEditor } from "@/components/markdown-editor"
import { updateRow } from "@/lib/db/store"
import type { Project } from "@/lib/types"

/** Project documentation (Markdown), saved automatically. */
export function Documentation({ project }: { project: Project }) {
  const [text, setText] = useState(project.documentation)
  const latest = useRef(text)
  useEffect(() => {
    latest.current = text
    if (text === project.documentation) return
    const t = setTimeout(() => void updateRow("projects", project.id, { documentation: text }), 600)
    return () => clearTimeout(t)
  }, [text, project.id, project.documentation])
  // flush pending edits when leaving the tab
  useEffect(() => () => { if (latest.current !== project.documentation) void updateRow("projects", project.id, { documentation: latest.current }) }, [project.id]) // eslint-disable-line react-hooks/exhaustive-deps
  return <MarkdownEditor value={text} onChange={setText} moduleId={project.module_id} placeholder={"# Architektur\n\nSetup, Entscheidungen, API …"} />
}
