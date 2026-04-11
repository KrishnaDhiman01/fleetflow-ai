"use client"

import dynamic from "next/dynamic"
import type { MapBasemap } from "@/components/dashboard/types"

const MapAreaLeaflet = dynamic(() => import("./map-area-leaflet"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full min-h-0 items-center justify-center bg-[#08090a] text-sm text-zinc-500">
      Loading map…
    </div>
  ),
})

export type MapAreaProps = {
  lat: number
  lng: number
  distanceKm?: number
  occupied?: number
  mapBasemap: MapBasemap
  onMapBasemapChange: (mode: MapBasemap) => void
}

export function MapArea({
  lat,
  lng,
  distanceKm,
  occupied,
  mapBasemap,
  onMapBasemapChange,
}: MapAreaProps) {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#08090a]">
      <div className="relative min-h-0 flex-1 h-full w-full">
        <MapAreaLeaflet
          lat={lat}
          lng={lng}
          distanceKm={distanceKm}
          occupied={occupied}
          mapBasemap={mapBasemap}
          onMapBasemapChange={onMapBasemapChange}
        />
      </div>
    </div>
  )
}
