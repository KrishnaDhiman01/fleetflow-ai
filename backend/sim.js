const admin = require("firebase-admin");

// 1. Apni secret key load kar rahe hain
const serviceAccount = require("./serviceAccountKey.json");

// 2. Firebase Database se connect kar rahe hain
admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    // Tere screenshot ke hisaab se tera URL yehi hona chahiye
    databaseURL: "https://instaroute-d3845-default-rtdb.firebaseio.com"
});

const db = admin.database();
const busRef = db.ref("fleetflow/bus_1");

// GEHU Dehradun ke starting coordinates
let currentLat = 30.2741;
let currentLng = 77.9965;

console.log("🚀 InstaRoute Fake GPS Engine Started...");

// Har 3 second mein bus ki location aur seats update hongi
setInterval(() => {
    currentLat += 0.0001;
    currentLng += 0.0001;
    let seats = Math.floor(Math.random() * (40 - 30 + 1) + 30);

    busRef.set({
        lat: currentLat,
        lng: currentLng,
        occupied: seats,
        total_seats: 40
    });

    console.log(`📍 Bus moved to: ${currentLat.toFixed(4)}, ${currentLng.toFixed(4)} | Seats: ${seats}/40`);
}, 3000);