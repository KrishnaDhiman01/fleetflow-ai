const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: "https://instaroute-d3845-default-rtdb.firebaseio.com"
});

const db = admin.database();
const busRef = db.ref("fleetflow/bus_1");

let currentLat = 30.2741;
let currentLng = 77.9965;

console.log("🚀 Location Engine Started... (AI will handle seats)");

setInterval(() => {
    currentLat += 0.0001;
    currentLng += 0.0001;

    // Notice: Yahan 'occupied' (seats) nahi hai!
    busRef.update({
        lat: currentLat,
        lng: currentLng,
        total_seats: 40
    });

    console.log(`📍 Bus moving: ${currentLat.toFixed(4)}, ${currentLng.toFixed(4)}`);
}, 3000);