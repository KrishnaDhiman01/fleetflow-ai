"use client"

import { useCallback, useEffect, useMemo, useState, useRef } from "react"
import L from "leaflet"
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet"
import "leaflet/dist/leaflet.css"
import { motion, AnimatePresence } from "framer-motion"
import { Layers, Locate, Map as MapIcon, ZoomIn, ZoomOut } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import type { MapBasemap } from "@/components/dashboard/types"
import type { FleetBusMerged } from "@/components/dashboard/types"
import { GEHU_HUB } from "@/lib/firebase-client"

const DEFAULT_ZOOM = 15

const CARTO_DARK =
  "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
const ESRI_SAT =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
const OSM_ROADS = "https://tile.openstreetmap.org/{z}/{x}/{y}.png"

const ATTRIB_CARTO =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
const ATTRIB_ESRI =
  "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community"
const ATTRIB_OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

export type MapAreaLeafletProps = {
  buses: FleetBusMerged[]
  selectedBusId: string | null
  onSelectBus: (id: string) => void
  mapBasemap: MapBasemap
  onMapBasemapChange: (mode: MapBasemap) => void
  footerPrimary: string
  footerSecondary: string
}

function ChangeView({ center, focusId }: { center: [number, number], focusId: string | null }) {
  const map = useMap()
  const prevFocus = useRef(focusId)
  const isInit = useRef(true)

  useEffect(() => {
    if (isInit.current || focusId !== prevFocus.current) {
      map.panTo(center, { animate: true, duration: 0.45 })
      isInit.current = false
      prevFocus.current = focusId
    }
  }, [center, focusId, map])

  return null
}

function ActiveBasemap({ mode }: { mode: MapBasemap }) {
  switch (mode) {
    case "satellite":
      return (
        <TileLayer key="sat" attribution={ATTRIB_ESRI} url={ESRI_SAT} maxZoom={19} />
      )
    case "traffic":
      return (
        <TileLayer key="road" attribution={ATTRIB_OSM} url={OSM_ROADS} maxZoom={19} />
      )
    default:
      return (
        <TileLayer key="dark" attribution={ATTRIB_CARTO} url={CARTO_DARK} maxZoom={20} />
      )
  }
}

const busSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.5"/><path d="M18 18h3s.5-1.7.5-3v-11s0-3-4-3H6s-4 0-4 3v11s0 1.7.5 3h3"/><circle cx="7" cy="18" r="2"/><path d="M15 18h2"/><circle cx="17" cy="18" r="2"/>
  </svg>
