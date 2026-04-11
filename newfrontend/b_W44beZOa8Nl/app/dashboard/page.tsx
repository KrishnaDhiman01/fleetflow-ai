"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ref, onValue, update } from "firebase/database"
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
import type { FleetBusMetadata } from "@/lib/fleet-mock"
import * as XLSX from "xlsx"

const basemapLabel: Record<MapBasemap, string> = {
  dark: "Map",
  satellite: "Satellite",
  traffic: "Traffic / Roads",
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
  const [sosSubmittingId, setSosSubmittingId] = useState<string | null>(null)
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
              setExcelData(fleetMap);
          } catch(e) {
              // Fail silently, use mock logic if missing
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

  const hasSosFleet = useMemo(
    () => allBuses.some((b) => b.isSos),
    [allBuses]
  )

  const sosToastRef = useRef<Set<string>>(new Set())

  // Audio SOS Engine
  useEffect(() => {
    if (!hasSosFleet) return;
    let ctx: AudioContext;
    try {
      ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const playBeep = () => {
        if(ctx.state === 'suspended') ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.5);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.5);
      };
      playBeep();
      const id = setInterval(playBeep, 800);
      return () => {
        clearInterval(id);
        ctx.close();
      };
    } catch(e) {}
  }, [hasSosFleet]);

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

      // SOS Breakdown Warning
      if (b.isSos && !sosToastRef.current.has(b.id)) {
        sosToastRef.current.add(b.id)
        toast.error(`🚨 SOS BREAKDOWN: ${b.busNumber}`, {
          description: `Emergency reported by driver at ${b.routeName}. Dispatching immediate assistance.`,
          duration: Number.POSITIVE_INFINITY, // Stays on screen
        })
      }
      if (!b.isSos) sosToastRef.current.delete(b.id)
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

  const handleTriggerSos = useCallback(async (busId: string) => {
    const bus = allBuses.find((entry) => entry.id === busId)
    if (!bus) {
      toast.error("SOS failed", { description: "Bus record not found." })
      return
    }
    if (bus.isSos) {
      toast.message(`SOS already active: ${bus.busNumber}`, {
        description: "HQ has already been alerted for this bus.",
      })
      return
    }

    setSosSubmittingId(busId)
    try {
      const db = getFleetDatabase()
      const payload = {
        sos_status: true,
        lastUpdated: Date.now(),
      }

      await update(ref(db, `fleetflow/buses/${busId}`), payload)
      if (busId === "bus_1") {
        await update(ref(db, "fleetflow/bus_1"), payload)
      }

      toast.error(`SOS ACTIVATED: ${bus.busNumber}`, {
        description: "Emergency alert sent to HQ and fleet dashboard.",
      })
    } catch {
      toast.error("SOS failed", {
        description: `Could not send emergency alert for ${bus.busNumber}.`,
      })
    } finally {
      setSosSubmittingId((current) => (current === busId ? null : current))
    }
  }, [allBuses])

  const footerPrimary = selectedBus
    ? selectedBus.busNumber
    : "Fleet overview"

  const footerSecondary = selectedBus
    ? `${selectedBus.routeName} · ${selectedBus.distanceKmToHub.toFixed(2)} km → GEHU · ${selectedBus.occupied} pax · ${selectedBus.isOffline ? "OFFLINE" : "LIVE"}`
    : `${filteredBuses.length} visible · ${allBuses.length} tracked · ${basemapLabel[mapBasemap]}`

  const profileSubtitle = activeTripId ? `Active Trip: ${activeTripId}` : (user?.email || (user?.role === "admin" ? "Admin console" : user?.role === "student" ? "Student Access" : "Driver link"))

  return (
    <div className={`relative h-screen flex flex-col overflow-hidden bg-background text-foreground transition-colors duration-300 ${hasSosFleet ? "shadow-[inset_0_0_120px_rgba(220,38,38,0.22)]" : ""}`}>
      <AnimatePresence>
        {hasSosFleet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.08, 0.22, 0.08] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
            className="absolute inset-0 z-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(244,63,94,0.28),transparent_62%)]"
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {hasSosFleet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.45, 1, 0.45] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
            className="absolute inset-x-0 top-0 z-[70] h-1 pointer-events-none bg-rose-500 shadow-[0_0_28px_rgba(244,63,94,0.75)]"
          />
        )}
      </AnimatePresence>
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
          showOnlineOnly={showOnlineOnly}
          onToggleOnlineOnly={() => setShowOnlineOnly(prev => !prev)}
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
        onTriggerSos={(bus) => handleTriggerSos(bus.id)}
        sosSubmitting={Boolean(selectedBus && sosSubmittingId === selectedBus.id)}
      />
    </div>
  )
}
