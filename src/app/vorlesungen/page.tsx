"use client"

import { useState } from "react"
import { GraduationCap } from "lucide-react"
import { Card, EmptyState, ModuleIcon, Page, PageHeader } from "@/components/common"
import { DocumentPreview } from "@/components/files/document-preview"
import { LectureList } from "@/components/lectures"
import { useTable } from "@/lib/db/store"
import type { StudyDocument } from "@/lib/types"

export default function LecturesPage() {
  const { rows: modules } = useTable("modules")
  const [preview, setPreview] = useState<StudyDocument | null>(null)
  const active = modules.filter((m) => m.status === "aktiv")
  return (
    <Page>
      <PageHeader title="Vorlesungen" description="Alle Vorlesungen deiner aktiven Module mit zugeordneten Unterlagen" />
      {active.length === 0 ? <EmptyState icon={GraduationCap} title="Keine aktiven Module" /> : (
        <div className="grid gap-4 xl:grid-cols-2">
          {active.map((m) => (
            <Card key={m.id} title={m.name} action={<ModuleIcon module={m} size="sm" />}>
              <LectureList moduleId={m.id} onPreview={setPreview} />
            </Card>
          ))}
        </div>
      )}
      <DocumentPreview doc={preview} onClose={() => setPreview(null)} />
    </Page>
  )
}
