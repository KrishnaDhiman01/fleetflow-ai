"use client"

import { Bus, Navigation, LogOut, Clock, ShieldCheck, Activity, ChevronRight } from "lucide-react"
import { motion } from "framer-motion"

const AVG_SPEED_KMH = 25

export type SidebarProps = {
  collapsed: boolean
  onExpand: () => void
  distance: number
  occupied: number
  seatPercent: number
  totalSeats?: number
  onBrand: () => void
  onBusCard: () => void
  onVerified: () => void
  onDistanceCard: () => void
  onYoloBadge: () => void
  onOccupancy: () => void
  onThresholds: () => void
  onLogout: () => void
}

export function Sidebar({
  collapsed,
  onExpand,
  distance,
  occupied,
  seatPercent,
  totalSeats = 40,
  onBrand,
  onBusCard,
  onVerified,
  onDistanceCard,
  onYoloBadge,
  onOccupancy,
  onThresholds,
  onLogout,
}: SidebarProps) {
  const safeDistance = Number.isFinite(distance) ? distance : 0
  const etaMinutes = Math.max(0, Math.round((safeDistance / AVG_SPEED_KMH) * 60))
  const distanceLabel =
    safeDistance < 10 ? safeDistance.toFixed(2) : safeDistance.toFixed(1)
  const barWidth = Math.min(100, Math.max(0, seatPercent))

  if (collapsed) {
    return (
      <motion.aside
        initial={false}
        animate={{ width: 72 }}
        transition={{ type: "spring", stiffness: 380, damping: 34 }}
        className="shrink-0 border-r border-white/5 bg-[#0d0e10] flex flex-col items-center py-6 gap-6 z-20 shadow-2xl"
      >
        <motion.button
          type="button"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          aria-label="Expand sidebar"
          onClick={onExpand}
          className="h-11 w-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500"
        >
          <ChevronRight size={22} />
        </motion.button>
        <motion.div
          whileHover={{ scale: 1.06 }}
          className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center"
        >
          <Bus size={20} className="text-zinc-500" />
        </motion.div>
      </motion.aside>
    )
  }

  return (
    <motion.aside
      initial={false}
      animate={{ width: 320 }}
      transition={{ type: "spring", stiffness: 380, damping: 34 }}
      className="shrink-0 max-w-[85vw] bg-[#0d0e10] border-r border-white/5 flex flex-col p-6 z-20 shadow-2xl overflow-hidden"
    >
      <motion.button
        type="button"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onBrand}
        className="flex items-center gap-3 mb-10 group cursor-pointer text-left rounded-2xl -m-2 p-2 hover:bg-white/[0.03] transition-colors"
      >
        <div className="h-11 w-11 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/20 group-hover:bg-emerald-500 group-hover:shadow-[0_0_20px_#10b981] transition-all duration-500">
          <Bus className="text-emerald-500 group-hover:text-white transition-colors" size={24} />
        </div>
        <div>
          <h1 className="text-xl font-black tracking-tight leading-none text-white group-hover:text-emerald-400 transition-colors">
            TransitPulse
          </h1>
          <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-[0.2em] mt-1">
            Fleet OS v2.4
          </p>
        </div>
      </motion.button>

      <div className="space-y-5 flex-1 overflow-y-auto pr-2 custom-scrollbar min-h-0">
        <motion.div
          role="button"
          tabIndex={0}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.995 }}
          onClick={onBusCard}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              onBusCard()
            }
          }}
          className="w-full bg-[#141517] p-5 rounded-[24px] border border-white/5 relative overflow-hidden group hover:border-emerald-500/30 transition-colors cursor-pointer text-left"
        >
          <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-20 group-hover:scale-110 transition-all duration-500 pointer-events-none">
            <Bus size={80} />
          </div>
          <div className="flex justify-between items-start relative z-10">
            <div>
              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">
                Active Route
              </span>
              <h2 className="text-2xl font-black mt-1 text-white">BUS-2847</h2>
              <p className="text-xs text-zinc-500">Graphic Era • Express Line</p>
            </div>
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]" />
          </div>
          <div className="mt-4 flex gap-4 text-zinc-400">
            <div className="flex items-center gap-1.5 font-bold text-[10px] uppercase group-hover:text-white transition-colors">
              <Clock size={12} className="text-emerald-500" /> {etaMinutes}m ETA
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation()
                onVerified()
              }}
              className="flex items-center gap-1.5 font-bold text-[10px] uppercase text-zinc-400 hover:text-white transition-colors"
            >
              <ShieldCheck size={12} className="text-emerald-500" /> Verified
            </motion.button>
          </div>
        </motion.div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.995 }}
          onClick={onDistanceCard}
          className="w-full bg-[#141517] p-6 rounded-[24px] border border-white/5 group transition-all hover:bg-[#181a1d] hover:border-white/10 cursor-pointer text-left"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
              Distance To Hub
            </span>
            <Navigation
              size={14}
              className="text-emerald-500 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform"
            />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-6xl font-black tracking-tighter text-white tabular-nums">
              {distanceLabel}
            </span>
            <span className="text-lg text-zinc-600 font-black italic uppercase tracking-tighter">
              KM
            </span>
          </div>
          <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-zinc-600">
            Tap for details
          </p>
        </motion.button>

        <div className="bg-[#141517] p-6 rounded-[24px] border border-white/5 hover:border-emerald-500/20 transition-colors">
          <div className="flex justify-between items-center mb-5">
            <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
              AI Crowd Sensor
            </span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onYoloBadge}
              className="text-[8px] bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-md font-black border border-emerald-500/20 uppercase tracking-tighter shadow-[0_0_10px_rgba(16,185,129,0.1)] hover:bg-emerald-500/20 transition-colors"
            >
              Live YOLOv8
            </motion.button>
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.005 }}
            whileTap={{ scale: 0.995 }}
            onClick={onOccupancy}
            className="w-full text-left"
          >
            <div className="flex justify-between items-end mb-3">
              <h3 className="text-4xl font-black leading-none text-white">
                {Math.round(seatPercent)}
                <span className="text-lg opacity-30">%</span>
              </h3>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter mb-1">
                {occupied} / {totalSeats} People
              </p>
            </div>
          </motion.button>
          <div className="w-full bg-white/5 h-4 rounded-xl p-1 overflow-hidden">
            <motion.div
              initial={false}
              animate={{ width: `${barWidth}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 18 }}
              className={`h-full rounded-lg shadow-lg ${seatPercent > 80 ? "bg-rose-500" : seatPercent > 50 ? "bg-amber-400" : "bg-emerald-500"}`}
            />
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={onThresholds}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:border-emerald-500/30 hover:text-emerald-400 transition-colors"
          >
            <Activity size={14} />
            Thresholds
          </motion.button>
        </div>
      </div>

      <motion.button
        type="button"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        onClick={onLogout}
        className="mt-6 flex items-center justify-center gap-3 w-full p-4 bg-[#141517] hover:bg-rose-500 hover:text-white border border-white/5 hover:border-rose-500 hover:shadow-[0_0_20px_rgba(244,63,94,0.4)] rounded-2xl transition-all duration-300 font-black text-[10px] uppercase tracking-[0.2em] text-zinc-400"
      >
        <LogOut size={16} /> Logout System
      </motion.button>
    </motion.aside>
  )
}
