export type FleetScheduleSlot = { stopName: string; time: string }

export type FleetBusMetadata = {
  id: string
  busNumber: string
  routeName: string
  driverName: string
  driverPhone: string
  driverAvatarUrl: string
  totalSeats: number
  schedule: FleetScheduleSlot[]
  defaultLat: number
  defaultLng: number
}

export const FLEET_METADATA: Record<string, FleetBusMetadata> = {
  bus_1: {
    id: "bus_1",
    busNumber: "BUS-2847",
    routeName: "Route 15 — Express",
    driverName: "Rajesh Kumar",
    driverPhone: "+91 98765 43210",
    driverAvatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Rajesh",
    totalSeats: 40,
    schedule: [
      { stopName: "Main Gate", time: "08:00" },
      { stopName: "Library Circle", time: "08:12" },
      { stopName: "GEHU Campus", time: "08:25" },
      { stopName: "Sports Complex", time: "08:40" },
    ],
    defaultLat: 30.2741,
    defaultLng: 77.9965,
  },
  bus_2: {
    id: "bus_2",
    busNumber: "BUS-1092",
    routeName: "Route 7 — Campus Loop",
    driverName: "Priya Sharma",
    driverPhone: "+91 91234 56789",
    driverAvatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Priya",
    totalSeats: 32,
    schedule: [
      { stopName: "North Hostel", time: "09:00" },
      { stopName: "Cafeteria", time: "09:08" },
      { stopName: "Engineering Block", time: "09:18" },
      { stopName: "GEHU Campus", time: "09:30" },
    ],
    defaultLat: 30.28,
    defaultLng: 78.01,
  },
  bus_3: {
    id: "bus_3",
    busNumber: "BUS-5510",
    routeName: "Route 22 — City Link",
    driverName: "Amit Verma",
    driverPhone: "+91 99887 76655",
    driverAvatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Amit",
    totalSeats: 45,
    schedule: [
      { stopName: "Railway Station", time: "07:30" },
      { stopName: "City Mall", time: "07:55" },
      { stopName: "GEHU Campus", time: "08:35" },
    ],
    defaultLat: 30.265,
    defaultLng: 77.98,
  },
  bus_4: {
    id: "bus_4",
    busNumber: "BUS-7781",
    routeName: "Route 3 — Night Shuttle",
    driverName: "Sneha Nair",
    driverPhone: "+91 98111 22333",
    driverAvatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sneha",
    totalSeats: 28,
    schedule: [
      { stopName: "GEHU Campus", time: "18:00" },
      { stopName: "South Residency", time: "18:20" },
      { stopName: "Main Gate", time: "18:45" },
    ],
    defaultLat: 30.27,
    defaultLng: 77.992,
  },
}

export const FLEET_BUS_IDS = Object.keys(FLEET_METADATA)
