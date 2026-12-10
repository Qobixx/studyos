"use client"

import { useState } from "react"
import { ImagePlus } from "lucide-react"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { DeleteButton, Field, ModuleSelect, NativeSelect } from "@/components/common"
import { FILE_IMG } from "@/components/markdown"
import { deleteRow, insertRow, updateRow, useTable } from "@/lib/db/store"
import { uploadDocuments } from "@/lib/files"
import { CARD_KIND } from "@/lib/meta"
import { clozeAnswers, newCardFields } from "@/lib/srs"
import { closeDialog } from "@/lib/ui"
import type { CardKind, Flashcard } from "@/lib/types"
import { FormDialog } from "./form-dialog"

const HINT: Record<CardKind, string> = {
  basic: "Frage vorne, Antwort hinten. Markdown, Code-Blöcke und LaTeX gehen.",
  code: "Code-Frage: z. B. „Was gibt dieser Code aus?“ mit einem ```java-Block.",
  mc: "Richtige Antwort hinten, falsche Antworten darunter (eine pro Zeile).",
  wahr_falsch: "Eine Aussage, die wahr oder falsch ist.",
  luecke: "Lücken mit {{doppelten geschweiften Klammern}} markieren.",
}

/** Uploads an image to Dateien and returns Markdown for it. */
function ImageButton({ moduleId, onInsert }: { moduleId: string | null; onInsert: (md: string) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
      <ImagePlus className="size-3.5" /> Bild
      <input type="file" accept="image/*" className="sr-only" onChange={async (e) => {
        const files = Array.from(e.target.files ?? [])
        e.target.value = ""
        const docs = await uploadDocuments(files, { module_id: moduleId, lecture_id: null, category: "sonstiges" })
        docs.forEach((d) => onInsert(`\n![${d.name}](${FILE_IMG}${d.id})\n`))
      }} />
    </label>
  )
}

export function CardForm({ initial }: { initial?: Partial<Flashcard> }) {
  const { rows: modules } = useTable("modules")
  const { rows: pages } = useTable("knowledge_pages")
  const [kind, setKind] = useState<CardKind>(initial?.kind ?? "basic")
  const [front, setFront] = useState(initial?.front ?? "")
  const [back, setBack] = useState(initial?.back ?? (initial?.kind === "wahr_falsch" ? "wahr" : ""))
  const [options, setOptions] = useState((initial?.options ?? []).join("\n"))
  const [moduleId, setModuleId] = useState<string | null>(initial?.module_id ?? null)
  const [pageId, setPageId] = useState<string | null>(initial?.page_id ?? null)
  const [topic, setTopic] = useState(initial?.topic ?? "")
  const [tags, setTags] = useState((initial?.tags ?? []).join(", "))
  const editing = !!initial?.id

  const save = async () => {
    if (kind === "luecke" && !clozeAnswers(front).length) {
      toast.error("Markiere mindestens eine Lücke mit {{…}}.")
      throw new Error("cloze")
    }
    const fields = {
      kind, front: front.trim(), module_id: moduleId, page_id: pageId, topic: topic.trim(),
      back: kind === "luecke" ? clozeAnswers(front).join(", ") : back.trim(),
      options: kind === "mc" ? options.split("\n").map((o) => o.trim()).filter(Boolean) : [],
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
    }
    if (editing) await updateRow("flashcards", initial!.id!, fields)
    else await insertRow("flashcards", { ...fields, ...newCardFields() })
  }

  return (
    <FormDialog
      title={editing ? "Karteikarte bearbeiten" : "Neue Karteikarte"}
      wide
      onSubmit={save}
      footerStart={editing && <DeleteButton onConfirm={async () => { await deleteRow("flashcards", initial!.id!); closeDialog() }} />}
    >
      <Field label="Fragetyp">
        <NativeSelect value={kind} onChange={(e) => setKind(e.target.value as CardKind)}>
          {Object.entries(CARD_KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </NativeSelect>
        <p className="text-xs text-muted-foreground">{HINT[kind]}</p>
      </Field>
      <Field label={kind === "wahr_falsch" ? "Aussage" : kind === "luecke" ? "Lückentext" : "Vorderseite"}>
        <Textarea required autoFocus rows={kind === "code" ? 7 : 3} value={front} onChange={(e) => setFront(e.target.value)} className={kind === "code" ? "font-mono text-[13px]" : undefined}
          placeholder={kind === "luecke" ? "Ein {{INNER JOIN}} liefert nur Zeilen mit Partner in beiden Tabellen." : "Was ist eine funktionale Abhängigkeit?"} />
        <ImageButton moduleId={moduleId} onInsert={(md) => setFront((f) => f + md)} />
      </Field>
      {kind === "wahr_falsch" ? (
        <Field label="Die Aussage ist …">
          <NativeSelect value={back} onChange={(e) => setBack(e.target.value)}><option value="wahr">wahr</option><option value="falsch">falsch</option></NativeSelect>
        </Field>
      ) : kind === "luecke" ? (
        <p className="rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">Lösung: {clozeAnswers(front).join(", ") || "–"}</p>
      ) : (
        <Field label={kind === "mc" ? "Richtige Antwort" : "Rückseite / Antwort"}>
          {kind === "mc"
            ? <Input required value={back} onChange={(e) => setBack(e.target.value)} placeholder="O(n log n)" />
            : <Textarea required rows={4} value={back} onChange={(e) => setBack(e.target.value)} className={kind === "code" ? "font-mono text-[13px]" : undefined} />}
          {kind !== "mc" && <ImageButton moduleId={moduleId} onInsert={(md) => setBack((b) => b + md)} />}
        </Field>
      )}
      {kind === "mc" && (
        <Field label="Falsche Antworten (eine pro Zeile)">
          <Textarea required rows={3} value={options} onChange={(e) => setOptions(e.target.value)} placeholder={"O(n)\nO(n²)\nO(log n)"} />
        </Field>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Modul"><ModuleSelect value={moduleId} onChange={(v) => { setModuleId(v); setPageId(null) }} modules={modules} /></Field>
        <Field label="Wissensseite">
          <NativeSelect value={pageId ?? ""} onChange={(e) => setPageId(e.target.value || null)}>
            <option value="">Keine</option>
            {pages.filter((p) => !moduleId || p.module_id === moduleId).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Thema"><Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="SQL" /></Field>
        <Field label="Tags (kommagetrennt)"><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Klausur, JOIN" /></Field>
      </div>
    </FormDialog>
  )
}
