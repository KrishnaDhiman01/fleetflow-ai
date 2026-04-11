import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue } from 'firebase/database';

// 1. FIREBASE CONNECTION (Line 10 mein apni apiKey daalna!)
const firebaseConfig = {
  apiKey: "YOUR_API_KEY_HERE", // <-- PRATHAM, APNI API KEY YAHAN DAAL
  authDomain: "instaroute-d3845.firebaseapp.com",
  databaseURL: "https://instaroute-d3845-default-rtdb.firebaseio.com",
  projectId: "instaroute-d3845",
  storageBucket: "instaroute-d3845.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// 2. CUSTOM BUS ICON
const busIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/3448/3448339.png',
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40]
});

// 3. MAP AUTO-PAN LOGIC
function UpdateCenter({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.setView(position, 16, { animate: true });
  }, [position, map]);
  return null;
}

export default function App() {
  const [busData, setBusData] = useState({
    lat: 30.2741,
    lng: 77.9965,
    occupied: 0,
    total_seats: 40
  });

  // 4. LISTEN TO BACKEND
  useEffect(() => {
    const busRef = ref(db, 'fleetflow/bus_1');
    const unsubscribe = onValue(busRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setBusData(data);
      }
    });
    return () => unsubscribe();
  }, []);

  const position = [busData.lat, busData.lng];
  const seatPercentage = (busData.occupied / busData.total_seats) * 100;

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'system-ui' }}>
      <div style={{ padding: '15px', backgroundColor: '#1e293b', color: 'white', textAlign: 'center' }}>
        <h1 style={{ margin: 0, fontSize: '24px' }}>InstaRoute Live Tracker</h1>
      </div>

      <div style={{ flex: 1, position: 'relative' }}>
        <MapContainer center={position} zoom={16} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />
          <UpdateCenter position={position} />
          <Marker position={position} icon={busIcon}>
            <Popup>
              <b>InstaRoute Bus 1</b><br />
              Moving towards destination.
            </Popup>
          </Marker>
        </MapContainer>
      </div>

      <div style={{ padding: '20px', backgroundColor: 'white', boxShadow: '0 -4px 6px rgba(0,0,0,0.1)', zIndex: 1000 }}>
        <h2 style={{ margin: '0 0 10px 0', fontSize: '18px' }}>Live Seat Occupancy</h2>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontWeight: 'bold' }}>
          <span>{busData.occupied} Seats Full</span>
          <span>{busData.total_seats - busData.occupied} Available</span>
        </div>
        <div style={{ width: '100%', height: '12px', backgroundColor: '#e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              backgroundColor: seatPercentage > 85 ? '#ef4444' : '#22c55e',
              width: `${seatPercentage}%`,
              transition: 'width 0.5s ease-in-out'
            }}
          />
        </div>
      </div>
    </div>
  );
}