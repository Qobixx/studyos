"use client"

import Link from "next/link"
import { useEffect, useState, type ComponentProps } from "react"
import ReactMarkdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"
import remarkMath from "remark-math"
import rehypeKatex from "rehype-katex"
import { Highlighted } from "@/components/code"
import { db, useTable } from "@/lib/db/store"
import { cn } from "@/lib/utils"

/** Prefix for images stored in StudyOS: ![Alt](/datei/<document-id>) */
export const FILE_IMG = "/datei/"

/** Resolves an uploaded image to a (signed or blob) URL. */
function StoredImage({ id, alt }: { id: string; alt?: string }) {
  const { rows: docs } = useTable("documents")
  const doc = docs.find((d) => d.id === id)
  const [res, setRes] = useState<{ id: string; url: string } | null>(null)
  useEffect(() => {
    if (!doc) return
    let alive = true
    let objectUrl: string | null = null
    db.fileUrl(doc.storage_path).then((u) => {
      if (u.startsWith("blob:")) objectUrl = u
      if (alive) setRes({ id: doc.id, url: u })
    }).catch(() => undefined)
    return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [doc])
  if (!doc) return <span className="text-xs text-muted-foreground">[Bild nicht gefunden]</span>
  // eslint-disable-next-line @next/next/no-img-element -- blob/signed URLs, next/image cannot optimize them
  return res?.id === id ? <img src={res.url} alt={alt ?? doc.name} /> : <span className="text-xs text-muted-foreground">Bild lädt…</span>
}

const components: Components = {
  code: ({ className, children, node: _node, ...rest }) => { // eslint-disable-line @typescript-eslint/no-unused-vars
    const lang = /language-([\w+-]+)/.exec(className ?? "")?.[1]
    return lang && typeof children === "string"
      ? <code className={className} {...rest}><Highlighted code={children.replace(/\n$/, "")} language={lang} /></code>
      : <code className={className} {...rest}>{children}</code>
  },
  a: ({ href = "", children, node: _node, ...rest }) => // eslint-disable-line @typescript-eslint/no-unused-vars
    href.startsWith("/") ? <Link href={href} {...(rest as Omit<ComponentProps<typeof Link>, "href">)}>{children}</Link>
      : <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>,
  img: ({ src, alt, node: _node, ...rest }) => { // eslint-disable-line @typescript-eslint/no-unused-vars
    if (typeof src === "string" && src.startsWith(FILE_IMG)) return <StoredImage id={src.slice(FILE_IMG.length)} alt={alt} />
    // eslint-disable-next-line @next/next/no-img-element -- arbitrary external images in user notes
    return <img src={typeof src === "string" ? src : undefined} alt={alt} {...rest} />
  },
}

/** Renders Markdown with GFM (tables, checklists) and LaTeX ($…$, $$…$$). Raw HTML is not rendered (XSS-safe). */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <article className={cn("prose-study", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]} components={components}>{children}</ReactMarkdown>
    </article>
  )
}
