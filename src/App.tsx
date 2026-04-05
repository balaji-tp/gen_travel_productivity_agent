/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Home, MapPin, Wallet, History, Sparkles, Map, Folder, 
  Play, Square, Plus, Trash2, Share2, Download, ChevronRight, 
  Clock, Navigation, Activity, Info, X, Check, AlertCircle,
  Calendar, Users, Briefcase, Heart, Camera, Coffee, ShoppingBag, 
  Palmtree, MapPinned, Tent, Utensils, Plane, Train, Bus, Car,
  CheckCircle2, AlertTriangle, RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { Trip, TripPlan, GPSPoint, Expense } from './types';
import { calculateDistance, getTransportType, formatDuration } from './utils';

// --- INITIALIZATION ---
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const STORAGE_TRIPS = "travex_trips";
const STORAGE_PLANS = "travex_plans";

type Screen = 'home' | 'logger' | 'expense' | 'history' | 'summary' | 'planner' | 'myplans';

export default function App() {
  const [activeScreen, setActiveScreen] = useState<Screen>('home');
  const [trips, setTrips] = useState<Trip[]>([]);
  const [plans, setPlans] = useState<TripPlan[]>([]);
  const [currentTrip, setCurrentTrip] = useState<Trip | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [timer, setTimer] = useState(0);
  const [lastPos, setLastPos] = useState<GPSPoint | null>(null);
  const [speed, setSpeed] = useState(0);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // --- PERSISTENCE ---
  useEffect(() => {
    const savedTrips = localStorage.getItem(STORAGE_TRIPS);
    const savedPlans = localStorage.getItem(STORAGE_PLANS);
    if (savedTrips) setTrips(JSON.parse(savedTrips));
    if (savedPlans) setPlans(JSON.parse(savedPlans));
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_TRIPS, JSON.stringify(trips));
  }, [trips]);

  useEffect(() => {
    localStorage.setItem(STORAGE_PLANS, JSON.stringify(plans));
  }, [plans]);

  // --- TOAST ---
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // --- TRACKING LOGIC ---
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const gpsRef = useRef<NodeJS.Timeout | null>(null);

  const startTrip = () => {
    const newTrip: Trip = {
      id: Math.random().toString(36).substring(2, 11),
      startTime: Date.now(),
      duration: 0,
      distance: 0,
      gpsPoints: [],
      expenses: [],
      notes: "",
      transportType: "Walking"
    };
    setCurrentTrip(newTrip);
    setIsTracking(true);
    setTimer(0);
    showToast("Trip started!", "success");

    // Start Timer
    timerRef.current = setInterval(() => {
      setTimer(prev => prev + 1);
    }, 1000);

    // Start GPS Tracking
    trackLocation();
    gpsRef.current = setInterval(trackLocation, 10000);
  };

  const trackLocation = () => {
    if (!navigator.geolocation) {
      simulateLocation();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newPoint: GPSPoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          timestamp: Date.now()
        };
        updateTripLocation(newPoint);
      },
      () => {
        simulateLocation();
      },
      { enableHighAccuracy: true }
    );
  };

  const simulateLocation = () => {
    // Fallback simulation for testing
    const baseLat = lastPos?.lat || 12.9716;
    const baseLng = lastPos?.lng || 77.5946;
    const newPoint: GPSPoint = {
      lat: baseLat + (Math.random() - 0.5) * 0.001,
      lng: baseLng + (Math.random() - 0.5) * 0.001,
      timestamp: Date.now()
    };
    updateTripLocation(newPoint);
  };

  const updateTripLocation = (point: GPSPoint) => {
    setCurrentTrip(prev => {
      if (!prev) return null;
      let newDistance = prev.distance;
      let newSpeed = 0;

      if (prev.gpsPoints.length > 0) {
        const last = prev.gpsPoints[prev.gpsPoints.length - 1];
        const d = calculateDistance(last, point);
        newDistance += d;
        
        // Calculate speed (km/h)
        const timeDiff = (point.timestamp - last.timestamp) / 3600000; // hours
        if (timeDiff > 0) {
          newSpeed = d / timeDiff;
          setSpeed(newSpeed);
        }
      }

      const transport = getTransportType(newSpeed);
      
      return {
        ...prev,
        distance: newDistance,
        gpsPoints: [...prev.gpsPoints, point],
        transportType: transport.type
      };
    });
    setLastPos(point);
  };

  const stopTrip = () => {
    if (!currentTrip) return;
    
    const finalTrip = {
      ...currentTrip,
      endTime: Date.now(),
      duration: Math.floor(timer / 60)
    };
    
    setTrips(prev => [finalTrip, ...prev]);
    setCurrentTrip(null);
    setIsTracking(false);
    if (timerRef.current) clearInterval(timerRef.current);
    if (gpsRef.current) clearInterval(gpsRef.current);
    showToast("Trip stopped and saved!", "info");
    setActiveScreen('history');
  };

  // --- NAVIGATION ---
  const navItems = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'logger', icon: MapPin, label: 'Logger' },
    { id: 'expense', icon: Wallet, label: 'Expense' },
    { id: 'history', icon: History, label: 'History' },
    { id: 'summary', icon: Sparkles, label: 'Summary' },
    { id: 'planner', icon: Map, label: 'Planner' },
    { id: 'myplans', icon: Folder, label: 'My Plans' },
  ];

  return (
    <div className="flex flex-col min-h-screen max-w-[430px] mx-auto bg-bg relative overflow-hidden">
      {/* Header */}
      <header className="p-4 bg-white border-b border-slate-100 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-teal rounded-full flex items-center justify-center text-white">
            <Navigation size={18} fill="currentColor" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-black tracking-tighter leading-none">Travex</span>
            <span className="text-[8px] font-bold text-slate-400 tracking-widest uppercase">Travel Planner</span>
          </div>
        </div>
        <button 
          onClick={() => setActiveScreen('planner')}
          className="bg-teal text-white text-[10px] font-black px-4 py-2 rounded-full shadow-lg shadow-teal/20"
        >
          START PLANNING
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-24">
        <AnimatePresence mode="wait">
          {activeScreen === 'home' && <HomeScreen key="home" startTrip={startTrip} isTracking={isTracking} plansCount={plans.length} setActiveScreen={setActiveScreen} />}
          {activeScreen === 'logger' && <LoggerScreen key="logger" currentTrip={currentTrip} isTracking={isTracking} startTrip={startTrip} stopTrip={stopTrip} timer={timer} speed={speed} lastPos={lastPos} />}
          {activeScreen === 'expense' && <ExpenseScreen key="expense" currentTrip={currentTrip} setCurrentTrip={setCurrentTrip} showToast={showToast} />}
          {activeScreen === 'history' && <HistoryScreen key="history" trips={trips} setTrips={setTrips} showToast={showToast} />}
          {activeScreen === 'summary' && <SummaryScreen key="summary" trips={trips} setTrips={setTrips} showToast={showToast} />}
          {activeScreen === 'planner' && <PlannerScreen key="planner" setPlans={setPlans} showToast={showToast} setActiveScreen={setActiveScreen} />}
          {activeScreen === 'myplans' && <MyPlansScreen key="myplans" plans={plans} setPlans={setPlans} showToast={showToast} />}
        </AnimatePresence>
      </main>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className={`fixed bottom-24 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full glass flex items-center gap-2 z-50 shadow-xl ${
              toast.type === 'success' ? 'text-teal' : toast.type === 'error' ? 'text-red-500' : 'text-purple'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle2 size={16} /> : toast.type === 'error' ? <AlertCircle size={16} /> : <Info size={16} />}
            <span className="text-sm font-medium">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-white/80 backdrop-blur-lg border-t border-slate-100 px-2 py-3 flex justify-between items-center z-40">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveScreen(item.id as Screen)}
            className={`flex flex-col items-center gap-1 transition-all ${
              activeScreen === item.id ? 'text-teal scale-110' : 'text-slate-400'
            }`}
          >
            <item.icon size={20} strokeWidth={activeScreen === item.id ? 2.5 : 1.5} />
            <span className="text-[8px] uppercase font-bold tracking-tighter">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

// --- SUB-COMPONENTS ---

function HomeScreen({ startTrip, isTracking, plansCount, setActiveScreen }: { startTrip: () => void; isTracking: boolean; plansCount: number; setActiveScreen: (s: Screen) => void; key?: string }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      {/* Hero Section */}
      <div className="relative h-64 overflow-hidden">
        <img 
          src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1000" 
          alt="Mountains" 
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-black/30 flex items-end p-6">
          <h2 className="text-3xl font-black text-white tracking-tighter leading-tight max-w-[200px]">
            Where to next, explorer?
          </h2>
        </div>
      </div>

      <div className="px-4 space-y-6">
        <div className="space-y-4">
          {/* Logger Module Card */}
          <div 
            onClick={() => setActiveScreen('logger')}
            className="glass p-6 rounded-[32px] border-slate-100 hover:border-teal/20 transition-all cursor-pointer group relative overflow-hidden"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-teal/10 flex items-center justify-center text-teal">
                <Navigation size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold">Travel Logger</h3>
                <p className="text-xs text-slate-400">Live GPS & Distance Tracking</p>
              </div>
            </div>
            <div className="flex justify-between items-end">
              <div className="space-y-1">
                <p className="text-[10px] text-slate-400 font-bold uppercase">Status</p>
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${isTracking ? 'bg-teal animate-blink' : 'bg-slate-200'}`} />
                  <span className="text-xs font-bold">{isTracking ? 'Active Tracking' : 'Idle'}</span>
                </div>
              </div>
              {!isTracking ? (
                <button 
                  onClick={(e) => { e.stopPropagation(); startTrip(); setActiveScreen('logger'); }}
                  className="bg-teal text-white font-black px-6 py-2 rounded-xl text-xs shadow-lg shadow-teal/20"
                >
                  START TRIP
                </button>
              ) : (
                <div className="text-teal text-xs font-black">VIEW TRIP <ChevronRight size={14} className="inline" /></div>
              )}
            </div>
          </div>

          {/* Planner Module Card */}
          <div 
            onClick={() => setActiveScreen('planner')}
            className="glass p-6 rounded-[32px] border-slate-100 hover:border-purple/20 transition-all cursor-pointer group relative overflow-hidden"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-purple/10 flex items-center justify-center text-purple">
                <Map size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold">Travel Planner</h3>
                <p className="text-xs text-slate-400">AI-Powered Itineraries</p>
              </div>
            </div>
            <div className="flex justify-between items-end">
              <div className="space-y-1">
                <p className="text-[10px] text-slate-400 font-bold uppercase">Saved Plans</p>
                <div className="flex items-center gap-2">
                  <Folder size={14} className="text-purple" />
                  <span className="text-xs font-bold">{plansCount} Plans</span>
                </div>
              </div>
              <button 
                onClick={(e) => { e.stopPropagation(); setActiveScreen('planner'); }}
                className="bg-purple text-white font-black px-6 py-2 rounded-xl text-xs shadow-lg shadow-purple/20"
              >
                PLAN TRIP
              </button>
            </div>
          </div>
        </div>

        <div className="glass p-6 rounded-[32px] border-slate-100 bg-slate-50/50 space-y-4">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Info size={16} className="text-teal" /> App Overview
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed italic">
            "This app captures trip related information such as location, distance, time, and expense, generates intelligent travel summaries, and also provides AI-powered personalized trip planning with day-wise itineraries."
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function LoggerScreen({ currentTrip, isTracking, startTrip, stopTrip, timer, speed, lastPos }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-6 px-4 py-6"
    >
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-black tracking-tighter">Trip Logger</h2>
        <div className="glass px-3 py-1 rounded-full flex items-center gap-2 border-slate-100">
          <span className={`w-2 h-2 rounded-full ${isTracking ? 'bg-teal animate-blink' : 'bg-slate-200'}`} />
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{isTracking ? 'Tracking' : 'Idle'}</span>
        </div>
      </div>

      <div className="glass p-8 rounded-[40px] flex flex-col items-center justify-center gap-4 relative overflow-hidden border-slate-100 shadow-xl shadow-slate-100/50">
        <div className="absolute inset-0 bg-gradient-to-b from-teal/5 to-transparent pointer-events-none" />
        <span className="text-muted text-xs font-bold uppercase tracking-widest">Duration</span>
        <div className="text-6xl font-black tracking-tighter font-syne tabular-nums text-ink">
          {formatDuration(timer)}
        </div>
        <div className="flex gap-8 mt-4">
          <div className="text-center">
            <p className="text-[10px] text-muted uppercase font-bold">Distance</p>
            <p className="text-xl font-bold text-ink">{currentTrip?.distance.toFixed(2) || "0.00"} <span className="text-[10px] text-muted">KM</span></p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-muted uppercase font-bold">Speed</p>
            <p className="text-xl font-bold text-ink">{speed.toFixed(1)} <span className="text-[10px] text-muted">KM/H</span></p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="glass p-4 rounded-2xl border-slate-100">
          <p className="text-[10px] text-muted uppercase font-bold mb-2">Transport</p>
          <div className="flex items-center gap-2">
            <span className="text-2xl">{getTransportType(speed).icon}</span>
            <span className="text-sm font-bold text-ink">{currentTrip?.transportType || "Idle"}</span>
          </div>
        </div>
        <div className="glass p-4 rounded-2xl border-slate-100">
          <p className="text-[10px] text-muted uppercase font-bold mb-2">GPS Points</p>
          <div className="flex items-center gap-2">
            <Navigation size={18} className="text-teal" />
            <span className="text-sm font-bold text-ink">{currentTrip?.gpsPoints.length || 0}</span>
          </div>
        </div>
      </div>

      {/* Map Placeholder */}
      <div className="glass h-40 rounded-2xl relative overflow-hidden bg-slate-50 border-slate-100">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative">
            <MapPin className="text-teal animate-bounce" size={32} />
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-1 bg-black/10 blur-sm rounded-full" />
          </div>
        </div>
        <div className="absolute bottom-3 left-3 glass px-2 py-1 rounded text-[8px] font-mono text-slate-400 border-slate-100">
          {lastPos ? `${lastPos.lat.toFixed(4)}, ${lastPos.lng.toFixed(4)}` : "Waiting for GPS..."}
        </div>
      </div>

      <div className="flex gap-4">
        {!isTracking ? (
          <button 
            onClick={startTrip}
            className="flex-1 bg-teal text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-teal/20"
          >
            <Play size={20} fill="currentColor" /> START TRIP
          </button>
        ) : (
          <button 
            onClick={stopTrip}
            className="flex-1 bg-red-500 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-red-500/20"
          >
            <Square size={20} fill="currentColor" /> STOP TRIP
          </button>
        )}
      </div>
    </motion.div>
  );
}