`.trim()

function busMarkerIcon(bus: FleetBusMerged, selected: boolean) {
  const wrapClass = cn(
    "leaflet-bus-marker-wrap",
    bus.isOffline && "leaflet-bus-offline",
    bus.isCritical && "leaflet-bus-marker-critical",
    selected && "leaflet-bus-selected"
  )
  return L.divIcon({
    className: wrapClass,
    html: `
      <div class="bus-marker-root">
        <span class="bus-marker-ping" aria-hidden="true"></span>
        <span class="bus-marker-soft" aria-hidden="true"></span>
        <div class="bus-marker-core">${busSvg}</div>
      </div>
    `,
    iconSize: [56, 56],
    iconAnchor: [28, 28],
  })
}

function createDestinationDivIcon() {
  return L.divIcon({
    className: "leaflet-dest-marker-wrap",
    html: `
      <div class="dest-marker-root" role="img" aria-label="GEHU Campus">
        <svg class="dest-marker-pin" viewBox="0 0 24 36" width="32" height="48" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 0C5.4 0 0 5.2 0 11.6c0 8.2 12 24.4 12 24.4s12-16.2 12-24.4C24 5.2 18.6 0 12 0z" fill="#34d399" stroke="rgba(255,255,255,0.35)" stroke-width="1.2"/>
          <circle cx="12" cy="11" r="4" fill="rgba(6,40,25,0.85)"/>
        </svg>
        <span class="dest-marker-label">GEHU</span>
      </div>
    `,
    iconSize: [40, 52],
    iconAnchor: [20, 48],
  })
}

function createUserDivIcon() {
  return L.divIcon({
    className: "leaflet-user-marker-wrap",
    html: `
      <div class="relative flex items-center justify-center">
        <span style="position:absolute;width:42px;height:42px;border-radius:9999px;background:rgba(59,130,246,0.18);box-shadow:0 0 0 1px rgba(147,197,253,0.15);animation:pulse 2s ease-in-out infinite;"></span>
        <span style="position:relative;display:flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:9999px;background:#60a5fa;border:3px solid rgba(255,255,255,0.92);box-shadow:0 0 18px rgba(96,165,250,0.55);"></span>
      </div>
    `,
    iconSize: [42, 42],
    iconAnchor: [21, 21],
  })
}

function MapChrome({
  mapBasemap,
  onMapBasemapChange,
  destBounds,
  locateTarget,
  onLocateMe,
  userLocation,
  locationTrackingEnabled,
  footerPrimary,
  footerSecondary,
}: {
  mapBasemap: MapBasemap
  onMapBasemapChange: (m: MapBasemap) => void
  destBounds: L.LatLngBounds
  locateTarget: [number, number] | null
  onLocateMe: (map: L.Map) => void
  userLocation: [number, number] | null
  locationTrackingEnabled: boolean
  footerPrimary: string
  footerSecondary: string
}) {
  const map = useMap()
  const [layersOpen, setLayersOpen] = useState(false)

  useMapEvents({
    click: () => {
      if (layersOpen) setLayersOpen(false)
    },
  })

  const modeLabel =
    mapBasemap === "dark"
      ? "Map"
      : mapBasemap === "satellite"
        ? "Satellite"
        : "Traffic / Roads"

  const tabs = [
    { id: "dark" as const, label: "Map" },
    { id: "satellite" as const, label: "Satellite" },
    { id: "traffic" as const, label: "Traffic" },
  ]

  const layerOptions = [
    { id: "dark" as const, label: "Dark (Carto)" },
    { id: "satellite" as const, label: "Satellite" },
    { id: "traffic" as const, label: "Roads (OSM)" },
  ]

  return (
    <>
      <div className="absolute top-4 left-4 z-[1000] flex items-center gap-1 rounded-2xl border border-white/10 bg-[#141517]/95 p-1 shadow-xl backdrop-blur-xl">
        {tabs.map(({ id, label }) => (
          <motion.button
            key={id}
            type="button"
            whileTap={{ scale: 0.96 }}
            whileHover={{ scale: 1.03 }}
            onClick={() => onMapBasemapChange(id)}
            className={cn(
              "rounded-xl px-3 py-2 text-[10px] font-black uppercase tracking-wider transition-all",
              mapBasemap === id
                ? "bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/40"
                : "text-zinc-500 hover:bg-white/5 hover:text-white"
            )}
          >
            {label}
          </motion.button>
        ))}
      </div>

      <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
        <div className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#141517]/95 shadow-xl backdrop-blur-xl">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            aria-label="Zoom in"
            onClick={() => map.zoomIn()}
            className="flex h-11 w-11 items-center justify-center border-b border-white/10 text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
          >
            <ZoomIn className="h-4 w-4" />
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            aria-label="Zoom out"
            onClick={() => map.zoomOut()}
            className="flex h-11 w-11 items-center justify-center text-zinc-400 transition-colors hover:bg-white/5 hover:text-white border-b border-white/10"
          >
            <ZoomOut className="h-4 w-4" />
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            aria-label="Locate me"
            onClick={() => onLocateMe(map)}
            className={cn(
              "flex h-11 w-11 items-center justify-center transition-colors",
              locationTrackingEnabled || userLocation
                ? "bg-sky-500/12 text-sky-300"
                : "text-zinc-400 hover:bg-white/5 hover:text-emerald-400"
            )}
          >
            <Locate className="h-4 w-4" />
          </motion.button>
        </div>

        <div className="relative">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            aria-label="Layer options"
            aria-expanded={layersOpen}
            onClick={() => setLayersOpen((o) => !o)}
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-2xl border shadow-xl backdrop-blur-xl transition-colors",
              layersOpen
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                : "border-white/10 bg-[#141517]/95 text-zinc-400 hover:bg-white/5 hover:text-white"
            )}
          >
            <Layers className="h-4 w-4" />
          </motion.button>
          <AnimatePresence>
            {layersOpen && (
              <motion.div
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 6 }}
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
                className="absolute right-full top-0 mr-2 w-52 rounded-2xl border border-white/10 bg-[#141517]/98 p-2 shadow-2xl backdrop-blur-xl"
              >
                <p className="px-2 pb-2 text-[9px] font-black uppercase tracking-widest text-zinc-500">
                  Quick basemap
                </p>
                {layerOptions.map(({ id, label }) => (
                  <motion.button
                    key={id}
                    type="button"
                    whileHover={{ x: 2 }}
                    onClick={() => {
                      onMapBasemapChange(id)
                      setLayersOpen(false)
                    }}
                    className={cn(
                      "w-full rounded-xl px-3 py-2 text-left text-xs font-bold transition-colors",
                      mapBasemap === id
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "text-zinc-300 hover:bg-white/5"
                    )}
                  >
                    {label}
                  </motion.button>
                ))}
                <motion.button
                  type="button"
                  whileHover={{ x: 2 }}
                  onClick={() => {
                    if (destBounds.isValid()) {
                      map.fitBounds(destBounds, {
                        padding: [72, 72],
                        maxZoom: 16,
                        animate: true,
                        duration: 0.6,
                      })
                    }
                    setLayersOpen(false)
                    toast.success("Framed fleet & GEHU")
                  }}
                  className="mt-1 w-full rounded-xl border border-white/10 px-3 py-2 text-left text-xs font-bold text-zinc-300 transition-colors hover:bg-white/5"
                >
                  Fit fleet + destination
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          aria-label="Center on selection"
          onClick={() => {
            if (!locateTarget) {
              toast.message("No bus in view", { description: "Clear search or select a vehicle." })
              return
            }
            const z = Math.max(map.getZoom(), DEFAULT_ZOOM)
            map.flyTo(locateTarget, z, { animate: true, duration: 0.7 })
            toast.success("Centered on bus")
          }}
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 shadow-xl backdrop-blur-xl transition-colors hover:bg-emerald-500/20"
        >
          <Locate className="h-4 w-4" />
        </motion.button>
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-[1000]">
        <div className="pointer-events-auto rounded-2xl border border-white/10 bg-[#141517]/95 p-4 shadow-xl backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <MapIcon className="h-4 w-4 text-emerald-500 shrink-0" />
                <span className="text-sm font-bold text-white truncate">{footerPrimary}</span>
              </div>
              <div className="hidden h-4 w-px bg-white/10 sm:block" />
              <div className="text-xs font-bold text-zinc-500 leading-relaxed max-w-[70vw] sm:max-w-none">
                {footerSecondary}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[10px] font-black uppercase tracking-wider text-zinc-500">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
                Fleet
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                GEHU
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default function MapAreaLeaflet({
  buses,
  selectedBusId,
  onSelectBus,
  mapBasemap,
  onMapBasemapChange,
  footerPrimary,
  footerSecondary,
}: MapAreaLeafletProps) {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null)
  const [locationTrackingEnabled, setLocationTrackingEnabled] = useState(false)
  const locationWatchRef = useRef<number | null>(null)

  const requestUserLocation = useCallback((map: L.Map) => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      toast.error("Location not supported", {
        description: "Your browser cannot provide live position data.",
      })
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: [number, number] = [position.coords.latitude, position.coords.longitude]
        setUserLocation(coords)
        map.flyTo(coords, Math.max(map.getZoom(), 15), { animate: true, duration: 0.7 })
        toast.success("Your location locked")

        if (locationWatchRef.current === null) {
          locationWatchRef.current = navigator.geolocation.watchPosition(
            (nextPosition) => {
              setUserLocation([nextPosition.coords.latitude, nextPosition.coords.longitude])
            },
            () => {},
            {
              enableHighAccuracy: true,
              maximumAge: 10_000,
              timeout: 15_000,
            }
          )
        }
        setLocationTrackingEnabled(true)
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? "Allow location permission to place your marker on the map."
            : error.code === error.TIMEOUT
              ? "Location request timed out. Try again near open sky."
              : "Could not fetch your current location."
        toast.error("Location unavailable", { description: message })
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10_000,
        timeout: 15_000,
      }
    )
  }, [])

  const mapCenter = useMemo((): [number, number] => {
    const sel = buses.find((b) => b.id === selectedBusId)
    if (sel) return [sel.lat, sel.lng]
    if (buses.length === 0) return [GEHU_HUB.lat, GEHU_HUB.lng]
    const slat = buses.reduce((s, b) => s + b.lat, 0) / buses.length
    const slng = buses.reduce((s, b) => s + b.lng, 0) / buses.length
    return [slat, slng]
  }, [buses, selectedBusId])

  const destBounds = useMemo(() => {
    const pts: L.LatLngTuple[] = [[GEHU_HUB.lat, GEHU_HUB.lng]]
    buses.forEach((b) => pts.push([b.lat, b.lng]))
    const b = L.latLngBounds(pts)
    return b.isValid() ? b : L.latLngBounds([GEHU_HUB.lat, GEHU_HUB.lng], [GEHU_HUB.lat, GEHU_HUB.lng])
  }, [buses])

  const locateTarget = useMemo((): [number, number] | null => {
    const sel = buses.find((b) => b.id === selectedBusId)
    if (sel) return [sel.lat, sel.lng]
    return buses[0] ? [buses[0].lat, buses[0].lng] : null
  }, [buses, selectedBusId])

  const destIcon = useMemo(() => createDestinationDivIcon(), [])
  const userIcon = useMemo(() => createUserDivIcon(), [])

  return (
    <MapContainer
      center={mapCenter}
      zoom={DEFAULT_ZOOM}
      zoomControl={false}
      className="z-0 h-full w-full min-h-0 rounded-none [&_.leaflet-control-attribution]:text-[10px] [&_.leaflet-control-attribution]:bg-black/40 [&_.leaflet-control-attribution]:text-zinc-400"
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom
    >
      <ChangeView center={mapCenter} focusId={selectedBusId} />
      <ActiveBasemap mode={mapBasemap} />
      <Marker
        position={[GEHU_HUB.lat, GEHU_HUB.lng]}
        icon={destIcon}
        eventHandlers={{
          click: () => toast.message(GEHU_HUB.name, { description: "Destination hub" }),
        }}
      />
      {userLocation && (
        <Marker
          position={userLocation}
          icon={userIcon}
          eventHandlers={{
            click: () => toast.message("Your live location", {
              description: `${userLocation[0].toFixed(4)}, ${userLocation[1].toFixed(4)}`,
            }),
          }}
        />
      )}
      {buses.map((bus) => (
        <Marker
          key={bus.id}
          position={[bus.lat, bus.lng]}
          icon={busMarkerIcon(bus, bus.id === selectedBusId)}
          eventHandlers={{
            click: () => {
              onSelectBus(bus.id)
              toast.message(bus.busNumber, {
                description: `${bus.routeName} — ${bus.isOffline ? "Offline" : "Live"}`,
              })
            },
          }}
        />
      ))}
      <MapChrome
        mapBasemap={mapBasemap}
        onMapBasemapChange={onMapBasemapChange}
        destBounds={destBounds}
        locateTarget={locateTarget}
        onLocateMe={requestUserLocation}
        userLocation={userLocation}
        locationTrackingEnabled={locationTrackingEnabled}
        footerPrimary={footerPrimary}
        footerSecondary={footerSecondary}
      />
    </MapContainer>
  )
}
