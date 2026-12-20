"use client"

import { useState, type FormEvent } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field } from "@/components/common"
import { supabase } from "@/lib/db/supabase"

export function LoginScreen() {
  const [mode, setMode] = useState<"login" | "signup">("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    const auth = (await supabase()).auth
    const { error, data } =
      mode === "login" ? await auth.signInWithPassword({ email, password }) : await auth.signUp({ email, password })
    setBusy(false)
    if (error) setMessage({ tone: "error", text: error.message })
    else if (mode === "signup" && !data.session) setMessage({ tone: "info", text: "Bestätige deine E-Mail-Adresse über den Link in deinem Postfach." })
  }

  return (
    <div className="page-glow flex min-h-dvh items-center justify-center p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <form onSubmit={submit} className="surface w-full max-w-sm space-y-4 p-7">
        <div className="mb-2 flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 font-bold text-white">S</div>
          <div>
            <h1 className="font-semibold">StudyOS</h1>
            <p className="text-xs text-muted-foreground">{mode === "login" ? "Melde dich an" : "Konto erstellen"}</p>
          </div>
        </div>
        <Field label="E-Mail">
          <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Passwort">
          <Input type="password" required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {message && <p className={message.tone === "error" ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{message.text}</p>}
        <Button type="submit" className="w-full" size="lg" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />} {mode === "login" ? "Anmelden" : "Registrieren"}
        </Button>
        <button type="button" className="w-full text-center text-xs text-muted-foreground hover:text-foreground" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "Noch kein Konto? Registrieren" : "Schon registriert? Anmelden"}
        </button>
      </form>
    </div>
  )
}
