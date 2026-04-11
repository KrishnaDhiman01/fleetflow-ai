"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ref, onValue } from "firebase/database"
import { toast } from "sonner"
import { motion, AnimatePresence } from "framer-motion"
import { AlertTriangle, BusFront, Clock3, Route, Users } from "lucide-react"
import { TopNavbar, type FleetAlertItem } from "@/components/dashboard/top-navbar"
import { Sidebar, type SidebarInsight } from "@/components/dashboard/sidebar"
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
import { FLEET_METADATA, type FleetBusMetadata } from "@/lib/fleet-mock"
import * as XLSX from "xlsx"

const basemapLabel: Record<MapBasemap, string> = {
  dark: "Map",
  satellite: "Satellite",
  traffic: "Traffic / Roads",
}

function busScore(bus: ReturnType<typeof mergeFleetSnapshot>[number]) {
  return bus.etaToHubMin + bus.seatPercent * 0.12 + bus.distanceKmToHub * 0.5
}

type CommandCard = {
  id: string
  label: string
  value: string
  detail: string
  tone: "emerald" | "sky" | "amber" | "rose"
  icon: typeof BusFront
  busId?: string
}

export default function DashboardPage() {
  const router = useRouter()
  const { user, logout } = useAuth()
  const [busesMap, setBusesMap] = useState<Record<string, FirebaseBusRow>>({})
  const [excelData, setExcelData] = useState<Record<string, FleetBusMetadata>>({})
  const [legacyBus1, setLegacyBus1] = useState<FirebaseBusRow | null>(null)
  const [activeTripId, setActiveTripId] = useState<string | null>(null)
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
    setActiveTripId(sessionStorage.getItem('activeTrip'));
    const listener = () => setActiveTripId(sessionStorage.getItem('activeTrip'));
    window.addEventListener('activeTripChanged', listener);
    return () => window.removeEventListener('activeTripChanged', listener);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 5000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
      const fetchExcel = async () => {
          try {
              const res = await fetch('/fleet_data.xlsx');
              const arrayBuffer = await res.arrayBuffer();
              const workbook = XLSX.read(arrayBuffer, { type: 'buffer' });
              const sheetName = workbook.SheetNames[0]; 
              const combinedSheet = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName] || {});

              const fleetMap: Record<string, FleetBusMetadata> = {};
              combinedSheet.forEach((row: any) => {
                  const busNumberRaw = row['Bus No.'] || row.busId;
                  if (!busNumberRaw) return;
                  
                  const busIdStr = String(busNumberRaw).startsWith('BUS-') 
                                    ? String(busNumberRaw) 
                                    : `BUS-${busNumberRaw}`;

                  fleetMap[busIdStr] = {
                      id: busIdStr,
                      busNumber: busIdStr,
                      routeName: row['Route'] || row.routeName || 'Unknown Route',
                      driverName: row['Driver Name'] || row.driverName || 'Operator',
                      driverPhone: row['Contact No.'] || row.emergencyContact || 'N/A',
                      totalSeats: row['totalSeats'] || 40,
                      driverAvatarUrl: row.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${busIdStr}`,
                      defaultLat: 30.2688,
                      defaultLng: 77.9933,
                      schedule: []
                  };
              });
              setExcelData(Object.keys(fleetMap).length > 0 ? fleetMap : FLEET_METADATA);
          } catch(e) {
              setExcelData(FLEET_METADATA);
          }
      };
      fetchExcel();
  }, []);

  useEffect(() => {
    const db = getFleetDatabase()
    return onValue(ref(db, "fleetflow/buses"), (snap) => {
      const v = (snap.val() ?? {}) as Record<string, FirebaseBusRow>
      setBusesMap(v)
      setLastSeen((prev) => {
        const next = { ...prev }
        Object.entries(v).forEach(([id, row]) => {
          const stamp = typeof row?.lastUpdated === "number" ? row.lastUpdated : prev[id] ?? 0
          next[id] = stamp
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
        setLastSeen((prev) => ({
          ...prev,
          bus_1: typeof v.lastUpdated === "number" ? v.lastUpdated : prev.bus_1 ?? 0,
        }))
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
    () => {
        if (Object.keys(excelData).length === 0) return [];
        return mergeFleetSnapshot(rawBuses, lastSeen, Date.now(), excelData);
    },
    [rawBuses, lastSeen, tick, excelData]
  )

  const [showOnlineOnly, setShowOnlineOnly] = useState(false);

  const filteredBuses = useMemo(() => {
    let f = filterFleetByQuery(allBuses, searchQuery, user?.role);
    if (showOnlineOnly) {
       f = f.filter(b => !b.isOffline);
    }
    return f;
  }, [allBuses, searchQuery, user?.role, showOnlineOnly])

  const availableRoutes = useMemo(() => {
    const routes = allBuses.map((b) => b.routeName).filter(Boolean)
    return ["All", ...Array.from(new Set(routes))]
  }, [allBuses])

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

  const geofenceFired = useRef<Set<string>>(new Set());

  useEffect(() => {
      if (user?.role !== 'student') return;
      allBuses.forEach((bus) => {
          if (bus.isOffline) return;
          if (bus.distanceKmToHub <= 2.0 && !geofenceFired.current.has(bus.id)) {
              toast.success(`InstaRoute Alert: ${bus.busNumber} is ${bus.distanceKmToHub.toFixed(1)}km away. Please head to the stop.`, { duration: 10000 });
              geofenceFired.current.add(bus.id);
          }
      });
  }, [allBuses, user?.role]);

  useEffect(() => {
    allBuses.forEach((b) => {
      // Critical Capacity Warning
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

  const bestRecommendedBus = useMemo(() => {
    const source =
      user?.role === "student" && searchQuery && searchQuery !== "All"
        ? filteredBuses
        : allBuses
    return source
      .filter((bus) => !bus.isOffline)
      .sort((a, b) => busScore(a) - busScore(b))[0] ?? null
  }, [allBuses, filteredBuses, searchQuery, user?.role])

  const overcrowdedBus = useMemo(
    () =>
      allBuses
        .filter((bus) => !bus.isOffline)
        .sort((a, b) => b.seatPercent - a.seatPercent)[0] ?? null,
    [allBuses]
  )

  const staleBus = useMemo(
    () =>
      allBuses
        .filter((bus) => bus.isOffline)
        .sort((a, b) => a.lastSeenClientMs - b.lastSeenClientMs)[0] ?? null,
    [allBuses]
  )

  const sidebarInsights = useMemo<SidebarInsight[]>(() => {
    const insights: SidebarInsight[] = []

    if (user?.role === "student" && bestRecommendedBus) {
      insights.push({
        id: "student-best-bus",
        title: `Best Bus: ${bestRecommendedBus.busNumber}`,
        body: `${bestRecommendedBus.routeName} · ETA ~${bestRecommendedBus.etaToHubMin} min · ${Math.max(0, bestRecommendedBus.totalSeats - bestRecommendedBus.occupied)} seats likely free.`,
        tone: bestRecommendedBus.seatPercent > 75 ? "amber" : "emerald",
        targetBusId: bestRecommendedBus.id,
      })
    }

    if (overcrowdedBus && overcrowdedBus.seatPercent >= 80) {
      insights.push({
        id: "crowd-risk",
        title: `${overcrowdedBus.busNumber} crowd risk`,
        body: `${Math.round(overcrowdedBus.seatPercent)}% occupied on ${overcrowdedBus.routeName}. Recommend redirecting riders to the next bus.`,
        tone: overcrowdedBus.seatPercent >= 95 ? "rose" : "amber",
        targetBusId: overcrowdedBus.id,
      })
    }

    if (user?.role === "admin" && staleBus) {
      const mins = Math.max(1, Math.round((Date.now() - staleBus.lastSeenClientMs) / 60000))
      insights.push({
        id: "ops-offline",
        title: `${staleBus.busNumber} needs check-in`,
        body: `No fresh telemetry for ~${mins} min. Review driver link or dispatch backup visibility check.`,
        tone: "rose",
        targetBusId: staleBus.id,
      })
    }

    if (user?.role === "admin" && !staleBus && bestRecommendedBus) {
      insights.push({
        id: "ops-summary",
        title: "Fleet rhythm nominal",
        body: `${allBuses.filter((b) => !b.isOffline).length}/${allBuses.length} buses are live. Fastest service is ${bestRecommendedBus.busNumber} at ~${bestRecommendedBus.etaToHubMin} min.`,
        tone: "emerald",
        targetBusId: bestRecommendedBus.id,
      })
    }

    return insights.slice(0, 2)
  }, [allBuses, bestRecommendedBus, overcrowdedBus, staleBus, user?.role])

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
      description: `${allBuses.length} vehicles in roster — encrypted uplink.`,
    })
  }, [allBuses.length])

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
    if (!window.confirm("Sign out of InstaRoute?")) return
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
    toast.message("InstaRoute", {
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

  const alertItems = useMemo<FleetAlertItem[]>(() => {
    const alerts: FleetAlertItem[] = []

    const capacityBus = allBuses
      .filter((b) => !b.isOffline && b.seatPercent >= 80)
      .sort((a, b) => b.seatPercent - a.seatPercent)[0]
    if (capacityBus) {
      alerts.push({
        id: `capacity-${capacityBus.id}`,
        title: `${capacityBus.busNumber} nearing full load`,
        body: `${Math.round(capacityBus.seatPercent)}% occupied on ${capacityBus.routeName}.`,
        tone: capacityBus.seatPercent >= 95 ? "rose" : "amber",
        onClick: () => {
          selectBusAndPanel(capacityBus.id)
          setNotifOpen(false)
        },
      })
    }

    const offlineBus = allBuses
      .filter((b) => b.isOffline)
      .sort((a, b) => a.lastSeenClientMs - b.lastSeenClientMs)[0]
    if (offlineBus) {
      alerts.push({
        id: `offline-${offlineBus.id}`,
        title: `${offlineBus.busNumber} telemetry lost`,
        body: "Last live update missed. Check route health and driver device.",
        tone: "rose",
        onClick: () => {
          selectBusAndPanel(offlineBus.id)
          setNotifOpen(false)
        },
      })
    }

    if (alerts.length === 0 && allBuses.length > 0) {
      alerts.push({
        id: "fleet-stable",
        title: "Fleet healthy",
        body: `${allBuses.filter((b) => !b.isOffline).length}/${allBuses.length} buses are live and reporting.`,
        tone: "emerald",
        onClick: () => {
          setNotifOpen(false)
          handleGpsAlert()
        },
      })
    }

    return alerts.slice(0, 3)
  }, [allBuses, handleGpsAlert, selectBusAndPanel])

  const commandCards = useMemo<CommandCard[]>(() => {
    const liveCount = allBuses.filter((b) => !b.isOffline).length
    const avgLoad = allBuses.length
      ? Math.round(allBuses.reduce((sum, bus) => sum + bus.seatPercent, 0) / allBuses.length)
      : 0
    const fastestBus = allBuses
      .filter((b) => !b.isOffline)
      .sort((a, b) => a.etaToHubMin - b.etaToHubMin)[0] ?? null
    const busiestRoute = allBuses
      .filter((b) => !b.isOffline)
      .sort((a, b) => b.occupied - a.occupied)[0] ?? null

    return [
      {
        id: "live-fleet",
        label: "Live Fleet",
        value: `${liveCount}/${allBuses.length || 0}`,
        detail: liveCount === allBuses.length ? "All buses reporting" : "Realtime telemetry online",
        tone: liveCount === allBuses.length ? "emerald" : "amber",
        icon: BusFront,
      },
      {
        id: "fastest-arrival",
        label: "Fastest Arrival",
        value: fastestBus ? `${fastestBus.etaToHubMin} min` : "N/A",
        detail: fastestBus ? `${fastestBus.busNumber} on ${fastestBus.routeName}` : "Waiting for live fleet",
        tone: "sky",
        icon: Clock3,
        busId: fastestBus?.id,
      },
      {
        id: "crowd-load",
        label: "Crowd Pressure",
        value: `${avgLoad}%`,
        detail: avgLoad >= 80 ? "Peak load window active" : "Balanced boarding right now",
        tone: avgLoad >= 80 ? "rose" : avgLoad >= 60 ? "amber" : "emerald",
        icon: Users,
      },
      {
        id: "route-intel",
        label: user?.role === "student" ? "Best Route Pick" : "Hot Route",
        value: user?.role === "student" && bestRecommendedBus
          ? bestRecommendedBus.busNumber
          : busiestRoute?.busNumber ?? "N/A",
        detail: user?.role === "student" && bestRecommendedBus
          ? `${Math.max(0, bestRecommendedBus.totalSeats - bestRecommendedBus.occupied)} seats likely free`
          : busiestRoute
            ? `${busiestRoute.routeName} carrying top demand`
            : "Realtime route analytics warming up",
        tone: "emerald",
        icon: Route,
        busId: user?.role === "student" ? bestRecommendedBus?.id : busiestRoute?.id,
      },
    ]
  }, [allBuses, bestRecommendedBus, user?.role])

  const footerPrimary = selectedBus
    ? selectedBus.busNumber
    : user?.role === "student" && bestRecommendedBus
      ? `Recommended: ${bestRecommendedBus.busNumber}`
      : "Fleet overview"

  const footerSecondary = selectedBus
    ? `${selectedBus.routeName} · ${selectedBus.distanceKmToHub.toFixed(2)} km → GEHU · ${selectedBus.occupied} pax · ${selectedBus.isOffline ? "OFFLINE" : "LIVE"}`
    : user?.role === "student" && bestRecommendedBus
      ? `${bestRecommendedBus.routeName} · ETA ~${bestRecommendedBus.etaToHubMin} min · ${Math.max(0, bestRecommendedBus.totalSeats - bestRecommendedBus.occupied)} seats likely free`
      : `${filteredBuses.length} visible · ${allBuses.length} tracked · ${basemapLabel[mapBasemap]}`

  const profileSubtitle = activeTripId ? `Active Trip: ${activeTripId}` : (user?.email || (user?.role === "admin" ? "Admin console" : user?.role === "student" ? "Student Access" : "Driver link"))

  return (
    <div className="relative h-screen flex flex-col overflow-hidden bg-background text-foreground transition-colors duration-300">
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
        availableRoutes={availableRoutes}
        userRole={user?.role}
        notifOpen={notifOpen}
        profileOpen={profileOpen}
        onNotifOpenChange={setNotifOpen}
        onProfileOpenChange={setProfileOpen}
        onCloseOverlays={closeOverlays}
        unreadAlerts={unreadAlerts}
        alertItems={alertItems}
        onSecureBadge={handleSecureBadge}
        onCapacityAlert={handleCapacityAlert}
        onGpsAlert={handleGpsAlert}
        onAccount={handleAccount}
        onSettings={handleSettings}
        onLogout={handleNavbarLogout}
        profileName={user?.name ?? "Operator"}
        profileSubtitle={profileSubtitle}
      />

      <div className="shrink-0 border-b border-white/5 bg-[#0b0c0e]/85 px-6 py-4 sm:px-10">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {commandCards.map((card) => {
            const toneClasses =
              card.tone === "rose"
                ? "border-rose-500/20 bg-rose-500/10"
                : card.tone === "amber"
                  ? "border-amber-400/20 bg-amber-400/10"
                  : card.tone === "sky"
                    ? "border-sky-400/20 bg-sky-400/10"
                    : "border-emerald-500/20 bg-emerald-500/10"

            const iconTone =
              card.tone === "rose"
                ? "text-rose-300"
                : card.tone === "amber"
                  ? "text-amber-200"
                  : card.tone === "sky"
                    ? "text-sky-200"
                    : "text-emerald-200"

            const Icon = card.icon

            return (
              <motion.button
                key={card.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => card.busId && selectBusAndPanel(card.busId)}
                className={`rounded-[24px] border p-4 text-left shadow-[0_12px_30px_rgba(0,0,0,0.18)] transition-colors ${toneClasses} ${card.busId ? "cursor-pointer" : "cursor-default"}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.22em] text-zinc-400">
                      {card.label}
                    </p>
                    <p className="mt-2 text-2xl font-black text-white">{card.value}</p>
                  </div>
                  <div className={`rounded-2xl border border-white/10 p-2 ${iconTone}`}>
                    <Icon size={18} />
                  </div>
                </div>
                <p className="mt-3 text-[11px] font-bold leading-relaxed text-zinc-300/90">
                  {card.detail}
                </p>
              </motion.button>
            )
          })}
        </div>
      </div>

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
          showOnlineOnly={showOnlineOnly}
          onToggleOnlineOnly={() => setShowOnlineOnly(prev => !prev)}
          insights={sidebarInsights}
          onInsightSelect={selectBusAndPanel}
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
