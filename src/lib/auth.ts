"use client"

import { useEffect, useState } from "react"
import { supabase, supabaseConfigured } from "./db/supabase"

export type AuthState =
  | { status: "local" }
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "signed-in"; email: string }

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>(supabaseConfigured ? { status: "loading" } : { status: "local" })
  useEffect(() => {
    if (!supabaseConfigured) return
    let alive = true
    let unsubscribe = () => {}
    const apply = (email: string | undefined | null, has: boolean) =>
      alive && setState(has ? { status: "signed-in", email: email ?? "" } : { status: "signed-out" })
    void supabase().then((client) => {
      if (!alive) return
      client.auth.getSession().then(({ data }) => apply(data.session?.user.email, !!data.session))
      const { data } = client.auth.onAuthStateChange((_e, session) => apply(session?.user.email, !!session))
      unsubscribe = () => data.subscription.unsubscribe()
    })
    return () => { alive = false; unsubscribe() }
  }, [])
  return state
}

export async function signOut() {
  if (supabaseConfigured) await (await supabase()).auth.signOut()
}
