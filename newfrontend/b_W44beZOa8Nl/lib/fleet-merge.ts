import type { FleetBusMerged } from "@/components/dashboard/types"
import { GEHU_HUB } from "@/lib/firebase-client"
import { etaMinutes, haversineKm } from "@/lib/geo"
import type { FleetBusMetadata } from "@/lib/fleet-mock"

const OFFLINE_MS = 30_000
const AVG_SPEED_KMH = 25

export type FirebaseBusRow = {
  lat?: number
  lng?: number
  occupied?: number
  total_seats?: number
  sos_status?: boolean
  manualOffline?: boolean
  lastUpdated?: number
}

export function mergeFleetSnapshot(
  fb: Record<string, FirebaseBusRow | null | undefined>,
  lastSeen: Record<string, number>,
  now: number,
  excelData: Record<string, FleetBusMetadata>
): FleetBusMerged[] {
  const busIds = Object.keys(excelData);
  return busIds.map((id) => {
    const meta = excelData[id]!
    const row = fb[id]
    const lat = row?.lat ?? meta.defaultLat
    const lng = row?.lng ?? meta.defaultLng
    const occupied = Math.max(0, Number(row?.occupied) || 0)
    const totalSeats = Math.max(1, Number(row?.total_seats) || meta.totalSeats || 40)
    const seatPercent = (occupied / totalSeats) * 100
    const lastMs = lastSeen[id] ?? 0
    const isOffline = (row as any)?.manualOffline === true || lastMs === 0 || now - lastMs > OFFLINE_MS
    const isCritical = seatPercent >= 100
    const isSos = row?.sos_status === true
    const distanceKmToHub = haversineKm({ lat, lng }, GEHU_HUB)
    const etaToHubMin = etaMinutes(distanceKmToHub, AVG_SPEED_KMH)
    const nextStopsEta = (meta.schedule || []).map((slot, i) => ({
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
      isSos,
      lastSeenClientMs: lastMs,
      nextStopsEta,
    }
  })
}

export function filterFleetByQuery(buses: FleetBusMerged[], q: string, role?: string): FleetBusMerged[] {
  const s = q.trim()
  if (!s || s === "All") return buses
  if (role === "student") {
      return buses.filter(b => b.routeName === s)
  }
  const l = s.toLowerCase()
  return buses.filter(
    (b) =>
      b.routeName.toLowerCase().includes(l) ||
      b.driverName.toLowerCase().includes(l) ||
      b.busNumber.toLowerCase().includes(l)
  )
}
