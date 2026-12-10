"use client"

import { Loader2 } from "lucide-react"
import { useState, type FormEvent, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { closeDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"

/** Shared dialog shell: title, form body, footer with optional delete + save. */
export function FormDialog({ title, description, onSubmit, children, footerStart, wide, submitLabel = "Speichern" }: {
  title: string
  description?: string
  onSubmit: () => Promise<unknown>
  children: ReactNode
  footerStart?: ReactNode
  wide?: boolean
  submitLabel?: string
}) {
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await onSubmit()
      closeDialog()
    } catch {
      // error toast already shown by the store
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && closeDialog()}>
      <DialogContent className={cn("max-h-[90dvh] overflow-y-auto p-6", wide ? "sm:max-w-2xl" : "sm:max-w-lg")}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          {children}
          <div className="mt-2 flex items-center gap-2">
            {footerStart}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="ghost" onClick={closeDialog}>Abbrechen</Button>
              <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}{submitLabel}</Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
