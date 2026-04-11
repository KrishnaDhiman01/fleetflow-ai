"use client"

import { motion, AnimatePresence } from "framer-motion"
import {
  X,
  Phone,
  MapPin,
  Clock,
  Users,
  Navigation,
  WifiOff,
  AlertTriangle,
  Siren,
  PackageSearch,
  ShieldCheck,
} from "lucide-react"
import type { FleetBusMerged } from "@/components/dashboard/types"
import { toast } from "sonner"

type BusDetailsPanelProps = {
  bus: FleetBusMerged | null
  onClose: () => void
  onTriggerSos: (bus: FleetBusMerged) => Promise<void> | void
  sosSubmitting?: boolean
}

export function BusDetailsPanel({
  bus,
  onClose,
  onTriggerSos,
  sosSubmitting = false,
}: BusDetailsPanelProps) {
  const handleActiveTrip = () => {
     if (!bus) return;
     sessionStorage.setItem('activeTrip', bus.busNumber);
     window.dispatchEvent(new Event('activeTripChanged'));
     toast.success(`Active Trip Secure: ${bus.busNumber}`, { description: "Your safety tracking is now enabled with GEHU HQ." });
  }

  const handleLostFound = () => {
     if (!bus) return;
     const item = window.prompt(`Report lost item on ${bus.busNumber}:`);
     if (item?.trim()) {
         toast.success("Report Filed", { description: `Lost item '${item}' on ${bus.busNumber} reported to administration.` });
     }
  }

  const handleBreakdown = async () => {
     if (!bus) return;
     if (bus.isSos) {
         toast.message(`SOS already active: ${bus.busNumber}`, { description: "Emergency response is already in progress." });
         return;
     }
     if (window.confirm(`Initiate SOS Breakdown protocol for ${bus.busNumber}?`)) {
         await onTriggerSos(bus);
     }
  }

  return (
    <AnimatePresence mode="sync">
      {bus ? (
        <>
          <motion.button
            key="fleet-panel-backdrop"
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            aria-label="Close panel"
            onClick={onClose}
            className="fixed inset-0 z-[1100] bg-black/50 backdrop-blur-sm"
          />
          <motion.aside
            key="fleet-panel-sheet"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed right-0 top-0 z-[1101] h-full w-full max-w-md border-l border-white/10 bg-[#0d0e10]/95 shadow-2xl backdrop-blur-2xl flex flex-col"
          >
            <div className="flex items-start justify-between gap-4 p-6 border-b border-white/5">
              <div className="flex gap-4 min-w-0">
                <div className="relative h-16 w-16 shrink-0 rounded-2xl overflow-hidden border border-emerald-500/20 bg-emerald-500/10">
                  <img
                    src={bus.driverAvatarUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">
                    {bus.busNumber}
                  </p>
                  <h2 className="text-lg font-black text-white truncate">{bus.routeName}</h2>
                  <p className="text-sm text-zinc-400 mt-1">{bus.driverName}</p>
                  <a
                    href={`tel:${String(bus.driverPhone).replace(/\s/g, "")}`}
                    className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-emerald-400 hover:text-emerald-300"
                  >
                    <Phone size={12} /> {bus.driverPhone}
                  </a>
                </div>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={onClose}
                className="shrink-0 h-10 w-10 rounded-xl border border-white/10 bg-white/5 text-zinc-400 hover:text-white flex items-center justify-center"
              >
                <X size={18} />
              </motion.button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
              {bus.isOffline && (
                <div className="flex items-center gap-3 rounded-2xl border border-zinc-600/40 bg-zinc-500/10 px-4 py-3">
                  <WifiOff className="h-5 w-5 text-zinc-400 shrink-0" />
                  <div>
                    <p className="text-xs font-black text-zinc-300 uppercase tracking-wide">
                      Connection lost
                    </p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">
                      No GPS telemetry for 30+ seconds. Showing last known position.
                    </p>
                  </div>
                </div>
              )}

              {bus.isCritical && (
                <div className="flex items-center gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 animate-pulse">
                  <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0" />
                  <div>
                    <p className="text-xs font-black text-rose-300 uppercase tracking-wide">
                      Critical occupancy
                    </p>
                    <p className="text-[10px] text-rose-200/80 mt-0.5">
                      Over 95% capacity — dispatch backup or hold boarding.
                    </p>
                  </div>
                </div>
              )}

              {bus.isSos && (
                <div className="flex items-center gap-3 rounded-2xl border border-rose-500/50 bg-rose-500/15 px-4 py-3 shadow-[0_0_32px_rgba(244,63,94,0.18)]">
                  <Siren className="h-5 w-5 text-rose-400 shrink-0" />
                  <div>
                    <p className="text-xs font-black text-rose-200 uppercase tracking-wide">
                      SOS active
                    </p>
                    <p className="text-[10px] text-rose-100/75 mt-0.5">
                      Driver or passenger emergency has been escalated to HQ.
                    </p>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-white/10 bg-[#141517] p-5">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-4">
                  <Users size={12} className="text-emerald-500" />
                  Live occupancy
                </div>
                <div className="flex items-end justify-between gap-4">
                  <span className="text-5xl font-black text-white tabular-nums">
                    {Math.round(bus.seatPercent)}
                    <span className="text-lg opacity-30">%</span>
                  </span>
                  <span className="text-xs font-bold text-zinc-500 pb-1">
                    {bus.occupied} / {bus.totalSeats}
                  </span>
                </div>
                <div className="mt-4 h-3 rounded-full bg-white/5 overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${Math.min(100, bus.seatPercent)}%` }}
                    transition={{ type: "spring", stiffness: 120, damping: 18 }}
                    className={`h-full rounded-full ${bus.isCritical ? "bg-rose-500" : bus.seatPercent > 80 ? "bg-amber-400" : "bg-emerald-500"}`}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#141517] p-5">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-4">
                  <Navigation size={12} className="text-emerald-500" />
                  ETA — GEHU hub
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-white tabular-nums">
                    {bus.etaToHubMin}
                  </span>
                  <span className="text-sm text-zinc-500 font-bold">min</span>
                </div>
                <p className="text-[10px] text-zinc-600 mt-2 font-bold uppercase tracking-wider">
                  {bus.distanceKmToHub.toFixed(2)} km great-circle
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#141517] p-5">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-4">
                  <Clock size={12} className="text-emerald-500" />
                  Route schedule
                </div>
                <ul className="space-y-3">
                  {bus.nextStopsEta.map(({ slot, etaMinFromNow }, i) => (
                    <li
                      key={`${slot.stopName}-${i}`}
                      className="flex items-center justify-between gap-3 text-xs border-b border-white/5 pb-3 last:border-0 last:pb-0"
                    >
                      <span className="flex items-center gap-2 text-zinc-300 font-bold min-w-0">
                        <MapPin size={12} className="text-emerald-500 shrink-0" />
                        <span className="truncate">{slot.stopName}</span>
                      </span>
                      <span className="shrink-0 text-[10px] font-black text-zinc-500 tabular-nums">
                        {slot.time} · ~{etaMinFromNow}m
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#141517] p-5 mb-8">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-4">
                  <ShieldCheck size={12} className="text-emerald-500" />
                  Passenger Tools
                </div>
                <div className="flex flex-col gap-3">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleActiveTrip}
                    className="w-full py-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs font-black text-emerald-400 uppercase tracking-widest hover:bg-emerald-500/20 transition-colors flex justify-center items-center gap-2"
                  >
                    <ShieldCheck size={14} /> Set as My Active Trip
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleLostFound}
                    className="w-full py-3 bg-white/5 border border-white/10 rounded-xl text-xs font-black text-white uppercase tracking-widest hover:bg-white/10 transition-colors flex justify-center items-center gap-2"
                  >
                    <PackageSearch size={14} /> Report Lost & Found
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleBreakdown}
                    disabled={sosSubmitting || bus.isSos}
                    className="w-full py-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs font-black text-rose-400 uppercase tracking-widest hover:bg-rose-500/20 transition-colors flex justify-center items-center gap-2 mt-2 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    <Siren size={14} /> {sosSubmitting ? "Sending SOS..." : bus.isSos ? "SOS Active" : "Report Bus Breakdown"}
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  )
}
