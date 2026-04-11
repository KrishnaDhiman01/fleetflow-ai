"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Bus, Shield, UserCircle2 } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/contexts/auth-context"

export default function LoginPage() {
  const { user, login } = useAuth()
  const router = useRouter()
  const [email, setEmail] = useState("")

  useEffect(() => {
    if (user) router.replace("/dashboard")
  }, [user, router])

  const go = (role: "admin" | "driver" | "student") => {
    if (!email.trim() && role !== "driver") {
        toast.error("Please enter your GEHU Email ID.");
        return;
    }
    login(role, email.trim())
    toast.success(role === "admin" ? "Welcome, Admin" : role === "student" ? "Welcome, Student" : "Welcome, Driver", {
      description: "Fleet command unlocked — redirecting to dashboard.",
    })
    router.push("/dashboard")
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#08090a] relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(16,185,129,0.12),transparent_50%),radial-gradient(ellipse_at_80%_80%,rgba(45,212,191,0.08),transparent_45%)] pointer-events-none" />
      <div className="absolute inset-0 opacity-[0.07] bg-[linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] bg-[size:48px_48px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
        className="relative w-full max-w-md rounded-[32px] border border-white/10 bg-[#141517]/70 backdrop-blur-2xl shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_24px_80px_rgba(0,0,0,0.55)] p-10"
      >
        <div className="flex justify-center mb-8">
          <div className="h-16 w-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shadow-[0_0_32px_rgba(16,185,129,0.2)]">
            <Bus className="h-8 w-8 text-emerald-400" />
          </div>
        </div>
        <h1 className="text-center text-3xl font-black text-white tracking-tight">InstaRoute</h1>
        <p className="text-center text-[10px] font-black text-zinc-500 uppercase tracking-[0.25em] mt-2 mb-8">
          Enterprise Fleet OS
        </p>

        <div className="mb-6">
          <input
            type="email"
            placeholder="Enter your GEHU Email ID..."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-4 text-sm font-bold outline-none focus:border-emerald-500/50 transition-all placeholder:text-zinc-600 text-white"
          />
        </div>

        <div className="space-y-4">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => go("admin")}
            className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-emerald-500 text-black font-black text-sm uppercase tracking-widest shadow-[0_0_28px_rgba(16,185,129,0.35)] border border-emerald-400/30"
          >
            <Shield size={18} />
            Login as Admin
          </motion.button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => go("student")}
            className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl border border-purple-500/30 bg-purple-500/10 text-purple-400 font-black text-sm uppercase tracking-widest hover:bg-purple-500/20 transition-colors"
          >
            <UserCircle2 size={18} />
            Student Access Portal
          </motion.button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => go("driver")}
            className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl border border-white/15 bg-white/5 text-white font-black text-sm uppercase tracking-widest hover:bg-white/10 hover:border-blue-500/30 transition-colors"
          >
            <Bus size={18} className="text-blue-400" />
            Login as Driver
          </motion.button>
        </div>

        <p className="text-center text-[10px] text-zinc-600 mt-8 font-bold leading-relaxed">
          Mock auth for demo — no Firebase Auth. Session stored locally on this device.
        </p>
      </motion.div>
    </div>
  )
}
