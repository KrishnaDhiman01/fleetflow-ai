import type { FleetBusMerged } from "@/components/dashboard/types"
import { FLEET_BUS_IDS, FLEET_METADATA } from "@/lib/fleet-mock"
import { GEHU_HUB } from "@/lib/firebase-client"
import { etaMinutes, haversineKm } from "@/lib/geo"

const OFFLINE_MS = 30_000
const AVG_SPEED_KMH = 25

export type FirebaseBusRow = {
  lat?: number
  lng?: number
  occupied?: number
  total_seats?: number
}

export function mergeFleetSnapshot(
  fb: Record<string, FirebaseBusRow | null | undefined>,
  lastSeen: Record<string, number>,
  now: number
): FleetBusMerged[] {
  return FLEET_BUS_IDS.map((id) => {
    const meta = FLEET_METADATA[id]!
    const row = fb[id]
    const lat = row?.lat ?? meta.defaultLat
    const lng = row?.lng ?? meta.defaultLng
    const occupied = Math.max(0, Number(row?.occupied) || 0)
    const totalSeats = Math.max(1, Number(row?.total_seats) || meta.totalSeats)
    const seatPercent = (occupied / totalSeats) * 100
    const lastMs = lastSeen[id] ?? 0
    const isOffline = lastMs === 0 || now - lastMs > OFFLINE_MS
    const isCritical = seatPercent > 95
    const distanceKmToHub = haversineKm({ lat, lng }, GEHU_HUB)
    const etaToHubMin = etaMinutes(distanceKmToHub, AVG_SPEED_KMH)
    const nextStopsEta = meta.schedule.map((slot, i) => ({
      slot,
      etaMinFromNow: Math.max(0, etaToHubMin + i * 3),
    }))

    return {
      ...meta,
      lat,
      lng,
      occupied,
      totalSeats,
      distanceKmToHub,
      etaToHubMin,
      seatPercent,
      isOffline,
      isCritical,
      lastSeenClientMs: lastMs,
      nextStopsEta,
    }
  })
}

export function filterFleetByQuery(buses: FleetBusMerged[], q: string): FleetBusMerged[] {
  const s = q.trim().toLowerCase()
  if (!s) return buses
  return buses.filter(
    (b) =>
      b.routeName.toLowerCase().includes(s) ||
      b.driverName.toLowerCase().includes(s) ||
      b.busNumber.toLowerCase().includes(s)
  )
}
