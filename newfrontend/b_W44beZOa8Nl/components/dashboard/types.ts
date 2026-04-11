export type MapBasemap = "dark" | "satellite" | "traffic"

export type BusTelemetry = {
  lat: number
  lng: number
  occupied: number
  total_seats: number
}
