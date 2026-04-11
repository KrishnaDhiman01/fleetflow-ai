"use client"

import dynamic from "next/dynamic"
import { motion, AnimatePresence } from "framer-motion"
import { SearchX } from "lucide-react"
import type { MapBasemap } from "@/components/dashboard/types"
import type { FleetBusMerged } from "@/components/dashboard/types"

const MapAreaLeaflet = dynamic(() => import("./map-area-leaflet"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full min-h-0 items-center justify-center bg-[#08090a] text-sm text-zinc-500">
      Loading map…
    </div>
  ),
})

export type MapAreaProps = {
  buses: FleetBusMerged[]
  selectedBusId: string | null
  onSelectBus: (id: string) => void
  mapBasemap: MapBasemap
  onMapBasemapChange: (mode: MapBasemap) => void
  footerPrimary: string
  footerSecondary: string
  showEmptyFilter: boolean
}

export function MapArea({
  buses,
  selectedBusId,
  onSelectBus,
  mapBasemap,
  onMapBasemapChange,
  footerPrimary,
  footerSecondary,
  showEmptyFilter,
}: MapAreaProps) {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#08090a]">
      <AnimatePresence>
        {showEmptyFilter && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[500] flex flex-col items-center justify-center gap-4 bg-[#08090a]/88 backdrop-blur-md px-8 pointer-events-none"
          >
            <div className="rounded-3xl border border-white/10 bg-[#141517]/90 p-10 max-w-sm text-center shadow-2xl pointer-events-auto">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                <SearchX className="h-8 w-8 text-emerald-500" />
              </div>
              <p className="text-lg font-black text-white mb-2">No buses on this route</p>
              <p className="text-xs text-zinc-500 font-bold leading-relaxed">
                Try another driver name, bus number, or route keyword — or clear the search bar to see the full fleet.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="relative min-h-0 flex-1 h-full w-full">
        <MapAreaLeaflet
          buses={buses}
          selectedBusId={selectedBusId}
          onSelectBus={onSelectBus}
          mapBasemap={mapBasemap}
          onMapBasemapChange={onMapBasemapChange}
          footerPrimary={footerPrimary}
          footerSecondary={footerSecondary}
        />
      </div>
    </div>
  )
}
