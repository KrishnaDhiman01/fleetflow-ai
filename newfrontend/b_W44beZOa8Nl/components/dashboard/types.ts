import type { FleetBusMetadata, FleetScheduleSlot } from "@/lib/fleet-mock"

export type MapBasemap = "dark" | "satellite" | "traffic"

export type FleetBusMerged = FleetBusMetadata & {
  lat: number
  lng: number
  occupied: number
  totalSeats: number
  distanceKmToHub: number
  etaToHubMin: number
  seatPercent: number
  isOffline: boolean
  isCritical: boolean
  isSos?: boolean
  lastSeenClientMs: number
  nextStopsEta: { slot: FleetScheduleSlot; etaMinFromNow: number }[]
}
