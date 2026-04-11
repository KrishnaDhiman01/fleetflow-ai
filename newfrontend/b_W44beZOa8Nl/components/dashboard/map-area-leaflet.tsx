"use client"

import { useEffect, useMemo, useState } from "react"
import L from "leaflet"
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet"
import "leaflet/dist/leaflet.css"
import { motion, AnimatePresence } from "framer-motion"
import { Layers, Locate, Map as MapIcon, ZoomIn, ZoomOut } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import type { MapBasemap } from "@/components/dashboard/types"

const GEHU_LAT = 30.2741
const GEHU_LNG = 77.9965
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
  lat: number
  lng: number
  distanceKm?: number
  occupied?: number
  mapBasemap: MapBasemap
  onMapBasemapChange: (mode: MapBasemap) => void
}

function ChangeView({ center }: { center: [number, number] }) {
  const map = useMap()
  useEffect(() => {
    map.panTo(center, { animate: true, duration: 0.45 })
  }, [center[0], center[1], map])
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

function createBusDivIcon() {
  return L.divIcon({
    className: "leaflet-bus-marker-wrap",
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

function MapChrome({
  busCenter,
  mapBasemap,
  onMapBasemapChange,
  distanceKm,
  occupied,
}: {
  busCenter: [number, number]
  mapBasemap: MapBasemap
  onMapBasemapChange: (m: MapBasemap) => void
  distanceKm: number
  occupied: number
}) {
  const map = useMap()
  const [layersOpen, setLayersOpen] = useState(false)

  useMapEvents({
    click: () => {
      if (layersOpen) setLayersOpen(false)
    },
  })

  const destBounds = useMemo(() => {
    const b = L.latLngBounds(busCenter, [GEHU_LAT, GEHU_LNG])
    return b.isValid() ? b : L.latLngBounds(busCenter, busCenter)
  }, [busCenter[0], busCenter[1]])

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
            className="flex h-11 w-11 items-center justify-center text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
          >
            <ZoomOut className="h-4 w-4" />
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
                    map.fitBounds(destBounds, {
                      padding: [72, 72],
                      maxZoom: 16,
                      animate: true,
                      duration: 0.6,
                    })
                    setLayersOpen(false)
                    toast.success("Framed bus & GEHU")
                  }}
                  className="mt-1 w-full rounded-xl border border-white/10 px-3 py-2 text-left text-xs font-bold text-zinc-300 transition-colors hover:bg-white/5"
                >
                  Fit bus + destination
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          aria-label="Center on bus"
          onClick={() => {
            const z = Math.max(map.getZoom(), DEFAULT_ZOOM)
            map.flyTo(busCenter, z, { animate: true, duration: 0.7 })
            toast.success("Centered on active bus")
          }}
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 shadow-xl backdrop-blur-xl transition-colors hover:bg-emerald-500/20"
        >
          <Locate className="h-4 w-4" />
        </motion.button>
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-[1000]">
        <div className="pointer-events-auto rounded-2xl border border-white/10 bg-[#141517]/95 p-4 shadow-xl backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2">
                <MapIcon className="h-4 w-4 text-emerald-500" />
                <span className="text-sm font-bold text-white">Route 15 — Express</span>
              </div>
              <div className="hidden h-4 w-px bg-white/10 sm:block" />
              <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-zinc-500">
                <span>Basemap: {modeLabel}</span>
                <span className="text-zinc-700">•</span>
                <span>{distanceKm.toFixed(2)} km to GEHU</span>
                <span className="text-zinc-700">•</span>
                <span>{occupied} on board</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[10px] font-black uppercase tracking-wider text-zinc-500">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
                Active bus
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Destination
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default function MapAreaLeaflet({
  lat,
  lng,
  distanceKm = 0,
  occupied = 0,
  mapBasemap,
  onMapBasemapChange,
}: MapAreaLeafletProps) {
  const center = useMemo((): [number, number] => [lat, lng], [lat, lng])
  const busIcon = useMemo(() => createBusDivIcon(), [])
  const destIcon = useMemo(() => createDestinationDivIcon(), [])

  return (
    <MapContainer
      center={center}
      zoom={DEFAULT_ZOOM}
      zoomControl={false}
      className="z-0 h-full w-full min-h-0 rounded-none [&_.leaflet-control-attribution]:text-[10px] [&_.leaflet-control-attribution]:bg-black/40 [&_.leaflet-control-attribution]:text-zinc-400"
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom
    >
      <ChangeView center={center} />
      <ActiveBasemap mode={mapBasemap} />
      <Marker
        position={center}
        icon={busIcon}
        eventHandlers={{
          click: () => toast.message("BUS-2847", { description: "Live GPS marker" }),
        }}
      />
      <Marker
        position={[GEHU_LAT, GEHU_LNG]}
        icon={destIcon}
        eventHandlers={{
          click: () => toast.message("GEHU Campus", { description: "Destination stop" }),
        }}
      />
      <MapChrome
        busCenter={center}
        mapBasemap={mapBasemap}
        onMapBasemapChange={onMapBasemapChange}
        distanceKm={distanceKm}
        occupied={occupied}
      />
    </MapContainer>
  )
}
