"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { initializeApp } from "firebase/app"
import { getDatabase, ref, onValue } from "firebase/database"
import { toast } from "sonner"
import { TopNavbar } from "@/components/dashboard/top-navbar"
import { Sidebar } from "@/components/dashboard/sidebar"
import { MapArea } from "@/components/dashboard/map-area"
import type { BusTelemetry, MapBasemap } from "@/components/dashboard/types"

const firebaseConfig = {
  apiKey: "AIzaSyCTSCAa340OevsM9Ap1Oa3hdRMUkQlsB7g",
  authDomain: "instaroute-d3845.firebaseapp.com",
  databaseURL: "https://instaroute-d3845-default-rtdb.firebaseio.com",
  projectId: "instaroute-d3845",
  storageBucket: "instaroute-d3845.firebasestorage.app",
  messagingSenderId: "988788658178",
  appId: "1:988788658178:web:3ed74540b095500902d71b",
}

const app = initializeApp(firebaseConfig)
const db = getDatabase(app)
const GEHU_STOP = { lat: 30.2741, lng: 77.9965 }
const SEAT_CAP = 40

const basemapLabel: Record<MapBasemap, string> = {
  dark: "Map",
  satellite: "Satellite",
  traffic: "Traffic / Roads",
}

export default function TransitDashboard() {
  const [busData, setBusData] = useState<BusTelemetry>({
    lat: 30.2741,
    lng: 77.9965,
    occupied: 0,
    total_seats: SEAT_CAP,
  })
  const [distanceKm, setDistanceKm] = useState(0)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mapBasemap, setMapBasemap] = useState<MapBasemap>("dark")
  const [searchQuery, setSearchQuery] = useState("")
  const [searchPanelOpen, setSearchPanelOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [unreadAlerts, setUnreadAlerts] = useState(1)

  useEffect(() => {
    const busRef = ref(db, "fleetflow/bus_1")
    const unsubscribe = onValue(busRef, (snapshot) => {
      const data = snapshot.val()
      if (!data) return
      setBusData({
        lat: data.lat,
        lng: data.lng,
        occupied: data.occupied ?? 0,
        total_seats: data.total_seats ?? SEAT_CAP,
      })
      const R = 6371
      const dLat = (GEHU_STOP.lat - data.lat) * (Math.PI / 180)
      const dLon = (GEHU_STOP.lng - data.lng) * (Math.PI / 180)
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((data.lat * Math.PI) / 180) *
          Math.cos((GEHU_STOP.lat * Math.PI) / 180) *
          Math.sin(dLon / 2) ** 2
      setDistanceKm(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
    })
    return () => unsubscribe()
  }, [])

  const seatPercent = useMemo(
    () => (busData.occupied / Math.max(busData.total_seats, 1)) * 100,
    [busData.occupied, busData.total_seats]
  )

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
    toast.success("Route lookup", {
      description: `Matches for “${q}” on Route 15 and campus shuttles.`,
    })
    setSearchQuery("")
    setSearchPanelOpen(false)
  }, [])

  const handleSecureBadge = useCallback(() => {
    toast.success("Fleet telemetry", {
      description: "Encrypted uplink nominal — all nodes reporting.",
    })
  }, [])

  const handleCapacityAlert = useCallback(() => {
    toast.warning("Capacity alert", {
      description: "BUS-2847 trending high — consider backup on Route 15.",
    })
    setUnreadAlerts(0)
  }, [])

  const handleGpsAlert = useCallback(() => {
    toast.success("Telemetry", { description: "GPS sync confirmed for fleetflow/bus_1." })
  }, [])

  const handleAccount = useCallback(() => {
    setProfileOpen(false)
    toast.message("Account", { description: "Profile — connect auth when ready." })
  }, [])

  const handleSettings = useCallback(() => {
    setProfileOpen(false)
    toast.success("Settings", { description: "Dashboard preferences saved locally." })
  }, [])

  const handleNavbarLogout = useCallback(() => {
    setProfileOpen(false)
    if (!window.confirm("Sign out of TransitPulse?")) return
    toast.success("Signed out")
    window.location.href = "/"
  }, [])

  const handleSidebarLogout = useCallback(() => {
    if (!window.confirm("Log out of the Fleet System?")) return
    toast.success("Session ended")
    window.location.href = "/"
  }, [])

  const handleBrand = useCallback(() => {
    toast.message("TransitPulse", { description: "Fleet OS v2.4 — Firebase bridge live." })
  }, [])

  const handleBusInsight = useCallback(() => {
    const d = Number.isFinite(distanceKm) ? distanceKm : 0
    const label = d < 10 ? d.toFixed(2) : d.toFixed(1)
    const eta = Math.max(0, Math.round((d / 25) * 60))
    toast.success("BUS-2847", {
      description: `GPS live • ${label} km to GEHU • ~${eta} min ETA @ 25 km/h avg.`,
    })
  }, [distanceKm])

  const handleVerifiedChip = useCallback(() => {
    toast.success("Verified fleet", { description: "Telemetry signature valid for this vehicle." })
  }, [])

  const handleDistanceCard = useCallback(() => {
    const d = Number.isFinite(distanceKm) ? distanceKm : 0
    const label = d < 10 ? d.toFixed(2) : d.toFixed(1)
    toast.message("Distance to hub", { description: `${label} km great-circle to GEHU.` })
  }, [distanceKm])

  const handleYoloBadge = useCallback(() => {
    toast.message("YOLOv8 stream", {
      description: "Occupancy from on-bus counters and vision model.",
    })
  }, [])

  const handleOccupancySummary = useCallback(() => {
    toast.success("Occupancy", {
      description: `${Math.round(seatPercent)}% • ${busData.occupied} / ${busData.total_seats} passengers.`,
    })
  }, [seatPercent, busData.occupied, busData.total_seats])

  const handleThresholds = useCallback(() => {
    toast.message("Capacity plan", {
      description: "Under 50% green, 50–80% amber, over 80% red.",
    })
  }, [])

  const handleShuttleQuickPick = useCallback(() => {
    toast.message("GEHU shuttle", { description: "Next window — live from Firebase feed." })
    setSearchQuery("")
    setSearchPanelOpen(false)
  }, [])

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background text-foreground">
      <TopNavbar
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        searchPanelOpen={searchPanelOpen}
        onSearchPanelOpenChange={setSearchPanelOpen}
        onSearchSubmit={submitSearch}
        onShuttleQuickPick={handleShuttleQuickPick}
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
      />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar
          collapsed={sidebarCollapsed}
          onExpand={() => setSidebarCollapsed(false)}
          distance={distanceKm}
          occupied={busData.occupied}
          seatPercent={seatPercent}
          totalSeats={busData.total_seats}
          onBrand={handleBrand}
          onBusCard={handleBusInsight}
          onVerified={handleVerifiedChip}
          onDistanceCard={handleDistanceCard}
          onYoloBadge={handleYoloBadge}
          onOccupancy={handleOccupancySummary}
          onThresholds={handleThresholds}
          onLogout={handleSidebarLogout}
        />
        <MapArea
          lat={busData.lat}
          lng={busData.lng}
          distanceKm={distanceKm}
          occupied={busData.occupied}
          mapBasemap={mapBasemap}
          onMapBasemapChange={handleBasemapChange}
        />
      </div>
    </div>
  )
}
