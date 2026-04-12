import React, { useEffect, useState } from 'react';
import axios from '../services/api';
import { Warehouse, DollarSign, Activity, List, Users, Clock, Bell, Check, X, Shield, Plus, Navigation, LogOut, LayoutGrid, ArrowRight, Car, MapPin, ChevronLeft, ChevronRight, TrendingUp, Power, Globe, PlusCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { notify } from '../components/Notification';
import '../App.css';

const OwnerDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [parkingArea, setParkingArea] = useState<any>(null);
  const [allAreas, setAllAreas] = useState<any[]>([]);
  const [selectedAreaId, setSelectedAreaId] = useState<string>('');
  const [slots, setSlots] = useState<any[]>([]);
  const [checkinRequests, setCheckinRequests] = useState<any[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newArea, setNewArea] = useState({
    area_name: '', address: '', area_latitude: 12.9716, area_longitude: 77.5946,
    parking_type: 'normal_land', total_slots: 10, price_per_hour: 50, fine_per_min: 2, grace_time: 10
  });
  const navigate = useNavigate();

  const fetchData = async () => {
    try {
      const { data: areas } = await axios.get('/owners/parking/all');
      setAllAreas(areas);
      
      if (areas.length > 0) {
        const currentAreaId = selectedAreaId || areas[0].area_id;
        if (!selectedAreaId) setSelectedAreaId(currentAreaId);
        
        const area = areas.find((a: any) => a.area_id === currentAreaId);
        if (area) {
          setParkingArea(area);
          const { data: areaSlots } = await axios.get(`/slots/area/${currentAreaId}`);
          setSlots(areaSlots);
        }
      } else {
        setParkingArea(null);
        setSlots([]);
      }

      const { data: requests } = await axios.get('/owners/parking/requests');
      setCheckinRequests(requests);
    } catch (e: any) {
      if (e.response?.status === 412) {
        notify(e.response.data.detail, 'error');
      }
      console.error("Owner sync failed", e);
    }
  };

  const handleToggleStatus = async () => {
    if (!parkingArea) return;
    try {
      const { data } = await axios.put(`/owners/parking/${parkingArea.area_id}/toggle-status`);
      setParkingArea({ ...parkingArea, is_online: data.is_online });
      notify(data.message, 'info');
      fetchData();
    } catch (e) {
      notify("Status toggle failed.", 'error');
    }
  };

  const handleAddArea = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Backend now handles owner_id from token, so we just send newArea
      await axios.post('/owners/parking/create', newArea);
      notify("New sector registered successfully.", 'success');
      setShowAddModal(false);
      // Wait a moment for DB sync then refresh
      setTimeout(fetchData, 500);
    } catch (e: any) {
      notify(e.response?.data?.detail || "Registry failed. Check database sync.", 'error');
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Polling for requests
    return () => clearInterval(interval);
  }, [selectedAreaId]);

  const handleConfirmCheckin = async (bookingId: string) => {
    try {
      await axios.post(`/owners/parking/confirm-checkin/${bookingId}`);
      notify("Operational Alert: Check-in verified and slot status updated.", 'success');
      fetchData();
    } catch (e) { notify("Command failed: Signal lost.", 'error'); }
  };

  const handleDenyCheckin = async (bookingId: string) => {
    try {
      await axios.post(`/owners/parking/deny-checkin/${bookingId}`);
      notify("Operational Alert: Entry denied and slot released.", 'info');
      fetchData();
    } catch (e) { notify("Command failed.", 'error'); }
  };

  const logout = () => { localStorage.clear(); navigate('/login'); };

  return (
    <div className="min-h-screen bg-deep text-slate-100 flex overflow-hidden font-outfit">
      <div className="bg-apex-gradient"></div>

      {/* --- TOP NAVIGATION BAR --- */}
      <nav className="apex-top-nav">
        <div className="flex items-center gap-4 mr-12">
          <div className="w-10 h-10 rounded-xl bg-brand-success shadow-lg shadow-brand-success/20 flex items-center justify-center">
            <Warehouse className="text-white" size={24} />
          </div>
          <span className="text-xl font-black tracking-tight text-gradient">Site Control</span>
        </div>

        <div className="flex-1 flex justify-center nav-group">
          <div className="apex-card py-2 px-5 bg-slate-900/60 border-indigo-500/20 flex items-center gap-4 hover:border-indigo-500/40 transition-all shadow-[0_0_15px_rgba(99,102,241,0.05)] mr-8">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-500">
              <MapPin size={16} />
            </div>
            <div className="flex flex-col">
              <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-tight">Active Land</span>
              <select
                value={selectedAreaId}
                onChange={e => setSelectedAreaId(e.target.value)}
                className="bg-transparent text-[11px] font-bold text-white outline-none cursor-pointer pr-4"
              >
                {allAreas.map(area => (
                  <option key={area.area_id} value={area.area_id} className="bg-slate-950 text-white">{area.area_name}</option>
                ))}
              </select>
            </div>
            <button onClick={() => setShowAddModal(true)} className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500 hover:text-white transition-all flex items-center justify-center border border-indigo-500/30">
              <Plus size={14} />
            </button>
          </div>

          <button onClick={() => setActiveTab('overview')} className={`nav-item-top ${activeTab === 'overview' ? 'active' : ''}`}>
            <TrendingUp size={18} /> <span>Live Analytics</span>
          </button>
          <button onClick={() => setActiveTab('requests')} className={`nav-item-top relative ${activeTab === 'requests' ? 'active' : ''}`}>
            <Bell size={18} /> <span>Arrival Queue</span>
            {checkinRequests.length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-brand-success rounded-full flex items-center justify-center text-[10px] text-white font-black animate-pulse">
                {checkinRequests.length}
              </span>
            )}
          </button>
          <button onClick={() => setActiveTab('slots')} className={`nav-item-top ${activeTab === 'slots' ? 'active' : ''}`}>
            <LayoutGrid size={18} /> <span>Sensor Map</span>
          </button>
        </div>

        <button onClick={logout} className="logout-btn-top">
          <LogOut size={18} /> <span>Sign Out</span>
        </button>
      </nav>

      {/* --- ELITE OWNER CONTENT --- */}
      <main className="dashboard-main relative z-10 transition-all duration-300">

        {activeTab === 'overview' && (
          <div className="animate-fade-in space-y-10">
            <header className="flex justify-between items-end">
              <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tighter text-gradient uppercase">Operational Command</h1>
                <p className="text-slate-400 font-medium">Real-time status of {parkingArea?.area_name || 'your designated site'}.</p>
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={handleToggleStatus}
                  className={`apex-card py-3 px-6 border-white/10 flex items-center gap-4 transition-all group ${parkingArea?.is_online ? 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30' : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/30'}`}
                >
                  <div className={`w-2 h-2 rounded-full animate-pulse ${parkingArea?.is_online ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                  <span className={`text-[10px] font-black uppercase tracking-widest ${parkingArea?.is_online ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {parkingArea?.is_online ? 'Broadcast: Online' : 'Status: Offline'}
                  </span>
                  <Power size={14} className={parkingArea?.is_online ? 'text-emerald-500' : 'text-rose-500'} />
                </button>
              </div>
            </header>

            <div className="grid grid-cols-3 gap-8">
              <div className="apex-card flex items-center gap-6 group hover:border-brand-success/20 transition-all">
                <div className="w-16 h-16 bg-brand-success/10 rounded-2xl flex items-center justify-center text-brand-success shadow-lg shadow-brand-success/5 group-hover:scale-110 transition-transform">
                  <DollarSign size={32} />
                </div>
                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">Projected Revenue</h4>
                  <p className="text-4xl font-black text-white leading-none tracking-tight">${slots.filter(s => s.status === 'occupied').length * (parkingArea?.price_per_hour || 0)}</p>
                </div>
              </div>

              <div className="apex-card flex items-center gap-6 group hover:border-brand-success/20 transition-all">
                <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-500 shadow-lg shadow-blue-500/5 group-hover:scale-110 transition-transform">
                  <Activity size={32} />
                </div>
                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">Active Latency</h4>
                  <p className="text-4xl font-black text-white leading-none tracking-tight">{slots.filter(s => s.status === 'occupied').length} / {slots.length}</p>
                </div>
              </div>

              <div className="apex-card flex items-center gap-6 group hover:border-brand-success/20 transition-all">
                <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-500 shadow-lg shadow-amber-500/5 group-hover:scale-110 transition-transform">
                  <Bell size={32} />
                </div>
                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">Queue Depth</h4>
                  <p className="text-4xl font-black text-white leading-none tracking-tight">{checkinRequests.length}</p>
                </div>
              </div>
            </div>

            <div className="apex-card p-10 bg-slate-900/30 border-white/10">
              <div className="flex justify-between items-start mb-12">
                <div className="space-y-1">
                  <h3 className="text-2xl font-black tracking-tight text-gradient uppercase">Site Logistics</h3>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Global Status Registry</p>
                </div>
                <div className="flex gap-4">
                  <span className="badge badge-success px-4 bg-brand-success/10 border-brand-success/20">Active Monitoring</span>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-10">
                <div className="col-span-8 flex flex-col justify-center space-y-8">
                  <div className="grid grid-cols-2 gap-8">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-600 block mb-2">Facility Name</label>
                      <p className="text-xl font-black text-white uppercase tracking-tight">{parkingArea?.area_name}</p>
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-600 block mb-2">Base Pricing</label>
                      <p className="text-xl font-black text-white uppercase tracking-tight">${parkingArea?.price_per_hour}<span className="text-xs text-slate-500 ml-1">/ HOUR</span></p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-600 block mb-2">Location Coordinates</label>
                    <p className="text-sm font-medium text-slate-400 flex items-center gap-2"><MapPin size={16} className="text-brand-success" /> {parkingArea?.address}</p>
                  </div>
                </div>
                <div className="col-span-4 bg-slate-950/40 p-10 rounded-[2.5rem] border border-white/5 flex items-center justify-center">
                  <div className="text-center">
                    <span className="block text-6xl font-black text-brand-success tracking-tighter mb-2">{slots.filter(s => s.status === 'available').length}</span>
                    <span className="text-[10px] font-black text-brand-success/60 uppercase tracking-[0.3em] block">Vacant Units</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="animate-fade-in space-y-10 max-w-5xl mx-auto pt-6">
            <header className="flex justify-between items-center mb-12">
              <div>
                <h1 className="text-4xl font-black tracking-tighter text-gradient uppercase">Arrival Flow</h1>
                <p className="text-slate-400 font-medium tracking-tight">Vessels awaiting manual authorization for site entry.</p>
              </div>
              <div className="w-14 h-14 bg-brand-success/10 rounded-2xl flex items-center justify-center text-brand-success shadow-xl shadow-brand-success/5 border border-brand-success/20">
                <Bell size={28} />
              </div>
            </header>

            <div className="grid gap-6">
              {checkinRequests.length > 0 ? checkinRequests.map((req: any) => (
                <div key={req.booking_id} className="apex-card border-white/5 bg-slate-900/60 p-8 flex justify-between items-center group hover:bg-slate-900 transition-all">
                  <div className="flex items-center gap-10">
                    <div className="relative">
                      <div className="w-20 h-20 bg-slate-950 rounded-3xl flex items-center justify-center text-slate-700 group-hover:text-brand-success group-hover:bg-brand-success/10 border border-white/5 transition-all">
                        <Car size={36} />
                      </div>
                      <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-slate-950 flex items-center justify-center border border-white/10 group-hover:border-brand-success/40">
                        <Navigation size={14} className="text-brand-success" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-4">
                        <h4 className="text-2xl font-black uppercase tracking-tight">{req.vehicle_number}</h4>
                        <span className="badge bg-slate-800 border-white/5 text-[10px] px-3 font-black">{req.vehicle_type}</span>
                      </div>
                      <div className="flex items-center gap-8">
                        <div className="flex items-center gap-2 text-slate-500 font-black text-[10px] uppercase tracking-widest"><Shield size={14} className="text-brand-success" /> Unit: {req.slot?.slot_number}</div>
                        <div className="flex items-center gap-2 text-slate-500 font-black text-[10px] uppercase tracking-widest"><Clock size={14} className="text-slate-700" /> Since {new Date(req.booking_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <button
                      onClick={() => handleDenyCheckin(req.booking_id)}
                      className="w-14 h-14 rounded-2xl bg-rose-500/5 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-500/20 transition-all flex items-center justify-center group"
                    >
                      <X size={24} className="group-hover:scale-125 transition-transform" />
                    </button>
                    <button
                      onClick={() => handleConfirmCheckin(req.booking_id)}
                      className="px-8 h-14 rounded-2xl bg-brand-success shadow-lg shadow-brand-success/20 text-white font-black uppercase tracking-widest hover:bg-brand-success/90 transition-all flex items-center gap-3 group"
                    >
                      AUTHORIZE ENTRY <Check size={20} className="group-hover:translate-y-[-2px] transition-transform" />
                    </button>
                  </div>
                </div>
              )) : (
                <div className="text-center py-40 border-2 border-dashed border-slate-900 rounded-[2.5rem] bg-slate-900/[0.02]">
                  <div className="w-24 h-24 bg-slate-950 rounded-[2rem] flex items-center justify-center mx-auto mb-8 border border-white/5">
                    <Users size={40} className="text-slate-800" />
                  </div>
                  <h2 className="text-2xl font-black uppercase tracking-tight mb-2">Command Center Clear</h2>
                  <p className="text-slate-500 max-w-sm mx-auto font-medium tracking-tight">No inbound vessels are currently broadcasting check-in signals for your location.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'slots' && (
          <div className="animate-fade-in space-y-10">
            <header className="flex justify-between items-center mb-10">
              <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tighter text-gradient uppercase">Sensor Map</h1>
                <p className="text-slate-400 font-medium">Real-time occupancy status of the entire inventory grid.</p>
              </div>
              <div className="flex gap-4">
                <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500"></div><span className="text-[9px] font-black uppercase text-slate-500 mt-0.5">Vacant</span></div>
                <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-amber-500"></div><span className="text-[9px] font-black uppercase text-slate-500 mt-0.5">Hold</span></div>
                <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-indigo-500"></div><span className="text-[9px] font-black uppercase text-slate-500 mt-0.5">Active</span></div>
              </div>
            </header>

            <div className="apex-card p-10 bg-slate-900/40 shadow-2xl border-white/10">
              <div className="grid grid-cols-8 gap-5">
                {slots.map(slot => (
                  <div
                    key={slot.slot_id}
                    className={`p-6 rounded-2xl border flex flex-col items-center justify-center transition-all aspect-square ${slot.status === 'available'
                      ? 'bg-emerald-500/5 border-emerald-500/10 text-emerald-500/80'
                      : slot.status === 'reserved'
                        ? 'bg-amber-500/5 border-amber-500/10 text-amber-500/80 shadow-[0_0_20px_rgba(245,158,11,0.05)]'
                        : slot.status === 'occupied'
                          ? 'bg-brand-500 border-brand-500 shadow-lg shadow-brand-500/40 text-white'
                          : 'bg-slate-950/40 border-white/5 text-slate-800 opacity-40'
                      }`}
                  >
                    <span className="text-2xl font-black tracking-tighter leading-none">{slot.slot_number}</span>
                    <span className="text-[8px] font-black uppercase mt-2 tracking-[0.2em]">{slot.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* --- ELITE ADD LAND MODAL --- */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-2xl flex items-center justify-center z-[2000] p-6">
          <div className="apex-card w-full max-w-2xl animate-fade-in relative overflow-hidden bg-slate-900 border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.8)]">
            <header className="flex justify-between items-center mb-10 pb-6 border-b border-white/5">
              <div className="space-y-0.5">
                <h2 className="text-2xl font-black tracking-tighter uppercase text-gradient">New Sector Registry</h2>
                <p className="text-[9px] text-indigo-500 font-black uppercase tracking-[0.3em]">Facility Acquisition Protocol</p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center transition border border-white/5 text-slate-500 hover:text-white"
              >
                <X size={20} />
              </button>
            </header>

            <form onSubmit={handleAddArea} className="grid grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Facility Name</label>
                  <input type="text" placeholder="Central Plaza Parking" className="apex-input" value={newArea.area_name} onChange={e => setNewArea({ ...newArea, area_name: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Street Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                    <input type="text" placeholder="123 Business Way, Metro" className="apex-input pl-12" value={newArea.address} onChange={e => setNewArea({ ...newArea, address: e.target.value })} required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Total Slots</label>
                    <input type="number" className="apex-input" value={newArea.total_slots} onChange={e => setNewArea({ ...newArea, total_slots: parseInt(e.target.value) })} required />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Pricing ($/hr)</label>
                    <input type="number" className="apex-input" value={newArea.price_per_hour} onChange={e => setNewArea({ ...newArea, price_per_hour: parseFloat(e.target.value) })} required />
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Parking Architecture</label>
                  <select className="apex-input bg-slate-950" value={newArea.parking_type} onChange={e => setNewArea({ ...newArea, parking_type: e.target.value })}>
                    <option value="normal_land">Normal Open Land</option>
                    <option value="multi_level">Multi-Level Complex</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Fine ($/min)</label>
                    <input type="number" className="apex-input" value={newArea.fine_per_min} onChange={e => setNewArea({ ...newArea, fine_per_min: parseFloat(e.target.value) })} required />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Grace Time (min)</label>
                    <input type="number" className="apex-input" value={newArea.grace_time} onChange={e => setNewArea({ ...newArea, grace_time: parseInt(e.target.value) })} required />
                  </div>
                </div>
                <button type="submit" className="btn-apex w-full py-5 text-lg font-black mt-4 shadow-indigo">
                  INITIALIZE SECTOR <ArrowRight size={20} className="ml-2" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerDashboard;
