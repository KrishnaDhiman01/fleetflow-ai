"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"

export default function HomePage() {
  const { user } = useAuth()
  const router = useRouter()

  useEffect(() => {
    router.replace(user ? "/dashboard" : "/login")
  }, [user, router])

  return (
    <div className="min-h-screen bg-[#08090a] flex items-center justify-center text-zinc-600 text-xs font-bold uppercase tracking-widest">
      Loading…
    </div>
  )
}
