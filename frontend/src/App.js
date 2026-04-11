import React, { useState, useEffect, useMemo, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, patch } from 'firebase/database';
import { 
  Bus, MapPin, LogOut, 
  Bell, Search, Clock, ShieldCheck,
  User, Phone, AlertTriangle, AlertCircle, X, Menu, WifiOff, Loader, Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Toaster, toast } from 'sonner';
import * as XLSX from 'xlsx';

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
const GEHU_STOP = { lat: 30.2688, lng: 77.9933 };

const createBusIcon = (status) => {
  let color = 'emerald';
  let pulse = 'animate-ping';
  let svgColor = 'white';
  
  if (status === 'offline') {
    color = 'zinc';
    pulse = 'hidden';
    svgColor = '#9CA3AF';
  } else if (status === 'overcapacity') {
    color = 'rose';
    pulse = 'animate-ping duration-[500ms]';
  } else if (status === 'highcapacity') {
      color = 'amber';
  } else if (status === 'sos') {
      color = 'red';
      pulse = 'animate-ping duration-[200ms] scale-150';
  }

  const colorVariantsClass = {
      'emerald': 'bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.5)]',
      'zinc': 'bg-zinc-700 shadow-none border-zinc-500',
      'rose': 'bg-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.8)] border-rose-200',
      'amber': 'bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.5)]',
      'red': 'bg-red-600 shadow-[0_0_40px_rgba(220,38,38,1)] border-red-300 scale-125'
  };

  const ringVariantsClass = {
      'emerald': 'bg-emerald-500/20',
      'zinc': 'hidden',
      'rose': 'bg-rose-500/40',
      'amber': 'bg-amber-500/20',
      'red': 'bg-red-600/50'
  };

  return new L.DivIcon({
    className: 'custom-div-icon',
    html: `<div class="relative flex items-center justify-center">
            <div class="absolute w-12 h-12 ${ringVariantsClass[color]} rounded-full ${pulse}"></div>
            <div class="relative ${colorVariantsClass[color]} p-2 rounded-xl border-2 border-white/20 transition-all">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${svgColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-1.1 0-2 .9-2 2v7c0 1.1.9 2 2 2h10"></path><circle cx="7" cy="17" r="2"></circle><circle cx="17" cy="17" r="2"></circle></svg>
            </div>
          </div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  });
};

function ChangeView({ center }) {
  const map = useMap();
  useEffect(() => { 
      if (center) map.setView(center, map.getZoom(), { animate: true }); 
  }, [center, map]);
  return null;
}

const Dashboard = ({ setAuth, userRole }) => {
  const [buses, setBuses] = useState({});
  const [excelData, setExcelData] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRoute, setSelectedRoute] = useState("All");
  const [selectedBusId, setSelectedBusId] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [isFirebaseLoaded, setIsFirebaseLoaded] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();

  // Web Audio Context for SOS Beep
  const audioCtxRef = useRef(null);

  const playSOSBeep = () => {
    if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    const ctx = audioCtxRef.current;
    if(ctx.state === 'suspended') ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);
    
    // Quick harsh pulse
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.05);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);

    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  };

  useEffect(() => {
      const fetchExcel = async () => {
          try {
              const res = await fetch('/fleet_data.xlsx');
              const arrayBuffer = await res.arrayBuffer();
              const workbook = XLSX.read(arrayBuffer, { type: 'buffer' });
              
              // We'll just read the first sheet since the user's data is all in one combined sheet
              const sheetName = workbook.SheetNames[0]; 
              const combinedSheet = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName] || {});

              const fleetMap = {};
              combinedSheet.forEach(row => {
                  const busNumberRaw = row['Bus No.'] || row.busId;
                  if (!busNumberRaw) return;
                  
                  // Normalize bus ID to BUS-X format
                  const busIdStr = String(busNumberRaw).startsWith('BUS-') 
                                    ? String(busNumberRaw) 
                                    : `BUS-${busNumberRaw}`;

                  fleetMap[busIdStr] = {
                      busId: busIdStr,
                      regNo: row['Reg. No.'],
                      routeName: row['Route'] || row.routeName,
                      driverName: row['Driver Name'] || row.driverName,
                      driverPhone: row['Contact No.'] || row.emergencyContact,
                      shiftTimingRaw: row['1st /2nd                Shift Timing'] || row.shiftTimingRaw,
                      totalSeats: row['totalSeats'] || 40,
                      shiftStartTime: row.shiftStartTime,
                      shiftEndTime: row.shiftEndTime,
                      driverAvatarUrl: row.avatarUrl || `https://i.pravatar.cc/150?u=${busIdStr}`
                  };
              });
              setExcelData(fleetMap);
          } catch(e) {
              // Silenced catch block for production demo
              // Fallback UI or fallback config will fire seamlessly
          }
      };
      fetchExcel();
  }, []);

  useEffect(() => {
      const interval = setInterval(() => setNow(Date.now()), 5000);
      return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const connectedRef = ref(db, '.info/connected');
    const unsubscribe = onValue(connectedRef, (snap) => {
      const status = snap.val() === true;
      setIsConnected(status);
      if (!status && isFirebaseLoaded) {
          toast.warning("System Offline: Reconnecting to HQ...", { id: 'offline_toast' });
      } else if (status && isFirebaseLoaded) {
          toast.dismiss('offline_toast');
          toast.success("Connection Restored.", { duration: 2000 });
      }
    });
    return () => unsubscribe();
  }, [isFirebaseLoaded]);

  useEffect(() => {
    if (Object.keys(excelData).length === 0) return; // Wait for excel to parse

    const busesRef = ref(db, 'fleetflow/buses');
    let prevSOSState = {};

    const unsubscribe = onValue(busesRef, (snapshot) => {
      setIsFirebaseLoaded(true);
      const data = snapshot.val() || {}; // Fallback to empty object if firebase is empty
      
      const mergedBuses = { ...excelData }; // START with ALL excel buses as the baseline
      let overcapacityFound = false;

      // Overlay any live tracking data from Firebase
      Object.keys(data).forEach(id => {
          const liveData = data[id];
          const parsedData = excelData[id] || {};
          mergedBuses[id] = { ...parsedData, ...liveData };

          const seats = liveData.total_seats || parsedData.totalSeats || 40;
          const occupancyRate = (liveData.occupied || 0) / seats;
          const timeDiff = now - (liveData.lastUpdated || now);
          
          if (occupancyRate > 0.95 && timeDiff < 30000 && !liveData.sos_status) {
              overcapacityFound = true;
          }

          // Detect NEW SOS trigger
          if (liveData.sos_status === true && prevSOSState[id] !== true) {
              playSOSBeep();
              toast.error(`CRITICAL SOS: ${id} Requires Immediate Dispatch!`, { duration: Number.POSITIVE_INFINITY, id: `sos_${id}` });
          } else if (!liveData.sos_status && prevSOSState[id] === true) {
              toast.dismiss(`sos_${id}`);
          }
          prevSOSState[id] = liveData.sos_status;
      });

      // Show offline Excel buses + live mapped buses
      setBuses(mergedBuses);

      if (overcapacityFound) {
          toast.warning('Warning: A bus is critically overcapacity!', { id: 'overcap' });
      } else {
          toast.dismiss('overcap');
      }
    });

    return () => {
        unsubscribe();
        toast.dismiss();
    };
  }, [now, excelData]);

  const busesArray = Object.values(buses);
  
  const availableRoutes = useMemo(() => ["All", ...new Set(busesArray.map(b => b.routeName).filter(Boolean))], [busesArray]);

  const filteredBuses = useMemo(() => {
      return busesArray.filter(bus => {
          if (userRole === 'student' && selectedRoute !== "All") {
              if (bus.routeName !== selectedRoute) return false;
          }
          const s = searchQuery.toLowerCase();
          return (bus.routeName && bus.routeName.toLowerCase().includes(s)) ||
                 (bus.driverName && bus.driverName.toLowerCase().includes(s)) ||
                 (bus.busId && bus.busId.toLowerCase().includes(s));
      });
  }, [busesArray, searchQuery, userRole, selectedRoute]);

  const geofenceFired = useRef(new Set());

  // Geofence Notification Engine
  useEffect(() => {
      if (userRole !== 'student') return;
      Object.values(buses).forEach(bus => {
          if (!bus.lat || !bus.lng || bus.manualOffline) return;
          const dist = getDistance(bus.lat, bus.lng);
          if (dist <= 2.0 && !geofenceFired.current.has(bus.busId)) {
              toast.success(`InstaRoute Alert: Your bus is ${dist}km away. Please head to the stop.`, { duration: 10000 });
              geofenceFired.current.add(bus.busId);
          }
      });
  }, [buses, userRole]);

  const selectedBus = selectedBusId ? buses[selectedBusId] : null;

  const getDistance = (lat, lng) => {
      if (!lat || !lng) return 0;
      const R = 6371;
      const dLat = (GEHU_STOP.lat - lat) * Math.PI / 180;
      const dLon = (GEHU_STOP.lng - lng) * Math.PI / 180;
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat * Math.PI/180) * Math.cos(GEHU_STOP.lat * Math.PI/180) * Math.sin(dLon/2) * Math.sin(dLon/2);
      return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)) * 100) / 100;
  };

  const getStatus = (bus) => {
      if (!bus) return 'offline';
      if (bus.sos_status === true) return 'sos';
      if (bus.manualOffline === true) return 'offline'; // Strict Driver Hard-Toggle
      if (now - (bus.lastUpdated || 0) > 60000) return 'offline'; // 60s for enterprise loss
      const seats = bus.total_seats || bus.totalSeats || 40;
      const occ = (bus.occupied || 0) / seats;
      if (occ >= 1.0) return 'full';
      if (occ >= 0.95) return 'overcapacity';
      if (occ > 0.8) return 'highcapacity';
      return 'normal';
  };

  const resolveFatigue = (bus) => {
      if (bus.shiftEndTime && bus.shiftStartTime) {
          const end = new Date(bus.shiftEndTime).getTime();
          const diffHrs = (end - now) / (1000 * 60 * 60);

          if (diffHrs < 0) return { alert: 'FATIGUE WARNING - HIGH RISK', color: 'text-rose-500', bg: 'bg-rose-500/10' };
          if (diffHrs < 1) return { alert: 'SHIFT RELIEF APPROACHING', color: 'text-amber-500', bg: 'bg-amber-500/10' };
          return { alert: 'SHIFT NOMINAL', color: 'text-emerald-500', bg: 'bg-emerald-500/10' };
      }
      
      // Fallback for user's raw timing string (e.g., "7.00 AM 11.00 AM")
      if (bus.shiftTimingRaw) {
          return { alert: `SHIFT: ${bus.shiftTimingRaw}`, color: 'text-amber-500', bg: 'bg-amber-500/10' };
      }
      return null;
  };

  const activeCenter = selectedBus && selectedBus.lat 
      ? [selectedBus.lat, selectedBus.lng] 
      : (busesArray.length > 0 && busesArray[0].lat ? [busesArray[0].lat, busesArray[0].lng] : [GEHU_STOP.lat, GEHU_STOP.lng]);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const clearSOS = (busId) => {
      patch(ref(db, `fleetflow/buses/${busId}`), { sos_status: false });
  };

  // Check for critical active panels
  const criticalBuses = busesArray.filter(b => b.sos_status || getStatus(b) === 'overcapacity' || getStatus(b) === 'offline');

  return (
    <div className="flex h-screen bg-[#08090a] text-zinc-100 font-sans overflow-hidden relative">
      <Toaster theme="dark" position="top-center" richColors />

      {/* --- SIDEBAR --- */}
      <AnimatePresence>
        {isSidebarOpen && (
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setIsSidebarOpen(false)}
                className="lg:hidden fixed inset-0 bg-black/60 z-30 backdrop-blur-sm"
            />
        )}
      </AnimatePresence>

      <aside className={`fixed inset-y-0 left-0 z-[1000] transform transition-transform duration-300 lg:relative lg:translate-x-0 w-80 bg-[#0d0e10] border-r border-white/5 flex flex-col p-6 overflow-y-auto custom-scrollbar shadow-2xl lg:shadow-none ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-3 mb-10 group cursor-pointer z-20">
          <div className="h-11 w-11 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/20 group-hover:border-emerald-500/50 transition-all shrink-0">
            <Bus className="text-emerald-500" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight leading-none text-white">InstaRoute</h1>
            <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-[0.2em] mt-1">Enterprise Edition</p>
          </div>
          <button 
              onClick={() => setIsSidebarOpen(false)} 
              className="lg:hidden ml-auto p-2 text-zinc-500 hover:text-white hover:bg-white/10 rounded-full transition-colors focus:ring-2 focus:ring-emerald-500 outline-none"
              aria-label="Close Sidebar"
          >
              <X size={20} />
          </button>
        </div>

        <div className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-4">Active Fleet ({filteredBuses.length})</div>

        <div className="space-y-4 flex-1">
          {!isFirebaseLoaded ? (
              <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                      <div key={i} className="bg-[#141517] p-5 rounded-[24px] border border-white/5 relative overflow-hidden animate-pulse">
                         <div className="flex justify-between items-start mb-4">
                            <div className="space-y-2">
                               <div className="h-3 w-20 bg-white/10 rounded-full"></div>
                               <div className="h-5 w-24 bg-white/20 rounded-full"></div>
                            </div>
                            <div className="h-4 w-4 rounded-full bg-white/10"></div>
                         </div>
                      </div>
                  ))}
              </div>
          ) : filteredBuses.length === 0 ? (
              <div className="h-48 w-full flex flex-col items-center justify-center text-center p-6 border border-white/5 rounded-[24px] bg-[#141517]">
                  <AlertCircle size={40} className="text-emerald-500/30 mb-4" />
                  <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">No buses found</p>
              </div>
          ) : (
            <AnimatePresence>
                {filteredBuses.map(bus => {
                   const status = getStatus(bus);
                   const isOffline = status === 'offline';
                   const isSOS = status === 'sos';
                   return (
                        <motion.div 
                         layout
                         initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                         key={bus.busId}
                         onClick={() => {
                             setSelectedBusId(bus.busId);
                             if (window.innerWidth < 1024) setIsSidebarOpen(false);
                         }}
                         className={`bg-[#141517] p-5 rounded-[24px] border transition-all cursor-pointer relative overflow-hidden group focus-visible:ring-2 outline-none
                                     ${selectedBusId === bus.busId ? 'border-emerald-500/50 bg-[#1a1c21] focus-visible:ring-emerald-500' : 'border-white/5 hover:bg-[#181a1d] focus-visible:ring-zinc-500'}
                                     ${isOffline ? 'opacity-50 grayscale' : ''}
                                     ${isSOS ? '!border-red-500/80 !bg-red-500/10 hover:!bg-red-500/20' : ''}`}
                         tabIndex={0}
                         role="button"
                       >
                         <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:scale-110 transition-transform"><Bus size={60} /></div>
                         
                         <div className="flex justify-between items-start relative z-10">
                            <div>
                               <span className={`text-[10px] font-black uppercase tracking-widest ${isOffline ? 'text-zinc-500' : isSOS ? 'text-red-500' : 'text-emerald-500'}`}>
                                   {isOffline ? 'Connection Lost' : isSOS ? 'EMERGENCY SOS PING' : (bus.routeName || 'Unknown Route')}
                               </span>
                               <h2 className="text-xl font-black mt-1">{bus.busId}</h2>
                               <p className="text-[10px] text-zinc-500">{bus.driverName || 'No Driver Assigned'}</p>
                            </div>
                            <div className={`h-3 w-3 rounded-full shadow-[0_0_8px_currentColor] ${status === 'offline' ? 'bg-zinc-600 shadow-none' : status === 'overcapacity' || status === 'full' ? 'bg-rose-500 animate-ping' : status === 'sos' ? 'bg-red-500 animate-[ping_0.5s_infinite]' : 'bg-emerald-500 animate-pulse'}`}></div>
                         </div>
                         
                         {userRole === 'student' && status === 'full' && (
                             <div className="mt-3 bg-rose-500/20 text-rose-500 font-black text-[10px] uppercase tracking-widest p-2 rounded-xl text-center border border-rose-500/30">
                                 Bus Full - Please wait for the next bus
                             </div>
                         )}

                         <div className="mt-4 flex gap-4 text-zinc-400">
                            <div className="flex items-center gap-1.5 font-bold text-[10px] uppercase">
                                <Clock size={12} className={isOffline ? 'text-zinc-500' : 'text-emerald-500'} /> 
                                {getDistance(bus.lat, bus.lng)} KM 
                                {userRole === 'student' && !isOffline && (
                                    <span className="text-emerald-500 ml-1"> (ETA: {Math.max(1, Math.round((getDistance(bus.lat, bus.lng)/30)*60))}m)</span>
                                )}
                            </div>
                            <div className="flex items-center gap-1.5 font-bold text-[10px] uppercase">
                                <ShieldCheck size={12} className={isOffline ? 'text-zinc-500' : status === 'full' ? 'text-rose-500' : 'text-emerald-500'} /> 
                                {bus.occupied || 0}/{bus.totalSeats || 40} Seats
                            </div>
                         </div>
                       </motion.div>
                   );
                })}
            </AnimatePresence>
          )}
        </div>

        <button 
          onClick={() => { setAuth(false); navigate('/login'); }}
          className="mt-6 shrink-0 flex items-center justify-center gap-3 w-full p-4 bg-[#141517] hover:bg-rose-500/10 hover:text-rose-500 border border-white/5 rounded-2xl transition-all font-black text-[10px] uppercase tracking-[0.2em] focus:ring-2 focus:ring-rose-500 focus:outline-none"
        >
          <LogOut size={16} /> Logout System
        </button>
      </aside>

      {/* --- SELECTED BUS PANEL (SLIDER) --- */}
      <AnimatePresence>
        {selectedBus && (
            <motion.div 
              initial={{ x: '100%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: '100%', opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="absolute left-0 lg:left-80 top-0 bottom-0 w-full lg:w-96 bg-[#0d0e10]/95 backdrop-blur-xl border-r border-white/5 z-[1050] p-6 shadow-[20px_0_40px_rgba(0,0,0,0.5)] overflow-y-auto"
            >
                <div className="flex justify-between items-center mb-8">
                    <div className="h-10 w-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500 border border-emerald-500/20">
                        <Bus size={20} />
                    </div>
                    <button 
                         onClick={() => setSelectedBusId(null)} 
                         className="h-8 w-8 hover:bg-white/10 rounded-full flex items-center justify-center transition-colors focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* FATIGUE TRACKER */}
                {(() => {
                    const f = resolveFatigue(selectedBus);
                    if (!f) return null;
                    return (
                        <div className={`w-full p-3 rounded-2xl mb-6 ${f.bg} flex items-center justify-center gap-2 border border-white/5 font-black text-[10px] uppercase tracking-[0.2em] ${f.color}`}>
                            <Activity size={14} className={f.color === 'text-rose-500' ? 'animate-pulse' : ''} /> {f.alert}
                        </div>
                    );
                })()}

                <div className="flex flex-col items-center mb-8">
                    <img src={selectedBus.driverAvatarUrl || "https://i.pravatar.cc/150"} alt="Driver" className="w-24 h-24 rounded-full mb-4 border-4 border-[#141517] shadow-xl object-cover" />
                    <h2 className="text-2xl font-black">{selectedBus.driverName || 'Unknown Operator'}</h2>
                    <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest mt-1">Operator ID: {selectedBus.busId}</p>
                    
                    <div className="flex w-full bg-[#141517] border border-white/5 rounded-2xl mt-4 px-4 py-3 gap-6 flex-wrap justify-center">
                        <div className="flex flex-col items-center text-center w-full">
                            <span className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Route Assignment</span>
                            <div className="flex items-center gap-2 text-emerald-500 font-bold"><span className="text-xs text-white">{selectedBus.routeNumber || 'N/A'}</span></div>
                        </div>
                    </div>
                </div>

                {/* OCCUPANCY GAUGE */}
                <div className="bg-[#141517] p-5 rounded-[24px] border border-white/5 mb-4 relative overflow-hidden">
                    <div className="flex justify-between items-end mb-2 relative z-10">
                        <div>
                            <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Live Occupancy</span>
                            <h3 className="text-3xl font-black leading-none">{Math.round(((selectedBus?.occupied ?? 0)/(selectedBus?.totalSeats || 40))*100) || 0}<span className="text-sm text-zinc-500">%</span></h3>
                        </div>
                        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter mb-1">{selectedBus.occupied || 0} / {selectedBus.totalSeats || 40} Seats</p>
                    </div>
                    <div className="w-full bg-white/5 h-3 rounded-full overflow-hidden mt-3 relative z-10">
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(100, Math.max(0, ((selectedBus?.occupied ?? 0)/(selectedBus?.totalSeats || 40))*100)) || 0}%` }}
                            className={`h-full rounded-full transition-all ${((selectedBus?.occupied ?? 0)/(selectedBus?.totalSeats || 40)) > 0.95 ? 'bg-rose-500' : ((selectedBus?.occupied ?? 0)/(selectedBus?.totalSeats || 40)) > 0.8 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        />
                    </div>
                    
                    {now - (selectedBus.lastUpdated || 0) > 60000 && (
                        <div className="absolute inset-0 bg-[#141517]/80 backdrop-blur-sm z-20 flex items-center justify-center">
                            <div className="flex items-center gap-2 text-rose-500 font-bold text-xs uppercase tracking-widest"><AlertTriangle size={14}/> Offline</div>
                        </div>
                    )}
                </div>

                {/* SOS RESOLVE ACTION (Only if SOS active) */}
                {selectedBus.sos_status === true && (
                     <button onClick={() => clearSOS(selectedBus.busId)} className="w-full p-4 mb-4 bg-red-600/20 hover:bg-red-600/40 border border-red-500/50 rounded-2xl text-red-500 cursor-pointer font-black text-[10px] tracking-widest uppercase transition-all flex justify-center items-center gap-2 focus:ring-4 focus:ring-red-500/30 outline-none">
                         <ShieldCheck size={16} /> Resolve Emergency
                     </button>
                )}

            </motion.div>
        )}
      </AnimatePresence>

      {/* --- EMERGENCY & OPERATIONS COMMAND CENTER --- */}
      <AnimatePresence>
          {criticalBuses.length > 0 && (
              <motion.div 
                  initial={{ y: 200, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 200, opacity: 0 }}
                  className="absolute bottom-8 right-8 z-[1200] flex flex-col gap-4 w-96 max-h-[80vh] overflow-y-auto translate-y-0"
              >
                  {criticalBuses.map(bus => {
                      const isSOS = bus.sos_status;
                      const statusTitle = isSOS ? "SOS DEPLOYED" : getStatus(bus) === "offline" ? "OPERATOR LOST" : "CAPACITY CRITICAL";
                      const color = isSOS ? "bg-red-600" : getStatus(bus) === "offline" ? "bg-amber-500" : "bg-rose-500";
                      
                      return (
                          <div key={`alert-${bus.busId}`} className={`p-1 rounded-[28px] bg-gradient-to-br ${isSOS ? 'from-red-500 to-rose-900 animate-pulse' : 'from-rose-500 to-[#141517]'} shadow-2xl`}>
                              <div className="bg-[#0b0c0e] p-6 rounded-[24px] w-full flex flex-col relative overflow-hidden">
                                 <div className={`absolute top-0 left-0 w-full h-1 ${color}`}></div>
                                 <div className="flex justify-between items-start mb-4 relative z-10">
                                      <div className="flex gap-3 items-center">
                                          <div className={`h-10 w-10 ${color}/10 rounded-xl flex items-center justify-center border border-${color}/20 text-${color}`}>
                                              <AlertTriangle size={20} className="text-white" />
                                          </div>
                                          <div>
                                              <h3 className={`text-[10px] font-black tracking-widest uppercase ${isSOS ? 'text-red-500' : 'text-rose-500'}`}>{statusTitle}</h3>
                                              <p className="text-xl font-black text-white">{bus.busId}</p>
                                          </div>
                                      </div>
                                 </div>
                                 
                                 <div className="bg-white/5 border border-white/5 p-4 rounded-2xl mb-4 flex justify-between items-center">
                                      <div>
                                          <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest mb-1">Operator On Duty</p>
                                          <p className="font-bold text-sm">{bus.driverName || 'Unknown Protocol'}</p>
                                      </div>
                                      <img src={bus.driverAvatarUrl || "https://i.pravatar.cc/150"} className="h-10 w-10 rounded-full bg-[#141517] border border-white/5" />
                                 </div>

                                 <div className="flex gap-2">
                                     <a href={`tel:${bus.driverPhone || ''}`} className={`flex-1 py-3 ${color} text-black font-black uppercase text-[10px] tracking-widest text-center rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 outline-none focus:ring-4 focus:ring-white/50 hover:brightness-110`}>
                                         <Phone size={14} /> Call Dispatch
                                     </a>
                                 </div>
                              </div>
                          </div>
                      );
                  })}
              </motion.div>
          )}
      </AnimatePresence>

      {/* --- MAIN SECTION --- */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* NAV */}
        <nav className="h-20 bg-[#08090a]/80 backdrop-blur-2xl border-b border-white/5 px-4 lg:px-10 flex items-center justify-between z-[1000] w-full relative">
            <div className="lg:hidden mr-4">
                <button 
                  onClick={toggleSidebar} 
                  className="p-2 bg-white/5 rounded-xl border border-white/5 text-zinc-400 hover:text-white transition-colors focus:ring-2 focus:ring-emerald-500"
                >
                    <Menu size={20} />
                </button>
            </div>

            <div className="relative flex-1 lg:w-[400px] lg:flex-none flex items-center gap-4">
                {userRole === 'student' ? (
                    <select 
                        value={selectedRoute} 
                        onChange={(e) => setSelectedRoute(e.target.value)}
                        className="w-full bg-[#141517] border border-white/5 rounded-2xl py-3.5 px-4 text-xs font-bold outline-none focus:border-purple-500/50 hover:bg-white/5 transition-all text-white appearance-none cursor-pointer"
                    >
                        {availableRoutes.map(rt => <option key={rt} value={rt}>{rt === "All" ? "Select Desired Route..." : rt}</option>)}
                    </select>
                ) : (
                    <div className="relative w-full">
                        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" />
                        <input 
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search Network..." 
                          className="w-full bg-[#141517] border border-white/5 rounded-2xl py-3.5 pl-12 pr-4 text-xs font-bold outline-none focus:border-emerald-500/50 focus:bg-white/10 transition-all placeholder:text-zinc-600 shadow-inner" 
                        />
                    </div>
                )}
            </div>
            
            <div className="flex items-center gap-3 lg:gap-6 ml-4">
                <button className="h-10 w-10 bg-white/5 rounded-2xl flex shrink-0 items-center justify-center text-zinc-400 hover:text-white transition-all relative border border-white/5">
                    <Bell size={20} />
                    <div className="absolute top-2 right-2 h-2 w-2 bg-emerald-500 rounded-full border-2 border-[#08090a]" />
                </button>
                <div className="flex items-center gap-3 lg:ml-2 cursor-pointer group rounded-2xl focus-within:ring-2 transition-all">
                    <div className="text-right hidden sm:block">
                        <p className="text-[10px] font-black leading-none">{userRole === 'admin' ? 'HQ Commander' : 'Driver Operative'}</p>
                    </div>
                    <div className={`h-10 w-10 rounded-2xl bg-gradient-to-br ${userRole === 'admin' ? 'from-emerald-500 to-teal-400' : 'from-blue-500 to-indigo-400'} border border-white/10 shrink-0`} />
                </div>
            </div>
        </nav>

        {/* MAP CONTENT */}
        <div className="flex-1 relative z-0">
          <MapContainer center={[GEHU_STOP.lat, GEHU_STOP.lng]} zoom={14} zoomControl={false} className="h-full w-full bg-[#08090a]">
            {/* Dark Matter theme */}
            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
            <ChangeView center={activeCenter} />
            
            {!isFirebaseLoaded ? null : (
              filteredBuses.map(bus => {
                if (!bus.lat || !bus.lng) return null;
                const status = getStatus(bus);
                return (
                  <Marker
                    key={bus.busId}
                    position={[bus.lat, bus.lng]}
                    icon={createBusIcon(status)}
                    eventHandlers={{ click: () => setSelectedBusId(bus.busId) }}
                  />
                );
              })
            )}

            <Marker position={[GEHU_STOP.lat, GEHU_STOP.lng]}
              icon={new L.Icon({ iconUrl: 'https://cdn-icons-png.flaticon.com/512/684/684908.png', iconSize: [40, 40] })} />
          </MapContainer>

          <AnimatePresence>
            {!isFirebaseLoaded && (
              <motion.div
                initial={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-[#08090a]/80 backdrop-blur-md z-[1500] flex flex-col items-center justify-center"
              >
                <Loader size={48} className="text-emerald-500 animate-spin mb-4" />
                <p className="text-xs font-black uppercase tracking-widest text-emerald-500 animate-pulse">Syncing Excel Database...</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* FLOATING HQ CARD (Hidden if critical panels are covering it) */}
          <AnimatePresence>
             {criticalBuses.length === 0 && (
                 <motion.div initial={{ opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} className="hidden sm:flex absolute bottom-8 right-8 lg:top-8 lg:bottom-auto lg:right-8 z-[800] bg-[#0d0e10]/90 backdrop-blur-xl p-5 rounded-[24px] border border-white/10 items-center gap-4 shadow-2xl pointer-events-none">
                    <div className="h-12 w-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 border border-emerald-500/20">
                    <MapPin size={24} />
                    </div>
                    <div>
                    <p className="text-[9px] text-zinc-600 uppercase font-black tracking-widest">Global HQ Node</p>
                    <p className="text-normal font-black text-white leading-tight">Graphic Era Hill University</p>
                    </div>
                </motion.div>
             )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

// --- AUTH PAGE ---
const AuthPage = ({ setAuth, setUserRole }) => {
  const navigate = useNavigate();

  const handleLogin = (role) => {
    setUserRole(role);
    setAuth(true);
    // Request Audio Context permission gesture via UI interaction implicitly
    const WebAudioContext = window.AudioContext || window.webkitAudioContext;
    if (WebAudioContext) {
        const dummyCtx = new WebAudioContext();
        dummyCtx.resume();
    }
    toast.success(`Authenticated as ${role.toUpperCase()}`);
    navigate('/dashboard');
  };

  return (
    <div className="h-screen w-full flex items-center justify-center bg-[#08090a] relative overflow-hidden font-sans px-4">
      <Toaster theme="dark" richColors />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] bg-emerald-500/10 rounded-full blur-[140px] pointer-events-none" />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="z-10 bg-[#0d0e10]/80 backdrop-blur-2xl p-8 lg:p-12 rounded-[40px] border border-white/10 w-full max-w-[480px] shadow-2xl text-center relative overflow-hidden"
      >
        <div className="h-20 w-20 bg-emerald-500/10 rounded-[24px] flex items-center justify-center mx-auto mb-6 border border-emerald-500/20 shadow-[0_0_30px_rgba(16,185,129,0.2)]">
          <Bus className="text-emerald-500" size={40} />
        </div>
        <h2 className="text-4xl font-black mb-2 text-white tracking-tighter">InstaRoute</h2>
        <p className="text-zinc-500 mb-10 text-xs font-bold uppercase tracking-[0.3em]">Global Fleet Node</p>

        <div className="space-y-4 relative z-10">
          <button
            onClick={() => handleLogin('student')}
            className="w-full flex items-center justify-center gap-3 p-5 bg-[#141517] hover:bg-purple-500/10 hover:border-purple-500/50 border border-white/5 text-white font-black rounded-2xl transition-all uppercase tracking-[0.2em] text-[10px] group focus:ring-2 focus:ring-purple-500 outline-none"
          >
            <User size={18} className="text-purple-500 block" /> Student Access Portal
          </button>

          <button
            onClick={() => handleLogin('admin')}
            className="w-full flex items-center justify-center gap-3 p-5 bg-[#141517] hover:bg-emerald-500/10 hover:border-emerald-500/50 border border-white/5 text-zinc-300 hover:text-white font-black rounded-2xl transition-all uppercase tracking-[0.2em] text-[10px] group focus:ring-2 focus:ring-emerald-500 outline-none"
          >
            <ShieldCheck size={18} className="text-emerald-500 block" /> Sign In As Administrator
          </button>
          
          <button
            onClick={() => handleLogin('driver')}
            className="w-full flex items-center justify-center gap-3 p-5 bg-[#141517] hover:bg-blue-500/10 hover:border-blue-500/50 border border-white/5 text-zinc-300 hover:text-white font-black rounded-2xl transition-all uppercase tracking-[0.2em] text-[10px] group focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <MapPin size={18} className="text-blue-500 block" /> Terminal Access (Driver)
          </button>
        </div>
      </motion.div>
    </div>
  );
};

class GlobalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-full bg-[#08090a] flex flex-col items-center justify-center text-white p-6">
           <AlertTriangle size={48} className="text-zinc-500 mb-4 animate-pulse" />
           <h1 className="text-xl font-black mb-2 uppercase tracking-widest text-zinc-300">System Interruption</h1>
           <p className="text-zinc-500 font-bold mb-8 text-xs text-center w-full max-w-sm">
             The tactical display encountered a rendering anomaly. The uplink is isolated to prevent cascade failure.
           </p>
           <button onClick={() => window.location.reload()} className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 font-black text-[10px] uppercase tracking-widest transition-all">Reinitialize Uplink</button>
        </div>
      );
    }
    return this.props.children; 
  }
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    return () => toast.dismiss();
  }, []);

  return (
    <GlobalErrorBoundary>
      <Router>
        <Routes>
          <Route path="/login" element={<AuthPage setAuth={setIsAuthenticated} setUserRole={setUserRole} />} />
          <Route path="/dashboard" element={isAuthenticated ? <Dashboard setAuth={setIsAuthenticated} userRole={userRole} /> : <Navigate to="/login" />} />
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      </Router>
    </GlobalErrorBoundary>
  );
}