function ExpenseScreen({ currentTrip, setCurrentTrip, showToast }: any) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<any>('Food');
  const [note, setNote] = useState('');

  const addExpense = () => {
    if (!currentTrip) {
      showToast("Start a trip to add expenses!", "error");
      return;
    }
    if (!amount) return;

    const newExpense: Expense = {
      id: Math.random().toString(36).substring(2, 11),
      category,
      amount: parseFloat(amount),
      note
    };

    setCurrentTrip({
      ...currentTrip,
      expenses: [...currentTrip.expenses, newExpense]
    });

    setAmount('');
    setNote('');
    showToast("Expense added!", "success");
  };

  const total = currentTrip?.expenses.reduce((acc: number, curr: any) => acc + curr.amount, 0) || 0;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-6 px-4 py-6"
    >
      <h2 className="text-2xl font-black tracking-tighter">Trip Expenses</h2>

      <div className="glass p-6 rounded-[32px] space-y-4 border-slate-100 shadow-xl shadow-slate-100/50">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-[10px] text-muted uppercase font-bold ml-1">Category</label>
            <select 
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange text-ink"
            >
              {['Fuel', 'Food', 'Ticket', 'Toll', 'Hotel', 'Other'].map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] text-muted uppercase font-bold ml-1">Amount (₹)</label>
            <input 
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange text-ink"
            />
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-[10px] text-muted uppercase font-bold ml-1">Note</label>
          <input 
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What was this for?"
            className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange text-ink"
          />
        </div>
        <button 
          onClick={addExpense}
          className="w-full bg-orange text-white font-black py-4 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-orange/20"
        >
          <Plus size={18} /> ADD EXPENSE
        </button>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between items-center px-1">
          <h3 className="text-sm font-bold text-ink">Current Trip Expenses</h3>
          <span className="text-orange font-bold">₹{total.toFixed(2)}</span>
        </div>
        
        {currentTrip?.expenses.length === 0 ? (
          <div className="glass p-8 rounded-2xl text-center text-muted text-xs italic border-slate-100">
            No expenses recorded for this trip yet.
          </div>
        ) : (
          <div className="space-y-2">
            {currentTrip?.expenses.map((exp: any) => (
              <div key={exp.id} className="glass p-3 rounded-xl flex justify-between items-center border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-orange/10 flex items-center justify-center text-orange text-[10px] font-bold">
                    {exp.category[0]}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-ink">{exp.category}</p>
                    <p className="text-[10px] text-muted">{exp.note || 'No note'}</p>
                  </div>
                </div>
                <span className="text-sm font-bold text-ink">₹{exp.amount}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function HistoryScreen({ trips, setTrips, showToast }: any) {
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  const deleteTrip = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTrips(prev => prev.filter(t => t.id !== id));
    showToast("Trip deleted", "info");
  };

  const exportTrip = (trip: Trip) => {
    const content = `
TRAVEX TRIP REPORT
------------------
ID: ${trip.id}
Date: ${new Date(trip.startTime).toLocaleDateString()}
Time: ${new Date(trip.startTime).toLocaleTimeString()} - ${trip.endTime ? new Date(trip.endTime).toLocaleTimeString() : 'N/A'}
Duration: ${trip.duration} mins
Distance: ${trip.distance.toFixed(2)} km
Transport: ${trip.transportType}
GPS Points: ${trip.gpsPoints.length}
Total Expense: ₹${trip.expenses.reduce((a, b) => a + b.amount, 0)}

EXPENSES:
${trip.expenses.map(e => `- ${e.category}: ₹${e.amount} (${e.note})`).join('\n')}

SUMMARY:
${trip.summary || 'No summary generated.'}
    `;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `travex_trip_${trip.id}.txt`;
    a.click();
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-6 px-4 py-6"
    >
      <h2 className="text-2xl font-black tracking-tighter">Trip History</h2>

      {trips.length === 0 ? (
        <div className="glass p-12 rounded-3xl text-center space-y-4 border-slate-100">
          <History size={48} className="mx-auto text-slate-200" />
          <p className="text-muted text-sm italic">No trips recorded yet. Start your first journey!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {trips.map((trip: Trip) => (
            <div 
              key={trip.id} 
              onClick={() => setSelectedTrip(trip)}
              className="glass p-4 rounded-2xl flex justify-between items-center active:scale-[0.98] transition-transform border-slate-100 shadow-sm hover:shadow-md"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-teal/10 flex flex-col items-center justify-center text-teal">
                  <span className="text-[10px] font-bold uppercase">{new Date(trip.startTime).toLocaleString('default', { month: 'short' })}</span>
                  <span className="text-lg font-black leading-none">{new Date(trip.startTime).getDate()}</span>
                </div>
                <div>
                  <p className="text-sm font-bold text-ink">{trip.distance.toFixed(2)} KM</p>
                  <p className="text-[10px] text-muted">{trip.duration} mins · {trip.transportType}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-orange">₹{trip.expenses.reduce((a, b) => a + b.amount, 0)}</span>
                <ChevronRight size={16} className="text-slate-300" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedTrip && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-white/95 backdrop-blur-md p-4 flex items-center justify-center"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="glass w-full max-w-[380px] rounded-[32px] overflow-hidden flex flex-col max-h-[80vh] border-slate-100 shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h3 className="text-lg font-black text-ink">Trip Details</h3>
                <button onClick={() => setSelectedTrip(null)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 overflow-y-auto space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-[10px] text-muted uppercase font-bold">Date</p>
                    <p className="text-sm font-bold text-ink">{new Date(selectedTrip.startTime).toLocaleDateString()}</p>
                  </div>
                  <div className="space-y-1 text-right">
                    <p className="text-[10px] text-muted uppercase font-bold">Time</p>
                    <p className="text-sm font-bold text-ink">{new Date(selectedTrip.startTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                  </div>
                </div>

                <div className="flex justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="text-center">
                    <p className="text-[10px] text-muted font-bold">DISTANCE</p>
                    <p className="text-lg font-black text-ink">{selectedTrip.distance.toFixed(2)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-muted font-bold">DURATION</p>
                    <p className="text-lg font-black text-ink">{selectedTrip.duration}m</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-muted font-bold">EXPENSE</p>
                    <p className="text-lg font-black text-orange">₹{selectedTrip.expenses.reduce((a, b) => a + b.amount, 0)}</p>
                  </div>
                </div>

                {selectedTrip.summary && (
                  <div className="space-y-2">
                    <p className="text-[10px] text-muted uppercase font-bold">AI Summary</p>
                    <div className="p-4 bg-teal/5 border-l-2 border-teal rounded-r-xl italic text-xs leading-relaxed text-ink">
                      "{selectedTrip.summary}"
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-[10px] text-muted uppercase font-bold">Expenses</p>
                  {selectedTrip.expenses.length === 0 ? (
                    <p className="text-xs text-muted/50 italic">No expenses recorded.</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedTrip.expenses.map(e => (
                        <div key={e.id} className="flex justify-between text-xs">
                          <span className="text-muted">{e.category} ({e.note || '...'})</span>
                          <span className="font-bold text-ink">₹{e.amount}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2">
                <button 
                  onClick={() => exportTrip(selectedTrip)}
                  className="flex-1 bg-white border border-slate-100 hover:bg-slate-50 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors text-ink"
                >
                  <Download size={14} /> EXPORT
                </button>
                <button 
                  onClick={(e) => { deleteTrip(selectedTrip.id, e); setSelectedTrip(null); }}
                  className="w-12 bg-red-50 hover:bg-red-100 text-red-500 rounded-xl flex items-center justify-center transition-colors border border-red-100"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function SummaryScreen({ trips, setTrips, showToast }: any) {
  const [loading, setLoading] = useState(false);

  const generateSummary = async (trip: Trip) => {
    if (trip.summary) {
      showToast("Summary already exists!", "info");
      return;
    }

    setLoading(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate a short friendly travel summary (2–3 sentences) for this trip: 
        Distance: ${trip.distance.toFixed(2)} km, 
        Duration: ${trip.duration} minutes, 
        Total Expense: ₹${trip.expenses.reduce((a, b) => a + b.amount, 0)}, 
        Expenses: ${trip.expenses.map(e => `${e.category} (₹${e.amount})`).join(', ')}, 
        Notes: ${trip.notes || 'No notes'}. 
        Write warmly and concisely.`
      });
      const summary = response.text;

      setTrips((prev: Trip[]) => prev.map(t => t.id === trip.id ? { ...t, summary } : t));
      showToast("AI Summary generated!", "success");
    } catch (error) {
      console.error(error);
      const fallback = `You travelled ${trip.distance.toFixed(2)} km in ${trip.duration} minutes and spent ₹${trip.expenses.reduce((a, b) => a + b.amount, 0)}.`;
      setTrips((prev: Trip[]) => prev.map(t => t.id === trip.id ? { ...t, summary: fallback } : t));
      showToast("AI failed, used fallback summary.", "info");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-6 px-4 py-6"
    >
      <h2 className="text-2xl font-black tracking-tighter">AI Trip Summary</h2>

      <div className="glass p-5 rounded-2xl bg-gradient-to-br from-teal/10 to-transparent border-teal/20 shadow-sm">
        <p className="text-xs text-slate-600 leading-relaxed">
          Select a trip from your history to generate an intelligent, friendly summary of your journey using Gemini AI.
        </p>
      </div>

      <div className="space-y-4">
        {trips.filter((t: Trip) => !t.summary).length === 0 && trips.length > 0 && (
          <div className="text-center py-8 text-muted text-sm italic">
            All trips have summaries! Check History.
          </div>
        )}
        
        {trips.length === 0 && (
          <div className="text-center py-8 text-muted text-sm italic">
            No trips to summarize.
          </div>
        )}

        {trips.map((trip: Trip) => (
          <div key={trip.id} className="glass p-4 rounded-2xl space-y-4 border-slate-100 shadow-sm">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs font-bold text-ink">{new Date(trip.startTime).toLocaleDateString()}</p>
                <p className="text-[10px] text-muted">{trip.distance.toFixed(2)} km · {trip.duration} mins</p>
              </div>
              {!trip.summary ? (
                <button 
                  disabled={loading}
                  onClick={() => generateSummary(trip)}
                  className="bg-teal/10 text-teal text-[10px] font-bold px-3 py-2 rounded-lg hover:bg-teal/20 transition-colors disabled:opacity-50 border border-teal/20"
                >
                  {loading ? 'GENERATING...' : 'GENERATE AI'}
                </button>
              ) : (
                <div className="flex items-center gap-1 text-teal text-[10px] font-bold">
                  <Check size={12} /> GENERATED
                </div>
              )}
            </div>
            {trip.summary && (
              <div className="p-3 bg-slate-50 rounded-xl italic text-[11px] leading-relaxed border-l-2 border-teal text-ink">
                "{trip.summary}"
              </div>
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function PlannerScreen({ setPlans, showToast, setActiveScreen }: any) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    destination: '',
    startDate: '',
    endDate: '',
    budget: 'Medium',
    groupSize: 1,
    interests: [] as string[],
    transport: 'Mix',
    notes: ''
  });

  const interestsList = [
    { id: 'culture', label: 'Culture & Heritage', icon: '🏛️' },
    { id: 'nature', label: 'Nature & Trekking', icon: '🌿' },
    { id: 'food', label: 'Food & Cuisine', icon: '🍜' },
    { id: 'shopping', label: 'Shopping', icon: '🛍️' },
    { id: 'beach', label: 'Beach & Water', icon: '🏖️' },
    { id: 'religious', label: 'Religious Sites', icon: '🕌' },
    { id: 'photo', label: 'Photography', icon: '📸' },
    { id: 'adventure', label: 'Adventure Sports', icon: '🎡' },
  ];

  const toggleInterest = (label: string) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(label) 
        ? prev.interests.filter(i => i !== label)
        : [...prev.interests, label]
    }));
  };

  const generatePlan = async () => {
    if (!formData.destination || !formData.startDate || !formData.endDate) {
      showToast("Please fill destination and dates", "error");
      return;
    }

    setLoading(true);
    try {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Create a complete travel plan for ${formData.destination} for ${days} days with ${formData.groupSize} people. 
        Budget: ${formData.budget}. Interests: ${formData.interests.join(', ')}. 
        Transport: ${formData.transport}. Notes: ${formData.notes}.
     
        Return a JSON object with this exact structure:
        {
          "destination": "${formData.destination}",
          "days": ${days},
          "budget": "${formData.budget}",
          "overview": "A 2-3 sentence trip overview",
          "accommodation": {
            "name": "hotel/stay type name",
            "type": "Budget Hotel / Resort / Homestay / Hostel",
            "price": "approx price per night",
            "tip": "one booking tip"
          },
          "transport": {
            "recommended": "transport mode",
            "local": "local travel tip",
            "estimatedCost": "cost estimate"
          },
          "food": [
            { "name": "dish or restaurant name", "type": "Breakfast/Lunch/Dinner/Snack", "price": "₹XX–XX", "mustTry": true }
          ],
          "itinerary": [
            {
              "day": 1,
              "title": "Day 1 title",
              "morning": "morning activity",
              "afternoon": "afternoon activity",
              "evening": "evening activity",
              "tips": "one practical tip for this day"
            }
          ],
          "mustVisit": ["place1", "place2", "place3"],
          "estimatedBudget": {
            "accommodation": "₹XXXX total",
            "food": "₹XXXX total",
            "transport": "₹XXXX total",
            "activities": "₹XXXX total",
            "total": "₹XXXX total"
          },
          "packingList": ["item1", "item2", "item3", "item4", "item5"],
          "bestTimeToVisit": "month or season info",
          "emergencyTips": "one safety or emergency tip"
        }
     
        Return only valid JSON. No markdown, no explanation.`
      });
      let jsonText = response.text || "";
      
      // Clean JSON if AI adds markdown blocks
      jsonText = jsonText.replace(/```json/g, '').replace(/```/g, '').trim();
      
      const planData = JSON.parse(jsonText);
      const fullPlan: TripPlan = {
        ...planData,
        id: Math.random().toString(36).substring(2, 11),
        startDate: formData.startDate,
        endDate: formData.endDate,
        groupSize: formData.groupSize,
        interests: formData.interests,
        transportPreference: formData.transport,
        specialNotes: formData.notes,
        createdAt: Date.now()
      };

      setPlans((prev: any) => [fullPlan, ...prev]);
      showToast("AI Plan Generated!", "success");
      setActiveScreen('myplans');
    } catch (error) {
      console.error(error);
      showToast("Failed to generate plan. Try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="p-4 space-y-6"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-black tracking-tighter">AI Trip Planner</h2>
        <p className="text-xs text-slate-400 font-medium italic">Craft your perfect journey with AI</p>
      </div>

      <div className="glass p-6 rounded-[32px] space-y-5">
        <div className="space-y-1">
          <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Destination</label>
          <div className="relative">
            <MapPinned className="absolute left-3 top-1/2 -translate-y-1/2 text-teal" size={16} />
            <input 
              type="text"
              value={formData.destination}
              onChange={(e) => setFormData({...formData, destination: e.target.value})}
              placeholder="e.g. Ooty, Tamil Nadu"
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-teal/30 focus:bg-white transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Start Date</label>
            <input 
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({...formData, startDate: e.target.value})}
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 text-xs focus:outline-none focus:border-teal/30 focus:bg-white transition-all"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">End Date</label>
            <input 
              type="date"
              value={formData.endDate}
              onChange={(e) => setFormData({...formData, endDate: e.target.value})}
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 text-xs focus:outline-none focus:border-teal/30 focus:bg-white transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Budget</label>
            <select 
              value={formData.budget}
              onChange={(e) => setFormData({...formData, budget: e.target.value})}
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 text-xs focus:outline-none focus:border-teal/30 focus:bg-white transition-all appearance-none"
            >
              <option>Budget</option>
              <option>Medium</option>
              <option>Luxury</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Group Size</label>
            <input 
              type="number"
              min="1"
              value={formData.groupSize}
              onChange={(e) => setFormData({...formData, groupSize: parseInt(e.target.value) || 1})}
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 text-xs focus:outline-none focus:border-teal/30 focus:bg-white transition-all"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] text-slate-400 uppercase font-bold ml-1">Interests</label>
          <div className="flex flex-wrap gap-2">
            {interestsList.map(item => (
              <button
                key={item.id}
                onClick={() => toggleInterest(item.label)}
                className={`px-3 py-1.5 rounded-full text-[10px] font-bold transition-all border ${
                  formData.interests.includes(item.label)
                    ? 'bg-teal text-white border-teal shadow-md shadow-teal/20'
                    : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-teal/20'
                }`}
              >
                {item.icon} {item.label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={generatePlan}
          disabled={loading}
          className="w-full bg-teal text-white font-black py-4 rounded-2xl shadow-xl shadow-teal/20 flex items-center justify-center gap-2 disabled:opacity-50 active:scale-95 transition-all"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>GENERATING...</span>
            </>
          ) : (
            <>
              <Sparkles size={18} />
              <span>GENERATE AI PLAN</span>
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}

function MyPlansScreen({ plans, setPlans, showToast }: any) {
  const [selectedPlan, setSelectedPlan] = useState<TripPlan | null>(null);

  const deletePlan = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPlans((prev: any) => prev.filter((p: any) => p.id !== id));
    showToast("Plan deleted", "success");
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="p-4 space-y-6"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-black tracking-tighter">My Saved Plans</h2>
        <p className="text-xs text-slate-400 font-medium italic">Your curated travel itineraries</p>
      </div>

      {plans.length === 0 ? (
        <div className="glass p-12 rounded-[32px] flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
            <Folder size={32} />
          </div>
          <p className="text-slate-400 text-sm font-medium">No plans saved yet.<br/>Start planning your next adventure!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {plans.map((plan: TripPlan) => (
            <motion.div
              layoutId={plan.id}
              key={plan.id}
              onClick={() => setSelectedPlan(plan)}
              className="glass p-5 rounded-[32px] border-slate-100 hover:border-teal/20 transition-all cursor-pointer group relative overflow-hidden"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="space-y-1">
                  <h3 className="font-black text-lg tracking-tight group-hover:text-teal transition-colors">{plan.destination}</h3>
                  <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <span className="flex items-center gap-1"><Calendar size={10} /> {plan.days} Days</span>
                    <span className="flex items-center gap-1"><Users size={10} /> {plan.groupSize} Pax</span>
                  </div>
                </div>
                <button 
                  onClick={(e) => deletePlan(plan.id, e)}
                  className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              
              <div className="flex items-center justify-between mt-4">
                <div className="flex -space-x-2">
                  {plan.interests.slice(0, 3).map((interest, i) => (
                    <div key={i} className="w-6 h-6 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-[10px]" title={interest}>
                      {interest.includes('Culture') ? '🏛️' : interest.includes('Nature') ? '🌿' : '✨'}
                    </div>
                  ))}
                  {plan.interests.length > 3 && (
                    <div className="w-6 h-6 rounded-full bg-slate-50 border-2 border-white flex items-center justify-center text-[8px] font-bold text-slate-400">
                      +{plan.interests.length - 3}
                    </div>
                  )}
                </div>
                <div className="text-teal text-[10px] font-black flex items-center gap-1">
                  VIEW DETAILS <ChevronRight size={12} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {selectedPlan && (
          <PlanDetailModal plan={selectedPlan} onClose={() => setSelectedPlan(null)} />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function PlanDetailModal({ plan, onClose }: { plan: TripPlan; onClose: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] bg-white/95 backdrop-blur-md p-4 flex items-center justify-center"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="glass w-full max-w-[400px] rounded-[32px] overflow-hidden flex flex-col max-h-[90vh] border-slate-100 shadow-2xl"
      >
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-teal/5">
          <div>
            <h3 className="text-xl font-black text-teal tracking-tight">{plan.destination}</h3>
            <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
              <span>{plan.days} Days</span>
              <span>{plan.groupSize} People</span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-8">
          {/* Overview */}
          <div className="space-y-2">
            <p className="text-[10px] text-teal font-bold uppercase tracking-widest">Overview</p>
            <p className="text-sm italic text-slate-600 leading-relaxed">"{plan.overview}"</p>
          </div>

          {/* Accommodation */}
          <div className="glass p-4 rounded-2xl space-y-3 border-purple/20 bg-purple/5">
            <div className="flex items-center gap-2 text-purple">
              <Briefcase size={18} />
              <h4 className="text-xs font-bold uppercase tracking-wider">Accommodation</h4>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-ink">{plan.accommodation.name}</p>
              <p className="text-[10px] text-muted">{plan.accommodation.type} · {plan.accommodation.price}</p>
              <p className="text-[10px] text-teal italic mt-2 flex items-center gap-1">
                <Info size={10} /> {plan.accommodation.tip}
              </p>
            </div>
          </div>

          {/* Transport */}
          <div className="glass p-4 rounded-2xl space-y-3 border-teal/20 bg-teal/5">
            <div className="flex items-center gap-2 text-teal">
              <Plane size={18} />
              <h4 className="text-xs font-bold uppercase tracking-wider">Transport</h4>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-ink">{plan.transport.recommended}</p>
              <p className="text-[10px] text-muted">{plan.transport.local}</p>
              <p className="text-[10px] font-bold mt-1 text-ink">Est. Cost: {plan.transport.estimatedCost}</p>
            </div>
          </div>

          {/* Itinerary */}
          <div className="space-y-4">
            <p className="text-[10px] text-teal font-bold uppercase tracking-widest">Day-wise Itinerary</p>
            {plan.itinerary.map((day: any) => (
              <div key={day.day} className="glass rounded-2xl overflow-hidden border-slate-100 shadow-sm">
                <div className="bg-teal/10 px-4 py-2 border-b border-slate-100 flex justify-between items-center">
                  <span className="text-xs font-black text-teal">DAY {day.day}</span>
                  <span className="text-[10px] font-bold text-slate-500">{day.title}</span>
                </div>
                <div className="p-4 space-y-4">
                  <div className="flex gap-3">
                    <div className="text-orange mt-0.5"><Coffee size={14} /></div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-muted">Morning</p>
                      <p className="text-xs text-ink">{day.morning}</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="text-teal mt-0.5"><Palmtree size={14} /></div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-muted">Afternoon</p>
                      <p className="text-xs text-ink">{day.afternoon}</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="text-purple mt-0.5"><Camera size={14} /></div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-muted">Evening</p>
                      <p className="text-xs text-ink">{day.evening}</p>
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] italic text-muted flex items-center gap-1">
                    <Sparkles size={10} className="text-teal" /> {day.tips}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Food */}
          <div className="space-y-3">
            <p className="text-[10px] text-orange font-bold uppercase tracking-widest">Food Highlights</p>
            <div className="grid grid-cols-1 gap-2">
              {plan.food.map((item: any, idx: number) => (
                <div key={idx} className="glass p-3 rounded-xl flex justify-between items-center border-slate-100 shadow-sm">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">🍜</span>
                    <div>
                      <p className="text-xs font-bold text-ink">{item.name} {item.mustTry && <span className="text-orange">⭐</span>}</p>
                      <p className="text-[10px] text-muted">{item.type} · {item.price}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Must Visit */}
          <div className="space-y-3">
            <p className="text-[10px] text-teal font-bold uppercase tracking-widest">Must Visit Places</p>
            <div className="flex flex-wrap gap-2">
              {plan.mustVisit.map((place: string) => (
                <span key={place} className="px-3 py-1.5 bg-teal/5 text-teal text-[10px] font-bold rounded-full border border-teal/20">
                  📍 {place}
                </span>
              ))}
            </div>
          </div>

          {/* Budget */}
          <div className="glass p-5 rounded-2xl space-y-4 border-orange/20 bg-orange/5">
            <h4 className="text-xs font-bold uppercase tracking-widest text-orange">Budget Breakdown</h4>
            <div className="space-y-2">
              {Object.entries(plan.estimatedBudget).map(([key, val]) => (
                <div key={key} className="flex justify-between items-center text-xs">
                  <span className="capitalize text-muted">{key}</span>
                  <span className={key === 'total' ? 'font-black text-orange' : 'font-bold text-ink'}>{val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Packing List */}
          <div className="space-y-3">
            <p className="text-[10px] text-purple font-bold uppercase tracking-widest">Packing List</p>
            <div className="grid grid-cols-1 gap-2">
              {plan.packingList.map((item: string, idx: number) => (
                <PackingListItem key={idx} item={item} />
              ))}
            </div>
          </div>

          {/* Extra Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="glass p-3 rounded-xl border-slate-100 shadow-sm">
              <p className="text-[8px] text-muted uppercase font-bold mb-1">Best Time</p>
              <p className="text-[10px] font-bold text-ink">{plan.bestTimeToVisit}</p>
            </div>
            <div className="glass p-3 rounded-xl border-slate-100 shadow-sm">
              <p className="text-[8px] text-muted uppercase font-bold mb-1">Emergency Tip</p>
              <p className="text-[10px] font-bold text-ink">{plan.emergencyTips}</p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2">
          <button className="flex-1 bg-teal text-white font-black py-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-teal/20">
            <Share2 size={14} /> SHARE
          </button>
          <button className="flex-1 bg-white border border-slate-100 text-muted font-bold py-4 rounded-xl text-xs flex items-center justify-center gap-2">
            <Download size={14} /> EXPORT
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function PackingListItem({ item }: { item: string; key?: number }) {
  const [checked, setChecked] = useState(false);
  return (
    <div 
      onClick={() => setChecked(!checked)}
      className="flex items-center gap-3 p-3 glass rounded-xl group cursor-pointer border-slate-100 shadow-sm"
    >
      <div className={`w-5 h-5 rounded-lg border-2 border-purple/20 flex items-center justify-center transition-all ${checked ? 'bg-purple border-purple scale-110' : 'bg-slate-50'}`}>
        {checked && <Check size={12} className="text-white" />}
      </div>
      <span className={`text-xs font-medium transition-all ${checked ? 'text-muted/40 line-through' : 'text-ink'}`}>{item}</span>
    </div>
  );
}


