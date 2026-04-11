"use client";

import { useState, useEffect } from "react";
import { TopNavbar } from "@/components/dashboard/top-navbar";
import { Sidebar } from "@/components/dashboard/sidebar";
import { MapArea } from "@/components/dashboard/map-area";
import { initializeApp } from "firebase/app";
import { getDatabase, ref, onValue } from "firebase/database";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const GEHU_STOP = { lat: 30.2741, lng: 77.9965 };

export default function TransitDashboard() {
  const [busData, setBusData] = useState({ lat: 30.2741, lng: 77.9965, occupied: 0, total_seats: 40 });
  const [distance, setDistance] = useState(0);

  useEffect(() => {
    const busRef = ref(db, 'fleetflow/bus_1');
    const unsubscribe = onValue(busRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setBusData(data);
        const R = 6371;
        const dLat = (GEHU_STOP.lat - data.lat) * (Math.PI / 180);
        const dLon = (GEHU_STOP.lng - data.lng) * (Math.PI / 180);
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(data.lat * (Math.PI/180)) * Math.cos(GEHU_STOP.lat * (Math.PI/180)) * Math.sin(dLon/2) * Math.sin(dLon/2);
        setDistance(
          Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2)),
        );
      }
    });
    
    return () => unsubscribe();
  }, []);

  const totalSeats = busData.total_seats ?? 40;
  const seatPercent =
    totalSeats > 0 ? (busData.occupied / totalSeats) * 100 : 0;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background text-foreground">
      <TopNavbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          distance={distance}
          occupied={busData.occupied}
          seatPercent={seatPercent}
          totalSeats={totalSeats}
        />
        <MapArea 
          lat={busData.lat} 
          lng={busData.lng} 
        />
      </div>
    </div>
  );
}