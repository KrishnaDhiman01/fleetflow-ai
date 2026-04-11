import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue } from 'firebase/database';
import { 
  Bus, MapPin, Users, Navigation, LogOut, 
  Activity, Bell, Search, Zap, Clock, ShieldCheck 
} from 'lucide-react';
import { motion } from 'framer-motion';

// --- FIREBASE CONFIG ---
const firebaseConfig = {
  apiKey: "AIzaSyCTSCAa340OevsM9Ap1Oa3hdRMUkQlsB7g",
  authDomain: "instaroute-d3845.firebaseapp.com",
  databaseURL: "https://instaroute-d3845-default-rtdb.firebaseio.com",
  projectId: "instaroute-d3845",
  storageBucket: "instaroute-d3845.firebasestorage.app",
  messagingSenderId: "988788658178",
  appId: "1:988788658178:web:3ed74540b095500902d71b"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const GEHU_STOP = { lat: 30.2741, lng: 77.9965 };

const busIcon = new L.DivIcon({
  className: 'custom-div-icon',
  html: `<div class="relative flex items-center justify-center">
          <div class="absolute w-12 h-12 bg-emerald-500/20 rounded-full animate-ping"></div>
          <div class="relative bg-emerald-500 p-2 rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.5)] border-2 border-white/20">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-1.1 0-2 .9-2 2v7c0 1.1.9 2 2 2h10"></path><circle cx="7" cy="17" r="2"></circle><circle cx="17" cy="17" r="2"></circle></svg>
          </div>
        </div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20]
});

function ChangeView({ center }) {
  const map = useMap();
  useEffect(() => { map.setView(center, map.getZoom()); }, [center]);
  return null;
}

const Dashboard = ({ setAuth }) => {
  const [busData, setBusData] = useState({ lat: 30.2741, lng: 77.9965, occupied: 0, total_seats: 40 });
  const [distance, setDistance] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    onValue(ref(db, 'fleetflow/bus_1'), (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setBusData(data);
        const R = 6371;
        const dLat = (GEHU_STOP.lat - data.lat) * Math.PI / 180;
        const dLon = (GEHU_STOP.lng - data.lng) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(data.lat * Math.PI/180) * Math.cos(GEHU_STOP.lat * Math.PI/180) * Math.sin(dLon/2) * Math.sin(dLon/2);
        setDistance((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))).toFixed(2));
      }
    });
  }, []);

  const seatPercent = (busData.occupied / 40) * 100;

  return (
    <div className="flex h-screen bg-[#08090a] text-zinc-100 font-sans overflow-hidden">
      {/* --- SIDEBAR --- */}
      <aside className="w-80 bg-[#0d0e10] border-r border-white/5 flex flex-col p-6 z-20">
        <div className="flex items-center gap-3 mb-10 group cursor-pointer">
          <div className="h-11 w-11 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/20 group-hover:border-emerald-500/50 transition-all">
            <Bus className="text-emerald-500" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight leading-none text-white">TransitPulse</h1>
            <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-[0.2em] mt-1">Fleet OS v2.4</p>
          </div>
        </div>

        <div className="space-y-5 flex-1 overflow-y-auto pr-2 custom-scrollbar">
          {/* BUS INFO */}
          <div className="bg-[#141517] p-5 rounded-[24px] border border-white/5 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-3 opacity-10"><Bus size={60} /></div>
             <div className="flex justify-between items-start relative z-10">
                <div>
                   <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Active Route</span>
                   <h2 className="text-2xl font-black mt-1">BUS-2847</h2>
                   <p className="text-xs text-zinc-500">Graphic Era • Express Line</p>
                </div>
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]"></div>
             </div>
             <div className="mt-4 flex gap-4 text-zinc-400">
                <div className="flex items-center gap-1.5 font-bold text-[10px] uppercase">
                    <Clock size={12} className="text-emerald-500" /> 12m ETA
                </div>
                <div className="flex items-center gap-1.5 font-bold text-[10px] uppercase">
                    <ShieldCheck size={12} className="text-emerald-500" /> Verified
                </div>
             </div>
          </div>

          {/* DISTANCE */}
          <div className="bg-[#141517] p-6 rounded-[24px] border border-white/5 group transition-all hover:bg-[#181a1d]">
            <div className="flex items-center justify-between mb-4">
               <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Distance To GEHU</span>
               <Navigation size={14} className="text-emerald-500 group-hover:rotate-45 transition-transform" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-6xl font-black tracking-tighter text-white">{distance}</span>
              <span className="text-lg text-zinc-600 font-black italic uppercase tracking-tighter">KM</span>
            </div>
            <div className="mt-4 w-full bg-white/5 h-2 rounded-full overflow-hidden">
                <motion.div 
                    initial={{ width: 0 }} animate={{ width: "65%" }}
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
                />
            </div>
          </div>

          {/* CROWD AI */}
          <div className="bg-[#141517] p-6 rounded-[24px] border border-white/5">
             <div className="flex justify-between items-center mb-5">
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">AI Crowd Sensor</span>
                <span className="text-[8px] bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-md font-black border border-emerald-500/20 uppercase tracking-tighter">Live YOLOv8</span>
             </div>
             <div className="flex justify-between items-end mb-3">
                <h3 className="text-4xl font-black leading-none">{Math.round(seatPercent)}<span className="text-lg opacity-30">%</span></h3>
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter mb-1">{busData.occupied} / 40 People</p>
             </div>
             <div className="w-full bg-white/5 h-4 rounded-xl p-1 overflow-hidden">
                <motion.div 
                    animate={{ width: `${seatPercent}%` }}
                    className={`h-full rounded-lg transition-all shadow-lg ${seatPercent > 80 ? 'bg-rose-500' : seatPercent > 50 ? 'bg-amber-400' : 'bg-emerald-500'}`}
                />
             </div>
             <div className="mt-4 p-3 rounded-xl bg-white/5 border border-white/5 text-[10px] text-zinc-400 italic">
                {seatPercent > 80 ? "⚠️ Prediction: High demand. Send backup bus." : "✅ Status: Optimal occupancy."}
             </div>
          </div>
        </div>

        <button 
          onClick={() => { setAuth(false); navigate('/login'); }}
          className="mt-6 flex items-center justify-center gap-3 w-full p-4 bg-[#141517] hover:bg-rose-500/10 hover:text-rose-500 border border-white/5 rounded-2xl transition-all font-black text-[10px] uppercase tracking-[0.2em]"
        >
          <LogOut size={16} /> Logout System
        </button>
      </aside>

      {/* --- MAIN SECTION --- */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* NAV */}
        <nav className="h-20 bg-[#08090a]/80 backdrop-blur-2xl border-b border-white/5 px-10 flex items-center justify-between z-10">
            <div className="relative w-[400px]">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" />
                <input placeholder="Search Campus Routes..." className="w-full bg-white/5 border border-white/5 rounded-2xl py-3.5 pl-12 pr-4 text-xs font-bold outline-none focus:border-emerald-500/30 transition-all placeholder:text-zinc-700" />
            </div>
            <div className="flex items-center gap-6">
                <div className="flex items-center gap-3 px-4 py-2 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
                    <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_10px_#10b981]" />
                    <span className="text-[10px] font-black tracking-widest text-emerald-500 uppercase">System Secure</span>
                </div>
                <div className="h-10 w-10 bg-white/5 rounded-2xl flex items-center justify-center text-zinc-400 hover:text-white transition-all cursor-pointer relative border border-white/5">
                    <Bell size={20} />
                    <div className="absolute top-2 right-2 h-2 w-2 bg-rose-500 rounded-full border-2 border-[#08090a]" />
                </div>
                <div className="flex items-center gap-3 ml-2 cursor-pointer">
                    <div className="text-right hidden sm:block">
                        <p className="text-[10px] font-black leading-none">Krishna Dhiman</p>
                        <p className="text-[8px] text-zinc-600 font-bold mt-1 uppercase">Admin Access</p>
                    </div>
                    <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-400 border border-white/10" />
                </div>
            </div>
        </nav>

        {/* MAP CONTENT */}
        <div className="flex-1 relative">
          <MapContainer center={[busData.lat, busData.lng]} zoom={15} zoomControl={false} className="h-full w-full">
            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
            <ChangeView center={[busData.lat, busData.lng]} />
            <Marker position={[busData.lat, busData.lng]} icon={busIcon} />
            <Marker position={[GEHU_STOP.lat, GEHU_STOP.lng]} 
                    icon={new L.Icon({ iconUrl: 'https://cdn-icons-png.flaticon.com/512/684/684908.png', iconSize: [40, 40] })} />
          </MapContainer>

          {/* FLOATING CARD */}
          <div className="absolute top-8 right-8 z-[1000] bg-[#0d0e10]/90 backdrop-blur-xl p-5 rounded-[24px] border border-white/10 flex items-center gap-4 shadow-2xl">
            <div className="h-12 w-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 border border-emerald-500/20">
                <MapPin size={24} />
            </div>
            <div>
              <p className="text-[9px] text-zinc-600 uppercase font-black tracking-widest">Active Destination</p>
              <p className="text-sm font-black text-white leading-tight">Graphic Era Hill University</p>
              <p className="text-[10px] text-emerald-500 font-bold mt-0.5">Campus Main Entrance</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

// --- AUTH PAGE ---
const AuthPage = ({ type, setAuth }) => {
    const navigate = useNavigate();
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#08090a] relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] bg-emerald-500/5 rounded-full blur-[120px] pointer-events-none" />
        <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="z-10 bg-[#0d0e10] p-12 rounded-[40px] border border-white/5 w-[440px] shadow-2xl text-center"
        >
          <div className="h-16 w-16 bg-emerald-500/10 rounded-[20px] flex items-center justify-center mx-auto mb-8 border border-emerald-500/20">
            <Bus className="text-emerald-500" size={32} />
          </div>
          <h2 className="text-3xl font-black mb-1 text-white tracking-tighter">TransitPulse</h2>
          <p className="text-zinc-500 mb-12 text-xs font-bold uppercase tracking-widest">Authorize Access to Fleet</p>
          <div className="space-y-4">
              <input className="w-full p-5 bg-white/5 border border-white/5 rounded-2xl text-white outline-none focus:border-emerald-500/40 transition-all font-bold text-sm placeholder:text-zinc-700 shadow-inner" placeholder="Operator Identity" />
              <input className="w-full p-5 bg-white/5 border border-white/5 rounded-2xl text-white outline-none focus:border-emerald-500/40 transition-all font-bold text-sm placeholder:text-zinc-700 shadow-inner" type="password" placeholder="Passphrase" />
          </div>
          <button 
            onClick={() => { setAuth(true); navigate('/dashboard'); }} 
            className="w-full p-5 mt-10 bg-emerald-500 hover:bg-emerald-400 text-[#08090a] font-black rounded-2xl transition-all shadow-lg shadow-emerald-500/20 uppercase tracking-[0.2em] text-[10px]"
          >
            Initiate System
          </button>
        </motion.div>
      </div>
    );
};

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<AuthPage type="login" setAuth={setIsAuthenticated} />} />
        <Route path="/dashboard" element={isAuthenticated ? <Dashboard setAuth={setIsAuthenticated} /> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}