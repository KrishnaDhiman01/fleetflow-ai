"use client"

import { useEffect, useRef } from "react"
import {
  Bell,
  Search,
  User,
  Settings,
  LogOut,
  ShieldCheck,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

export type FleetSearchHit = { id: string; title: string; subtitle: string }
export type FleetAlertItem = {
  id: string
  title: string
  body: string
  tone: "rose" | "emerald" | "amber"
  onClick: () => void
}

export type TopNavbarProps = {
  sidebarCollapsed: boolean
  onToggleSidebar: () => void
  searchQuery: string
  onSearchQueryChange: (value: string) => void
  searchPanelOpen: boolean
  onSearchPanelOpenChange: (open: boolean) => void
  onSearchSubmit: (query: string) => void
  onShuttleQuickPick: () => void
  fleetSearchHits: FleetSearchHit[]
  onFleetHitSelect: (id: string) => void
  availableRoutes?: string[]
  userRole?: string
  notifOpen: boolean
  profileOpen: boolean
  onNotifOpenChange: (open: boolean) => void
  onProfileOpenChange: (open: boolean) => void
  onCloseOverlays: () => void
  unreadAlerts: number
  alertItems: FleetAlertItem[]
  onSecureBadge: () => void
  onCapacityAlert: () => void
  onGpsAlert: () => void
  onAccount: () => void
  onSettings: () => void
  onLogout: () => void
  profileName: string
  profileSubtitle: string
}

export function TopNavbar({
  sidebarCollapsed,
  onToggleSidebar,
  searchQuery,
  onSearchQueryChange,
  searchPanelOpen,
  onSearchPanelOpenChange,
  onSearchSubmit,
  onShuttleQuickPick,
  fleetSearchHits,
  onFleetHitSelect,
  availableRoutes = ["All"],
  userRole,
  notifOpen,
  profileOpen,
  onNotifOpenChange,
  onProfileOpenChange,
  onCloseOverlays,
  unreadAlerts,
  alertItems,
  onSecureBadge,
  onCapacityAlert,
  onGpsAlert,
  onAccount,
  onSettings,
  onLogout,
  profileName,
  profileSubtitle,
}: TopNavbarProps) {
  const searchRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  const searchDropdownVisible =
    searchPanelOpen && searchQuery.trim().length > 0

  useEffect(() => {
    if (!notifOpen && !profileOpen && !searchPanelOpen) return
    const onPointerDown = (e: PointerEvent) => {
      const el = e.target as Node
      if (
        searchRef.current?.contains(el) ||
        notifRef.current?.contains(el) ||
        profileRef.current?.contains(el)
      ) {
        return
      }
      onCloseOverlays()
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [notifOpen, profileOpen, searchPanelOpen, onCloseOverlays])

  return (
    <nav className="h-20 bg-[#08090a]/80 backdrop-blur-2xl border-b border-white/5 px-6 sm:px-10 flex items-center justify-between gap-4 z-50">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          whileHover={{ scale: 1.05 }}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={onToggleSidebar}
          className="shrink-0 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-zinc-400 transition-colors hover:border-emerald-500/30 hover:text-emerald-400"
        >
          {sidebarCollapsed ? <PanelLeft size={20} /> : <PanelLeftClose size={20} />}
        </motion.button>

        <div ref={searchRef} className="relative w-full max-w-[400px] min-w-0">
          {userRole === 'student' ? (
              <select 
                  value={searchQuery || "All"} 
                  onChange={(e) => {
                      onSearchQueryChange(e.target.value);
                  }}
                  className="w-full bg-white/5 border border-white/5 rounded-2xl py-3.5 px-4 text-xs font-bold outline-none focus:border-purple-500/50 hover:bg-white/10 transition-all text-white appearance-none cursor-pointer"
              >
                  {availableRoutes.map(rt => <option key={rt} value={rt} className="bg-[#141517] text-white">{rt === "All" ? "Select Desired Route..." : rt}</option>)}
              </select>
          ) : (
              <>
                  <Search
                    size={16}
                    className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${searchQuery ? "text-emerald-500" : "text-zinc-600"}`}
                  />
                  <input
                    value={searchQuery}
                    onChange={(e) => onSearchQueryChange(e.target.value)}
                    onFocus={() => onSearchPanelOpenChange(true)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") onSearchSubmit(searchQuery)
                    }}
                    placeholder="Search route, driver, or bus #…"
                    className="w-full bg-white/5 border border-white/5 rounded-2xl py-3.5 pl-12 pr-4 text-xs font-bold outline-none focus:border-emerald-500/50 transition-all placeholder:text-zinc-700 text-white"
                  />
              </>
          )}
          <AnimatePresence>
            {searchDropdownVisible && userRole !== 'student' && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute top-full left-0 w-full mt-2 bg-[#141517] border border-white/10 rounded-xl p-2 shadow-2xl z-50"
              >
                <p className="text-[10px] text-zinc-500 font-bold uppercase px-2 py-1">
                  Live fleet filter
                </p>
                {fleetSearchHits.slice(0, 6).map((hit) => (
                  <motion.button
                    key={hit.id}
                    type="button"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onFleetHitSelect(hit.id)}
                    className="w-full p-2 hover:bg-white/5 rounded-lg text-left text-xs text-white flex flex-col gap-0.5 transition-colors"
                  >
                    <span className="flex items-center gap-2 font-bold">
                      <Search size={12} className="text-emerald-500 shrink-0" />
                      {hit.title}
                    </span>
                    <span className="text-[10px] text-zinc-500 pl-5">{hit.subtitle}</span>
                  </motion.button>
                ))}
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onSearchSubmit(searchQuery)}
                  className="w-full p-2 hover:bg-white/5 rounded-lg text-left text-xs text-white flex items-center gap-2 transition-colors border-t border-white/5 mt-1 pt-2"
                >
                  <Search size={12} className="text-emerald-500 shrink-0" />
                  <span>Search “{searchQuery.trim()}”</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onShuttleQuickPick}
                  className="w-full p-2 hover:bg-white/5 rounded-lg text-left text-xs text-white flex items-center gap-2 transition-colors"
                >
                  <ShieldCheck size={12} className="text-emerald-500 shrink-0" />
                  Campus loop — GEHU ↔ Main gate
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex items-center gap-4 sm:gap-6 shrink-0">
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onSecureBadge}
          className="hidden md:flex items-center gap-3 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl cursor-pointer hover:bg-emerald-500/20 transition-colors"
        >
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_#10b981]" />
          <span className="text-[10px] font-black tracking-widest text-emerald-500 uppercase">
            System Secure
          </span>
        </motion.button>

        <div className="relative" ref={notifRef}>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            aria-expanded={notifOpen}
            onClick={() => {
              onNotifOpenChange(!notifOpen)
              onProfileOpenChange(false)
            }}
            className={`relative h-10 w-10 rounded-2xl flex items-center justify-center transition-all cursor-pointer border ${notifOpen ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500" : "bg-white/5 border-white/5 text-zinc-400 hover:text-white"}`}
          >
            <Bell size={20} />
            {unreadAlerts > 0 && (
              <span className="absolute top-2 right-2 h-2 w-2 bg-rose-500 rounded-full border-2 border-[#08090a]" />
            )}
          </motion.button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                className="absolute right-0 top-full mt-4 w-72 bg-[#141517] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50"
              >
                <div className="p-4 border-b border-white/5 bg-white/[0.02] flex justify-between items-center">
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    Alerts
                  </span>
                  <span className="text-[10px] bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded-full font-bold">
                    {unreadAlerts} New
                  </span>
                </div>
                {alertItems.length === 0 ? (
                  <div className="p-4">
                    <p className="text-xs font-bold text-white">No live alerts</p>
                    <p className="text-[10px] text-zinc-500 mt-1">
                      Fleet telemetry is stable right now.
                    </p>
                  </div>
                ) : (
                  alertItems.map((alert) => {
                    const borderTone =
                      alert.tone === "rose"
                        ? "border-rose-500"
                        : alert.tone === "amber"
                          ? "border-amber-400"
                          : "border-emerald-500"

                    return (
                      <motion.button
                        key={alert.id}
                        type="button"
                        whileHover={{ backgroundColor: "rgba(255,255,255,0.04)" }}
                        onClick={alert.onClick}
                        className={`w-full text-left p-4 cursor-pointer transition-colors border-l-2 ${borderTone}`}
                      >
                        <p className="text-xs font-bold text-white">{alert.title}</p>
                        <p className="text-[10px] text-zinc-500 mt-1">{alert.body}</p>
                      </motion.button>
                    )
                  })
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative" ref={profileRef}>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            aria-expanded={profileOpen}
            onClick={() => {
              onProfileOpenChange(!profileOpen)
              onNotifOpenChange(false)
            }}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="text-right hidden sm:block">
              <p className="text-[10px] font-black leading-none text-white group-hover:text-emerald-400 transition-colors truncate max-w-[120px]">
                {profileName}
              </p>
              <p className="text-[8px] text-zinc-500 font-bold mt-1 uppercase truncate max-w-[120px]">
                {profileSubtitle}
              </p>
            </div>
            <motion.div
              layout
              className={`h-10 w-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-400 border transition-all ${profileOpen ? "border-white shadow-[0_0_15px_#10b981]" : "border-white/10"}`}
            />
          </motion.button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                className="absolute right-0 top-full mt-4 w-52 bg-[#141517] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50"
              >
                <div className="p-2">
                  <motion.button
                    type="button"
                    whileHover={{ x: 2 }}
                    onClick={onAccount}
                    className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-xl cursor-pointer text-xs font-bold text-zinc-300 hover:text-white transition-colors"
                  >
                    <User size={14} /> My Account
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ x: 2 }}
                    onClick={onSettings}
                    className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-xl cursor-pointer text-xs font-bold text-zinc-300 hover:text-white transition-colors"
                  >
                    <Settings size={14} /> Dashboard Settings
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ x: 2 }}
                    onClick={onLogout}
                    className="w-full flex items-center gap-3 p-3 hover:bg-rose-500/10 rounded-xl cursor-pointer text-xs font-bold text-rose-400 hover:text-rose-300 transition-colors"
                  >
                    <LogOut size={14} /> Log out
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </nav>
  )
}
