const R_KM = 6371

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLon = ((b.lng - a.lng) * Math.PI) / 180
  const lat1 = (a.lat * Math.PI) / 180
  const lat2 = (b.lat * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return R_KM * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export function etaMinutes(distanceKm: number, avgSpeedKmh: number): number {
  if (distanceKm <= 0 || avgSpeedKmh <= 0) return 0
  return Math.max(0, Math.round((distanceKm / avgSpeedKmh) * 60))
}
