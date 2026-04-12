import React, { useEffect, useState } from 'react';
import axios from '../services/api';
import { supabase } from '../lib/supabaseClient';
import { MapPin, Car, Shield, List, Activity, LayoutGrid, Navigation, Plus, X, ArrowRight, CreditCard, LogOut, Search, Clock, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { notify } from '../components/Notification';
import '../App.css';

const UserDashboard = () => {
  const [activeTab, setActiveTab] = useState('find');
  const [parkingAreas, setParkingAreas] = useState<any[]>([]);
  const [selectedArea, setSelectedArea] = useState<any>(null);
  const [slots, setSlots] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<string>("");
  const [history, setHistory] = useState<any[]>([]);
  const [activeBooking, setActiveBooking] = useState<any>(null);
  const [countdown, setCountdown] = useState("03:00");
  const [elapsedTime, setElapsedTime] = useState("00:00:00");
  const [showVehicleModal, setShowVehicleModal] = useState(false);

  const [vehicleForm, setVehicleForm] = useState({
    vehicle_number: "", vehicle_type: "car", fastag_id: ""
  });
  const navigate = useNavigate();

  const fetchData = async () => {
    try {
      let userId = localStorage.getItem('user_id');
      if (userId) userId = userId.replace(/['"]+/g, ''); // Sanitize UUID string

      if (!userId) { navigate('/login'); return; }

      // 1. Fetch Parking Areas
      const { data: areas } = await axios.get('/users/parking/nearby');
      setParkingAreas(areas);

      // 2. Fetch User Vehicles - CRITICAL: Ensure robust selection
      const { data: userVehicles } = await axios.get(`/users/vehicles/user/${userId}`);
      setVehicles(userVehicles);

      // Auto-select first vehicle if none selected or if adding new
      if (userVehicles.length > 0) {
        if (!selectedVehicle || !userVehicles.find(v => v.vehicle_id === selectedVehicle)) {
          setSelectedVehicle(userVehicles[0].vehicle_id);
        }
      } else if (activeTab === 'find' && !showVehicleModal) {
        // PROACTIVE GUIDANCE: If no vessels are detected, trigger registration sequence
        setTimeout(() => setShowVehicleModal(true), 800);
      }

      // 3. Fetch Active Booking
      try {
        const { data: active } = await axios.get(`/users/bookings/active/${userId}`);
        setActiveBooking(active);
        // If we have an active booking and aren't in history, show it
        if (active && activeTab === 'find') setActiveTab('active');
      } catch (e) {
        setActiveBooking(null);
      }

      // 4. Fetch History
      const { data: hist } = await axios.get(`/users/bookings/history/${userId}`);
      setHistory(hist.reverse());
    } catch (e) {
      console.error("Dashboard synchronization failed", e);
    }
  };

  useEffect(() => {
    fetchData();
    const channel = supabase.channel('user-realtime').on('postgres_changes',
      { event: '*', schema: 'public', table: 'slot' }, (p: any) => {
        if (selectedArea && p.new && p.new.area_id === selectedArea.area_id) {
          setSlots(prev => prev.map(s => s.slot_id === p.new.slot_id ? p.new : s));
        }
      }
    ).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [selectedArea]);

  useEffect(() => {
    if (selectedArea) {
      axios.get(`/slots/area/${selectedArea.area_id}`)
        .then(r => setSlots(r.data))
        .catch(() => { });
    }
  }, [selectedArea]);

  useEffect(() => {
    if (!activeBooking) return;
    const interval = setInterval(() => {
      const now = new Date().getTime();
      if (activeBooking.booking_status === 'reserved' || activeBooking.booking_status === 'blocked') {
        const expiryTime = activeBooking.slot?.block_expiry_time || activeBooking.block_expiry_time;
        if (!expiryTime) return;

        const expiry = new Date(expiryTime).getTime();
        const diff = expiry - now;
        if (diff <= 0) {
          setCountdown("00:00");
          setActiveBooking(null);
          fetchData();
          return;
        }
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setCountdown(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
      } else if (activeBooking.booking_status === 'confirmed') {
        const checkin = new Date(activeBooking.checkin_time).getTime();
        const diff = now - checkin;
        const hrs = Math.floor(diff / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setElapsedTime(`${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [activeBooking]);

  const handleBookSlot = async (slotId: string) => {
    const userId = localStorage.getItem('user_id');
    if (!selectedVehicle) return notify("Security Violation: Please select a registered vehicle.", 'error');
    try {
      const response = await axios.post('/users/parking/book', {
        slot_id: slotId,
        user_id: userId,
        vehicle_id: selectedVehicle,
        user_lat: 12.9716,
        user_lng: 77.5946
      });
      setActiveBooking(response.data);
      notify("Slot successfully reserved for 3 minutes.", 'success');
      setActiveTab('active');
    } catch (e: any) {
      notify(e.response?.data?.detail || "System Error: Unable to hold slot.", 'error');
    }
  };

  const handleCheckIn = async () => {
    try {
      await axios.post(`/users/parking/checkin/${activeBooking.booking_id}`);
      notify("Verification Pending: Waiting for site owner confirmation.", 'info');
      fetchData();
    } catch (e: any) {
      notify(e.response?.data?.detail || "Entry protocol failed.", 'error');
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const userId = localStorage.getItem('user_id');
    try {
      await axios.post('/users/vehicle/add', { ...vehicleForm, user_id: userId });
      setShowVehicleModal(false);
      notify("Vessel successfully integrated into registry.", 'success');
      // BUG FIX: Full re-sync to ensure new vehicle appears in dashboard immediately
      await fetchData();
    } catch (e: any) {
      notify(e.response?.data?.detail || "Registry failed: Duplicate Plate or Fastag.", 'error');
    }
  };

  const handleCheckout = async () => {
    try {
      const resp = await axios.post(`/users/parking/checkout/${activeBooking.booking_id}`);
      notify(`Transaction Finalized. Duration: ${resp.data.total_minutes} min. Total: $${resp.data.total_to_pay}`, 'success');
      fetchData();
    } catch (e: any) {
      notify(e.response?.data?.detail || "Checkout error.", 'error');
    }
  };

  const logout = () => { localStorage.clear(); navigate('/login'); };

  return (
    <div className="min-h-screen bg-deep text-slate-100 flex overflow-hidden font-outfit">
      <div className="bg-apex-gradient"></div>

      {/* --- TOP NAVIGATION BAR --- */}
      <nav className="apex-top-nav">
        <div className="flex items-center gap-4 mr-12">
          <div className="w-10 h-10 rounded-xl bg-brand-500 shadow-lg shadow-brand-500/20 flex items-center justify-center">
            <Navigation className="text-white" size={24} />
          </div>
          <span className="text-xl font-black tracking-tight text-gradient">Apex Park</span>
        </div>

        <div className="flex-1 flex justify-center nav-group">
          <button onClick={() => setActiveTab('find')} className={`nav-item-top ${activeTab === 'find' ? 'active' : ''}`}>
            <LayoutGrid size={18} /> <span>Spot Finder</span>
          </button>
          <button onClick={() => setActiveTab('active')} className={`nav-item-top ${activeTab === 'active' ? 'active' : ''}`}>
            <Activity size={18} /> <span>Live Session</span>
          </button>
          <button onClick={() => setActiveTab('vehicles')} className={`nav-item-top ${activeTab === 'vehicles' ? 'active' : ''}`}>
            <Car size={18} /> <span>Vessel Registry</span>
          </button>
          <button onClick={() => setActiveTab('history')} className={`nav-item-top ${activeTab === 'history' ? 'active' : ''}`}>
            <List size={18} /> <span>Audit History</span>
          </button>
        </div>

        <div className="flex items-center gap-6">
          <div className="apex-card py-2 px-5 bg-slate-900 border-indigo-500/20 flex items-center gap-4 hover:border-indigo-500/40 transition-all shadow-[0_0_15px_rgba(99,102,241,0.05)]">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-500">
              <Car size={16} />
            </div>
            <div className="flex flex-col">
              <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-tight">Current Vessel</span>
              <select
                value={selectedVehicle}
                onChange={e => setSelectedVehicle(e.target.value)}
                className="bg-transparent text-[11px] font-bold text-white outline-none cursor-pointer pr-4"
              >
                {vehicles.length > 0 ? vehicles.map(v => (
                  <option key={v.vehicle_id} value={v.vehicle_id} className="bg-slate-950 text-white">{v.vehicle_number}</option>
                )) : <option value="" className="bg-slate-950">No Fleet Found</option>}
              </select>
            </div>
            <button onClick={() => setShowVehicleModal(true)} className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500 hover:text-white transition-all flex items-center justify-center border border-indigo-500/30">
              <Plus size={14} />
            </button>
          </div>

          <button onClick={logout} className="logout-btn-top">
            <LogOut size={18} /> <span>Sign Out</span>
          </button>
        </div>
      </nav>

      {/* --- ELITE MAIN CONTENT --- */}
      <main className="dashboard-main relative z-10 transition-all duration-300">

        {activeTab === 'find' && (
          <div className="animate-fade-in space-y-10">
            <header className="flex justify-between items-end">
              <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tighter text-gradient uppercase">Spot Finder</h1>
                <p className="text-slate-400 font-medium">Precision telemetry for your next parking maneuvers.</p>
              </div>
              <div className="flex gap-4">
                <div
                  onClick={() => setActiveTab('vehicles')}
                  className="apex-card py-3 px-6 border-white/10 flex items-center gap-4 bg-slate-900/40 cursor-pointer hover:border-indigo-500/30 transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                    <Car size={20} />
                  </div>
                  <div>
                    <h5 className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Fleet Status</h5>
                    <p className="text-sm font-bold text-white">{vehicles.length} Registered Vessels</p>
                  </div>
                  <ArrowRight size={16} className="text-slate-700 group-hover:text-indigo-500 transition-all ml-2" />
                </div>
              </div>
            </header>

            <div className="grid grid-cols-12 gap-8">
              <div className="col-span-12 space-y-6">
                <div className="apex-card p-8 bg-slate-900/60 border-indigo-500/20 flex justify-between items-center group hover:border-indigo-500/40 transition-all">
                  <div className="flex items-center gap-8">
                    <div className="w-16 h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-500 shadow-lg shadow-indigo-500/5">
                      <Shield size={32} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-xl font-black uppercase tracking-tight">Fleet Operational Status</h4>
                      <p className="text-sm font-medium text-slate-500">Currently managing {vehicles.length} authorized vessels in the registry.</p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    {vehicles.length === 0 ? (
                      <button onClick={() => setShowVehicleModal(true)} className="btn-apex px-8 py-3 bg-indigo-500 shadow-indigo animate-pulse">
                        <Plus size={18} className="mr-2" /> INITIALIZE FIRST VESSEL
                      </button>
                    ) : (
                      <button onClick={() => setActiveTab('vehicles')} className="px-6 py-3 rounded-xl bg-slate-800 text-white font-black text-xs uppercase tracking-widest hover:bg-slate-700 transition-all border border-white/5">
                        OPEN VESSEL REGISTRY
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="col-span-5 space-y-4 max-h-[calc(100vh-340px)] overflow-y-auto pr-2 custom-scrollbar">
                {parkingAreas.length > 0 ? parkingAreas.map(area => (
                  <div
                    key={area.area_id}
                    onClick={() => setSelectedArea(area)}
                    className={`apex-card p-6 cursor-pointer border transition-all ${selectedArea?.area_id === area.area_id ? 'border-brand-500 bg-brand-500/5 shadow-xl shadow-brand-500/10' : 'border-white/5 hover:bg-white/5'}`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="space-y-3">
                        <h3 className="text-xl font-black group-hover:text-brand-500 transition-colors uppercase tracking-tight">{area.area_name}</h3>
                        <p className="text-sm text-slate-500 flex items-center gap-2 font-medium"><MapPin size={14} className="text-brand-500" /> {area.address}</p>
                        <div className="flex gap-2">
                          <span className="badge badge-success px-3 py-1 font-black leading-none">${area.price_per_hour}<span className="text-[8px] ml-1 opacity-60">/ HR</span></span>
                          <span className="badge bg-slate-800 border-white/5 text-slate-400 capitalize">{area.parking_type.replace('_', ' ')}</span>
                        </div>
                      </div>
                      <div className="text-right flex flex-col items-end">
                        <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-600 mb-1">Density</span>
                        <span className="text-2xl font-black text-white leading-none">{area.total_slots}</span>
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="apex-card border-dashed py-20 text-center opacity-40">
                    <Activity size={40} className="mx-auto mb-4 text-slate-600" />
                    <p className="font-bold uppercase tracking-widest text-xs">No sectors mapped in this region</p>
                  </div>
                )}
              </div>

              <div className="col-span-7">
                {selectedArea ? (
                  <div className="apex-card p-8 h-full flex flex-col bg-slate-900/30 border-white/10 shadow-2xl">
                    <div className="flex justify-between items-center mb-10 pb-6 border-b border-white/5">
                      <div>
                        <h2 className="text-2xl font-black text-gradient uppercase tracking-tighter">{selectedArea.area_name} <span className="text-slate-600">Inventory</span></h2>
                        <p className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-widest">Dynamic Slot Allocation Grid</p>
                      </div>
                      <div className="flex gap-4">
                        <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500"></div><span className="text-[9px] font-black uppercase text-slate-500 mt-0.5">Ready</span></div>
                        <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-amber-500"></div><span className="text-[9px] font-black uppercase text-slate-500 mt-0.5">Locked</span></div>
                        <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-slate-800"></div><span className="text-[9px] font-black uppercase text-slate-500 mt-0.5">Offline</span></div>
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-4 overflow-y-auto custom-scrollbar pr-2 content-start">
                      {slots.map(slot => (
                        <div
                          key={slot.slot_id}
                          onClick={() => slot.status === 'available' && handleBookSlot(slot.slot_id)}
                          className={`p-4 rounded-xl border flex flex-col items-center justify-center transition-all aspect-square cursor-pointer ${slot.status === 'available'
                            ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/10 hover:border-emerald-500/40 shadow-lg shadow-emerald-500/5'
                            : slot.status === 'reserved'
                              ? 'bg-amber-500/10 border-amber-500/20 text-amber-500 cursor-wait'
                              : 'bg-slate-900/40 border-white/5 text-slate-700 cursor-not-allowed grayscale'
                            }`}
                        >
                          <Shield size={18} className="mb-2 opacity-30" />
                          <span className="text-xl font-black">{slot.slot_number}</span>
                          <span className="text-[7px] font-black uppercase mt-1 tracking-[0.2em]">{slot.status}</span>
                        </div>
                      ))}
                      {slots.length === 0 && <div className="col-span-5 text-center py-20 text-slate-600 font-bold uppercase tracking-widest text-xs">Synchronizing Inventory...</div>}
                    </div>
                  </div>
                ) : (
                  <div className="apex-card h-[calc(100vh-220px)] flex items-center justify-center border-dashed bg-transparent border-slate-800">
                    <div className="text-center space-y-6">
                      <div className="w-24 h-24 bg-slate-900/80 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl border border-white/5">
                        <MapPin size={40} className="text-slate-700" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-xl font-black uppercase tracking-tight">Select Sector</h3>
                        <p className="text-slate-500 max-w-xs mx-auto text-sm font-medium">Select a zone from the registry to initialize the real-time slot sensor grid.</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'active' && (
          <div className="animate-fade-in max-w-4xl mx-auto pt-6">
            {activeBooking ? (
              <div className="apex-card overflow-hidden p-0 bg-slate-900/40 shadow-2xl border-white/10 ring-1 ring-white/5">
                <div className="flex min-h-[540px]">
                  <div className="w-[400px] border-r border-white/5 flex flex-col items-center justify-center p-12 text-center bg-brand-500/[0.02]">
                    {activeBooking.booking_status === 'reserved' || activeBooking.booking_status === 'blocked' ? (
                      <div className="relative">
                        <div className="absolute inset-0 bg-amber-500/10 blur-[80px] rounded-full"></div>
                        <div className="relative w-56 h-56 rounded-full border-[6px] border-amber-500/10 flex items-center justify-center bg-slate-950/40 shadow-2xl">
                          <div className="text-center">
                            <span className="block text-5xl font-black text-amber-500 mb-2 font-mono tracking-tighter">{countdown}</span>
                            <span className="text-[10px] font-black text-amber-500/60 uppercase tracking-[0.3em] ml-1">Limit Remaining</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="relative">
                        <div className="absolute inset-0 bg-emerald-500/10 blur-[80px] rounded-full"></div>
                        <div className="relative w-56 h-56 rounded-full border-[6px] border-emerald-500/10 flex items-center justify-center bg-slate-950/40 shadow-2xl">
                          <div className="text-center">
                            <span className="block text-4xl font-black text-emerald-400 mb-2 font-mono tracking-tighter">{elapsedTime}</span>
                            <span className="text-[10px] font-black text-emerald-400/60 uppercase tracking-[0.3em] ml-1">Live Duration</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 p-16 flex flex-col justify-center">
                    <header className="flex justify-between items-start mb-14">
                      <div className="space-y-2">
                        <span className="badge badge-success px-4 bg-brand-500/10 border-brand-500/20 text-brand-500">Security Authenticated</span>
                        <h2 className="text-4xl font-black tracking-tighter uppercase text-gradient">{activeBooking.booking_status}</h2>
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-2 opacity-60">TXN_ID: {activeBooking.booking_id.slice(0, 18)}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest block mb-2">Assigned Unit</span>
                        <span className="text-5xl font-black text-white leading-none">{activeBooking.slot?.slot_number}</span>
                      </div>
                    </header>

                    <div className="grid grid-cols-2 gap-10 mb-12">
                      <div className="space-y-2">
                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest block">Facility Logistics</span>
                        <p className="text-white font-black text-lg leading-tight uppercase tracking-tight">{activeBooking.parking_area_name || 'Designated Area'}</p>
                        <p className="text-sm text-slate-500 font-medium">{activeBooking.parking_address || 'Encrypted Location'}</p>
                      </div>
                      <div className="space-y-2">
                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest block">Registered Vessel</span>
                        <p className="text-white font-black text-lg leading-tight uppercase tracking-tight">{activeBooking.vehicle_number}</p>
                        <div className="flex items-center gap-2">
                          <span className="badge bg-slate-800 border-white/5 text-[9px] py-1">{activeBooking.vehicle_type}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      {activeBooking.booking_status === 'reserved' || activeBooking.booking_status === 'blocked' ? (
                        <button onClick={handleCheckIn} className="btn-apex w-full py-5 text-xl font-black shadow-2xl">
                          REQUEST SITE ENTRY <ArrowRight size={22} className="ml-2" />
                        </button>
                      ) : activeBooking.booking_status === 'confirmed' ? (
                        <button onClick={handleCheckout} className="btn-apex bg-slate-800 hover:bg-slate-700 w-full py-5 text-xl font-black border border-white/10">
                          <CreditCard size={22} className="mr-2" /> INITIATE CHECKOUT
                        </button>
                      ) : (
                        <div className="bg-slate-950/60 border border-white/5 p-8 rounded-2xl text-center space-y-4 shadow-inner">
                          <Activity size={32} className="text-brand-500 mx-auto animate-pulse" />
                          <div className="space-y-1">
                            <p className="text-white font-black uppercase tracking-tight">Entry Verification Pending</p>
                            <p className="text-xs text-slate-500 font-medium">Site administrator is reviewing your entry request.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-40 border-2 border-dashed border-slate-900 rounded-[2.5rem] bg-slate-900/[0.02]">
                <div className="w-24 h-24 bg-slate-950 rounded-[2rem] flex items-center justify-center mx-auto mb-8 border border-white/5 shadow-2xl">
                  <Activity size={40} className="text-slate-800" />
                </div>
                <h2 className="text-2xl font-black uppercase tracking-tight mb-2">No Active Logistics</h2>
                <p className="text-slate-500 max-w-sm mx-auto font-medium">Identify a premium parking sector in the "Spot Finder" registry to broadcast a new reservation request.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'vehicles' && (
          <div className="animate-fade-in space-y-10 max-w-5xl mx-auto">
            <header className="flex justify-between items-end">
              <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tighter text-gradient uppercase">Vessel Registry</h1>
                <p className="text-slate-400 font-medium">Manage and verify all your registered vehicles for secure parking.</p>
              </div>
              <button onClick={() => setShowVehicleModal(true)} className="btn-apex px-6 py-3 flex items-center gap-2">
                <Plus size={20} /> REGISTER NEW VESSEL
              </button>
            </header>

            <div className="grid grid-cols-2 gap-6">
              {vehicles.length > 0 ? vehicles.map((v: any) => (
                <div key={v.vehicle_id} className="apex-card p-8 border-white/5 bg-slate-900/40 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500/5 blur-3xl rounded-full -mr-10 -mt-10 group-hover:bg-brand-500/10 transition-all"></div>
                  <div className="flex items-center gap-8 relative z-10">
                    <div className="w-20 h-20 bg-slate-950 rounded-3xl flex items-center justify-center text-slate-700 group-hover:text-brand-500 group-hover:bg-brand-500/10 border border-white/5 transition-all">
                      <Car size={40} />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-3xl font-black uppercase tracking-tighter">{v.vehicle_number}</h4>
                      <div className="flex items-center gap-4">
                        <span className="badge bg-slate-800 border-white/5 text-[10px] px-3 font-black text-slate-400 capitalize">{v.vehicle_type}</span>
                        {v.fastag_id && <span className="text-[10px] font-black text-brand-success/60 uppercase tracking-widest flex items-center gap-1"><Shield size={12} /> Fastag Active</span>}
                      </div>
                    </div>
                  </div>
                  <div className="mt-8 pt-6 border-t border-white/5 flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-600">
                    <span>Registry ID: {v.vehicle_id.slice(0, 8)}</span>
                    <span className="text-brand-500 cursor-pointer hover:text-brand-400 transition-colors">Operational History</span>
                  </div>
                </div>
              )) : (
                <div className="col-span-2 text-center py-40 border-2 border-dashed border-slate-900 rounded-[2.5rem] bg-slate-900/[0.02]">
                  <div className="w-24 h-24 bg-slate-950 rounded-[2rem] flex items-center justify-center mx-auto mb-8 border border-white/5">
                    <Car size={40} className="text-slate-800" />
                  </div>
                  <h2 className="text-2xl font-black uppercase tracking-tight mb-2">Registry Void</h2>
                  <p className="text-slate-500 max-w-sm mx-auto font-medium">No vessels detected in the database linked to your credentials.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="animate-fade-in space-y-10 max-w-5xl mx-auto">
            <header>
              <h1 className="text-4xl font-black tracking-tighter text-gradient uppercase">Transaction Audit</h1>
              <p className="text-slate-400 font-medium">Verified logs and billing records of past parking operational sessions.</p>
            </header>

            <div className="grid gap-4">
              {history.length === 0 ? (
                <div className="apex-card text-center py-32 border-dashed border-slate-900 bg-transparent opacity-40">
                  <List size={48} className="mx-auto mb-4 text-slate-700" />
                  <p className="font-black uppercase tracking-[0.2em] text-xs">Registry Clean: No verified logs found</p>
                </div>
              ) : history.map((h: any) => (
                <div key={h.booking_id} className="apex-card p-6 flex justify-between items-center group hover:bg-slate-900/60 border-white/5">
                  <div className="flex items-center gap-8">
                    <div className="w-16 h-16 bg-slate-950 rounded-2xl flex items-center justify-center text-slate-700 group-hover:text-brand-500 group-hover:bg-brand-500/10 transition-all border border-white/5">
                      <Car size={32} />
                    </div>
                    <div className="space-y-1.5">
                      <h4 className="text-xl font-black uppercase tracking-tight">{h.parking_area_name || 'Secure Operational Session'}</h4>
                      <div className="flex items-center gap-6 text-[10px] text-slate-600 uppercase font-black tracking-[0.15em]">
                        <span className="flex items-center gap-2 text-slate-500"><Clock size={12} className="text-brand-500" /> {new Date(h.booking_time).toLocaleDateString()}</span>
                        <span className="text-slate-500">Unit: {h.slot_number || 'S-Grid'}</span>
                        <span className="text-slate-500">Vessel: {h.vehicle_number}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right space-y-2">
                    <span className="text-3xl font-black block text-gradient leading-none">${h.total_amount || '0.00'}</span>
                    <span className={`badge ${h.booking_status === 'completed' ? 'badge-success' : 'badge-warning'} opacity-80 backdrop-blur-none`}>{h.booking_status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* --- ELITE VEHICLE MODAL --- */}
      {showVehicleModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-2xl flex items-center justify-center z-[100] p-6">
          <div className="apex-card w-full max-w-md animate-fade-in relative overflow-hidden bg-slate-900 border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.8)]">
            <header className="flex justify-between items-center mb-10 pb-6 border-b border-white/5">
              <div className="space-y-0.5">
                <h2 className="text-2xl font-black tracking-tighter uppercase text-gradient">Vessel Registry</h2>
                <p className="text-[9px] text-brand-500 font-black uppercase tracking-[0.3em]">Network Authorization Module</p>
              </div>
              <button
                onClick={() => setShowVehicleModal(false)}
                className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center transition border border-white/5 text-slate-500 hover:text-white"
              >
                <X size={20} />
              </button>
            </header>

            <form onSubmit={handleAddVehicle} className="space-y-6">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Asset Identifier (Number Plate)</label>
                <div className="relative">
                  <Car className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input type="text" placeholder="MH01BK1234" className="apex-input pl-12 uppercase" onChange={e => setVehicleForm({ ...vehicleForm, vehicle_number: e.target.value.toUpperCase() })} required />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Vessel Classification</label>
                <select className="apex-input bg-slate-950 font-sans" onChange={e => setVehicleForm({ ...vehicleForm, vehicle_type: e.target.value })}>
                  <option value="car">Four-Wheeler (Executive)</option>
                  <option value="bike">Two-Wheeler (Rapid)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Digital Linkage (Fastag ID - Opt)</label>
                <input type="text" placeholder="FTG-9988-X" className="apex-input" onChange={e => setVehicleForm({ ...vehicleForm, fastag_id: e.target.value })} />
              </div>

              <button type="submit" className="btn-apex w-full py-5 text-xl font-black mt-4 shadow-indigo">
                REGISTER VESSEL <ArrowRight size={20} className="ml-2" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
