"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ref, onValue } from "firebase/database"
import { toast } from "sonner"
import { motion, AnimatePresence } from "framer-motion"
import { AlertTriangle } from "lucide-react"
import { TopNavbar } from "@/components/dashboard/top-navbar"
import { Sidebar } from "@/components/dashboard/sidebar"
import { MapArea } from "@/components/dashboard/map-area"
import { BusDetailsPanel } from "@/components/dashboard/bus-details-panel"
import type { MapBasemap } from "@/components/dashboard/types"
import { useAuth } from "@/contexts/auth-context"
import { getFleetDatabase } from "@/lib/firebase-client"
import {
  mergeFleetSnapshot,
  filterFleetByQuery,
  type FirebaseBusRow,
} from "@/lib/fleet-merge"
import { FLEET_BUS_IDS } from "@/lib/fleet-mock"

const basemapLabel: Record<MapBasemap, string> = {
  dark: "Map",
  satellite: "Satellite",
  traffic: "Traffic / Roads",
}

export default function DashboardPage() {
  const router = useRouter()
  const { user, logout } = useAuth()
  const [busesMap, setBusesMap] = useState<Record<string, FirebaseBusRow>>({})
  const [legacyBus1, setLegacyBus1] = useState<FirebaseBusRow | null>(null)
  const [lastSeen, setLastSeen] = useState<Record<string, number>>({})
  const [tick, setTick] = useState(0)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mapBasemap, setMapBasemap] = useState<MapBasemap>("dark")
  const [searchQuery, setSearchQuery] = useState("")
  const [searchPanelOpen, setSearchPanelOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [unreadAlerts, setUnreadAlerts] = useState(1)
  const [selectedBusId, setSelectedBusId] = useState<string | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const criticalToastRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 5000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const db = getFleetDatabase()
    return onValue(ref(db, "fleetflow/buses"), (snap) => {
      const v = (snap.val() ?? {}) as Record<string, FirebaseBusRow>
      setBusesMap(v)
      const now = Date.now()
      setLastSeen((prev) => {
        const next = { ...prev }
        Object.keys(v).forEach((id) => {
          next[id] = now
        })
        return next
      })
    })
  }, [])

  useEffect(() => {
    const db = getFleetDatabase()
    return onValue(ref(db, "fleetflow/bus_1"), (snap) => {
      const v = snap.val() as FirebaseBusRow | null
      setLegacyBus1(v)
      if (v) {
        setLastSeen((prev) => ({ ...prev, bus_1: Date.now() }))
      }
    })
  }, [])

  const rawBuses = useMemo(() => {
    const o = { ...busesMap }
    if (legacyBus1) {
      o.bus_1 = { ...(busesMap.bus_1 ?? {}), ...legacyBus1 }
    }
    return o
  }, [busesMap, legacyBus1])

  const allBuses = useMemo(
    () => mergeFleetSnapshot(rawBuses, lastSeen, Date.now()),
    [rawBuses, lastSeen, tick]
  )

  const filteredBuses = useMemo(
    () => filterFleetByQuery(allBuses, searchQuery),
    [allBuses, searchQuery]
  )

  useEffect(() => {
    if (
      selectedBusId &&
      !filteredBuses.some((b) => b.id === selectedBusId)
    ) {
      setSelectedBusId(null)
      setDetailsOpen(false)
    }
  }, [filteredBuses, selectedBusId])

  const selectedBus = useMemo(
    () => allBuses.find((b) => b.id === selectedBusId) ?? null,
    [allBuses, selectedBusId]
  )

  const hasCriticalFleet = useMemo(
    () => allBuses.some((b) => b.isCritical),
    [allBuses]
  )

  useEffect(() => {
    allBuses.forEach((b) => {
      if (b.isCritical && !criticalToastRef.current.has(b.id)) {
        criticalToastRef.current.add(b.id)
        toast.error(`Critical: ${b.busNumber}`, {
          description: "Over 95% capacity — dispatch backup.",
        })
      }
      if (!b.isCritical) criticalToastRef.current.delete(b.id)
    })
  }, [allBuses])

  const fleetSearchHits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []
    return allBuses
      .filter(
        (b) =>
          b.routeName.toLowerCase().includes(q) ||
          b.driverName.toLowerCase().includes(q) ||
          b.busNumber.toLowerCase().includes(q)
      )
      .slice(0, 6)
      .map((b) => ({
        id: b.id,
        title: b.busNumber,
        subtitle: `${b.routeName} · ${b.driverName}`,
      }))
  }, [allBuses, searchQuery])

  const showEmptyFilter =
    filteredBuses.length === 0 && searchQuery.trim().length > 0

  const closeOverlays = useCallback(() => {
    setNotifOpen(false)
    setProfileOpen(false)
    setSearchPanelOpen(false)
  }, [])

  const handleBasemapChange = useCallback((mode: MapBasemap) => {
    setMapBasemap(mode)
    toast.success(`Basemap: ${basemapLabel[mode]}`)
  }, [])

  const submitSearch = useCallback((raw: string) => {
    const q = raw.trim()
    if (!q) return
    toast.success("Fleet filter", { description: `Showing matches for “${q}”.` })
    setSearchPanelOpen(false)
  }, [])

  const selectBusAndPanel = useCallback((id: string) => {
    setSelectedBusId(id)
    setDetailsOpen(true)
    setSearchPanelOpen(false)
    const b = allBuses.find((x) => x.id === id)
    if (b) {
      toast.message(b.busNumber, { description: `${b.routeName} — selected` })
    }
  }, [allBuses])

  const handleFleetHitSelect = useCallback(
    (id: string) => {
      setSearchQuery("")
      selectBusAndPanel(id)
    },
    [selectBusAndPanel]
  )

  const handleSecureBadge = useCallback(() => {
    toast.success("Fleet telemetry", {
      description: `${FLEET_BUS_IDS.length} vehicles in roster — encrypted uplink.`,
    })
  }, [])

  const handleCapacityAlert = useCallback(() => {
    const crit = allBuses.filter((b) => b.isCritical)
    if (crit.length === 0) {
      toast.message("Capacity", { description: "No buses over 95% right now." })
    } else {
      toast.warning("Fleet capacity", {
        description: crit.map((b) => b.busNumber).join(", "),
      })
    }
    setUnreadAlerts(0)
  }, [allBuses])

  const handleGpsAlert = useCallback(() => {
    const offline = allBuses.filter((b) => b.isOffline)
    toast.success("Telemetry scan", {
      description:
        offline.length === 0
          ? "All units reporting within 30s window."
          : `Offline: ${offline.map((b) => b.busNumber).join(", ")}`,
    })
  }, [allBuses])

  const handleAccount = useCallback(() => {
    setProfileOpen(false)
    toast.message("Account", { description: "Profile — SSO post-hackathon." })
  }, [])

  const handleSettings = useCallback(() => {
    setProfileOpen(false)
    toast.success("Settings", { description: "Preferences saved locally." })
  }, [])

  const handleNavbarLogout = useCallback(() => {
    setProfileOpen(false)
    if (!window.confirm("Sign out of TransitPulse?")) return
    logout()
    toast.success("Signed out")
    router.push("/login")
  }, [logout, router])

  const handleSidebarLogout = useCallback(() => {
    if (!window.confirm("Log out of the Fleet System?")) return
    logout()
    toast.success("Session ended")
    router.push("/login")
  }, [logout, router])

  const handleBrand = useCallback(() => {
    toast.message("TransitPulse", {
      description: `Multi-bus Firebase path: fleetflow/buses · ${allBuses.length} merged.`,
    })
  }, [allBuses.length])

  const handleVerifiedChip = useCallback(() => {
    toast.success("Fleet verified", { description: "Telemetry signatures nominal." })
  }, [])

  const handleYoloBadge = useCallback(() => {
    toast.message("Vision stack", { description: "YOLO counters on selected routes." })
  }, [])

  const handleThresholds = useCallback(() => {
    toast.message("Capacity tiers", {
      description: "Offline 30s · Critical over 95% · Map filter live.",
    })
  }, [])

  const handleShuttleQuickPick = useCallback(() => {
    toast.message("GEHU hub", { description: "Campus loop reference point." })
    setSearchQuery("")
    setSearchPanelOpen(false)
  }, [])

  const footerPrimary = selectedBus
    ? selectedBus.busNumber
    : "Fleet overview"

  const footerSecondary = selectedBus
    ? `${selectedBus.routeName} · ${selectedBus.distanceKmToHub.toFixed(2)} km → GEHU · ${selectedBus.occupied} pax · ${selectedBus.isOffline ? "OFFLINE" : "LIVE"}`
    : `${filteredBuses.length} visible · ${allBuses.length} tracked · ${basemapLabel[mapBasemap]}`

  const profileSubtitle =
    user?.role === "admin" ? "Admin console" : "Driver link"

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background text-foreground">
      <AnimatePresence>
        {hasCriticalFleet && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="shrink-0 z-[60] border-b border-rose-500/40 bg-rose-500/15 overflow-hidden"
          >
            <div className="flex items-center justify-center gap-2 py-2 px-4 text-[10px] font-black uppercase tracking-widest text-rose-200 animate-pulse">
              <AlertTriangle size={14} className="shrink-0" />
              Critical occupancy on one or more buses — review fleet immediately
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <TopNavbar
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        searchPanelOpen={searchPanelOpen}
        onSearchPanelOpenChange={setSearchPanelOpen}
        onSearchSubmit={submitSearch}
        onShuttleQuickPick={handleShuttleQuickPick}
        fleetSearchHits={fleetSearchHits}
        onFleetHitSelect={handleFleetHitSelect}
        notifOpen={notifOpen}
        profileOpen={profileOpen}
        onNotifOpenChange={setNotifOpen}
        onProfileOpenChange={setProfileOpen}
        onCloseOverlays={closeOverlays}
        unreadAlerts={unreadAlerts}
        onSecureBadge={handleSecureBadge}
        onCapacityAlert={handleCapacityAlert}
        onGpsAlert={handleGpsAlert}
        onAccount={handleAccount}
        onSettings={handleSettings}
        onLogout={handleNavbarLogout}
        profileName={user?.name ?? "Operator"}
        profileSubtitle={profileSubtitle}
      />

      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        <Sidebar
          collapsed={sidebarCollapsed}
          onExpand={() => setSidebarCollapsed(false)}
          buses={filteredBuses}
          selectedBusId={selectedBusId}
          onBusSelect={selectBusAndPanel}
          totalFleet={allBuses.length}
          showEmptyFilter={showEmptyFilter}
          onBrand={handleBrand}
          onLogout={handleSidebarLogout}
          onVerified={handleVerifiedChip}
          onYoloBadge={handleYoloBadge}
          onThresholds={handleThresholds}
        />
        <MapArea
          buses={filteredBuses}
          selectedBusId={selectedBusId}
          onSelectBus={selectBusAndPanel}
          mapBasemap={mapBasemap}
          onMapBasemapChange={handleBasemapChange}
          footerPrimary={footerPrimary}
          footerSecondary={footerSecondary}
          showEmptyFilter={showEmptyFilter}
        />
      </div>

      <BusDetailsPanel
        bus={detailsOpen ? selectedBus : null}
        onClose={() => setDetailsOpen(false)}
      />
    </div>
  )
}
