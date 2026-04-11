"use client"

import { Bus, LogOut, ShieldCheck, Activity, ChevronRight, WifiOff, AlertTriangle } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import type { FleetBusMerged } from "@/components/dashboard/types"

export type SidebarInsight = {
  id: string
  title: string
  body: string
  tone: "emerald" | "amber" | "rose"
  targetBusId?: string
}

export type FleetSidebarProps = {
  collapsed: boolean
  onExpand: () => void
  buses: FleetBusMerged[]
  selectedBusId: string | null
  onBusSelect: (id: string) => void
  totalFleet: number
  showEmptyFilter: boolean
  onBrand: () => void
  onLogout: () => void
  onVerified: () => void
  onYoloBadge: () => void
  onThresholds: () => void
  showOnlineOnly: boolean
  onToggleOnlineOnly: () => void
  insights?: SidebarInsight[]
  onInsightSelect?: (id: string) => void
}

export function Sidebar({
  collapsed,
  onExpand,
  buses,
  selectedBusId,
  onBusSelect,
  totalFleet,
  showEmptyFilter,
  onBrand,
  onLogout,
  onVerified,
  onYoloBadge,
  onThresholds,
  showOnlineOnly,
  onToggleOnlineOnly,
  insights = [],
  onInsightSelect,
}: FleetSidebarProps) {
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
          className="relative h-10 w-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center"
        >
          <Bus size={20} className="text-zinc-500" />
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-[9px] font-black text-black flex items-center justify-center">
            {buses.length}
          </span>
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
        className="flex items-center gap-3 mb-6 group cursor-pointer text-left rounded-2xl -m-2 p-2 hover:bg-white/[0.03] transition-colors"
      >
        <div className="h-11 w-11 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/20 group-hover:bg-emerald-500 group-hover:shadow-[0_0_20px_#10b981] transition-all duration-500">
          <Bus className="text-emerald-500 group-hover:text-white transition-colors" size={24} />
        </div>
        <div>
          <h1 className="text-xl font-black tracking-tight leading-none text-white group-hover:text-emerald-400 transition-colors">
            InstaRoute
          </h1>
          <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-[0.2em] mt-1">
            {buses.length} / {totalFleet} visible · Fleet OS
          </p>
        </div>
      </motion.button>

      {insights.length > 0 && (
        <div className="mb-4 space-y-3">
          {insights.map((insight) => {
            const toneClasses =
              insight.tone === "rose"
                ? "border-rose-500/25 bg-rose-500/10 text-rose-200"
                : insight.tone === "amber"
                  ? "border-amber-400/25 bg-amber-400/10 text-amber-100"
                  : "border-emerald-500/25 bg-emerald-500/10 text-emerald-100"

            return (
              <motion.button
                key={insight.id}
                type="button"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => insight.targetBusId && onInsightSelect?.(insight.targetBusId)}
                className={`w-full rounded-[22px] border p-4 text-left transition-colors ${toneClasses} ${insight.targetBusId ? "cursor-pointer" : "cursor-default"}`}
              >
                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">
                  Smart insight
                </p>
                <p className="mt-2 text-sm font-black text-white">{insight.title}</p>
                <p className="mt-1 text-[11px] font-bold leading-relaxed opacity-85">
                  {insight.body}
                </p>
              </motion.button>
            )
          })}
        </div>
      )}

      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar min-h-0 space-y-3">
        <AnimatePresence mode="popLayout">
          {showEmptyFilter ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="rounded-[24px] border border-dashed border-white/15 bg-[#141517]/80 p-8 text-center"
            >
              <Bus className="h-10 w-10 text-zinc-600 mx-auto mb-3" />
              <p className="text-sm font-black text-white mb-1">No buses found</p>
              <p className="text-[10px] text-zinc-500 font-bold leading-relaxed">
                Adjust search — route, driver, or bus number.
              </p>
            </motion.div>
          ) : (
            buses.map((bus) => {
              const selected = bus.id === selectedBusId
              const barW = Math.min(100, Math.max(0, bus.seatPercent))
              return (
                <motion.button
                  key={bus.id}
                  layout
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.995 }}
                  onClick={() => onBusSelect(bus.id)}
                  className={`w-full text-left rounded-[24px] border p-4 transition-colors ${
                    selected
                      ? "border-emerald-500/50 bg-emerald-500/5 shadow-[0_0_24px_rgba(16,185,129,0.12)]"
                      : "border-white/5 bg-[#141517] hover:border-emerald-500/25"
                  } ${bus.isOffline ? "opacity-75" : ""}`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest truncate">
                        {bus.routeName}
                      </p>
                      <h2 className="text-xl font-black text-white mt-0.5">{bus.busNumber}</h2>
                      <p className="text-[11px] text-zinc-500 font-bold truncate">{bus.driverName}</p>
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-1">
                      {bus.isCritical && (
                        <span className="flex items-center gap-0.5 text-[9px] font-black uppercase text-rose-400">
                          <AlertTriangle size={10} /> Full
                        </span>
                      )}
                      {bus.isOffline ? (
                        <span className="flex items-center gap-1 text-[9px] font-black uppercase text-zinc-500">
                          <WifiOff size={10} /> Lost
                        </span>
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[10px] font-bold text-zinc-500 uppercase tracking-tight">
                    <span>{bus.distanceKmToHub.toFixed(1)} km → GEHU</span>
                    <span>~{bus.etaToHubMin}m</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-white/5 overflow-hidden">
                    <motion.div
                      initial={false}
                      animate={{ width: `${barW}%` }}
                      transition={{ type: "spring", stiffness: 140, damping: 20 }}
                      className={`h-full rounded-full ${
                        bus.isCritical
                          ? "bg-rose-500"
                          : bus.seatPercent > 80
                            ? "bg-amber-400"
                            : "bg-emerald-500"
                      }`}
                    />
                  </div>
                  <p className="mt-2 text-[9px] text-zinc-600 font-bold">
                    {bus.occupied}/{bus.totalSeats} onboard
                  </p>
                </motion.button>
              )
            })
          )}
        </AnimatePresence>
      </div>

      <div className="mt-4 rounded-[24px] border border-white/5 bg-[#141517] p-4 space-y-2">
        <div className="flex justify-between items-center mb-3">
          <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
            Fleet tools
          </span>
          <div className="flex gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onToggleOnlineOnly}
              className={`text-[8px] px-2 py-0.5 rounded-md font-black border uppercase transition-colors ${showOnlineOnly ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-white/5 border-white/10 text-zinc-400"}`}
            >
              Online Only
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onYoloBadge}
              className="text-[8px] bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-md font-black border border-emerald-500/20 uppercase"
            >
              AI vision
            </motion.button>
          </div>
        </div>
        <div className="flex gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onVerified}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-white/10 text-[10px] font-black uppercase text-zinc-400 hover:text-white hover:border-emerald-500/30 transition-colors"
          >
            <ShieldCheck size={12} className="text-emerald-500" />
            Verify
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onThresholds}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-white/10 text-[10px] font-black uppercase text-zinc-400 hover:text-white hover:border-emerald-500/30 transition-colors"
          >
            <Activity size={12} className="text-emerald-500" />
            Limits
          </motion.button>
        </div>
      </div>

      <motion.button
        type="button"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        onClick={onLogout}
        className="mt-4 flex items-center justify-center gap-3 w-full p-4 bg-[#141517] hover:bg-rose-500 hover:text-white border border-white/5 hover:border-rose-500 hover:shadow-[0_0_20px_rgba(244,63,94,0.4)] rounded-2xl transition-all duration-300 font-black text-[10px] uppercase tracking-[0.2em] text-zinc-400"
      >
        <LogOut size={16} /> Logout System
      </motion.button>
    </motion.aside>
  )
}
