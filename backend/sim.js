const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: "https://instaroute-d3845-default-rtdb.firebaseio.com"
});

const db = admin.database();
const busesRef = db.ref("fleetflow/buses");

const busesData = [
  { id: "BUS-2847", lat: 30.2741, lng: 77.9965, occupied: 12, total_seats: 40, driftLat: 0.0001, driftLng: 0.0001 },
  { id: "BUS-8199", lat: 30.2780, lng: 77.9900, occupied: 39, total_seats: 40, driftLat: -0.00005, driftLng: 0.0002 },
  { id: "BUS-5502", lat: 30.2650, lng: 78.0050, occupied: 25, total_seats: 50, driftLat: 0.0002, driftLng: -0.0001 }
];

console.log("🚀 Enterprise Location Simulator Started (3 Buses)...");

setInterval(() => {
    const updatePayload = {};
    
    busesData.forEach(bus => {
        // Move buses slightly
        bus.lat += bus.driftLat;
        bus.lng += bus.driftLng;
        
        // Randomly change occupancy occasionally to show dynamic UI
        if (Math.random() > 0.8) {
          const change = Math.floor(Math.random() * 5) - 2;
          bus.occupied = Math.max(0, Math.min(bus.total_seats, bus.occupied + change));
        }

        updatePayload[bus.id] = {
            id: bus.id,
            lat: bus.lat,
            lng: bus.lng,
            occupied: bus.occupied,
            total_seats: bus.total_seats,
            lastUpdated: Date.now()
        };
    });

    busesRef.set(updatePayload);

    console.log(`📍 Updated 3 buses at ${new Date().toLocaleTimeString()}`);
}, 3000);