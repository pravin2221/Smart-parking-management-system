import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { supabase } from '../lib/supabaseClient';
import { MapPin, Car, Shield, List, Clock, CheckCircle, Activity, LayoutGrid, History, Navigation, Plus, X } from 'lucide-react';
import '../App.css';

const UserDashboard = () => {
  const [parkingAreas, setParkingAreas] = useState<any[]>([]);
  const [selectedArea, setSelectedArea] = useState<any>(null);
  const [slots, setSlots] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<string>("");
  const [history, setHistory] = useState<any[]>([]);
  const [activeBooking, setActiveBooking] = useState<any>(null);
  const [countdown, setCountdown] = useState("00:00");
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [vehicleForm, setVehicleForm] = useState({
    vehicle_number: "",
    vehicle_type: "car",
    fastag_id: ""
  });
  const [message, setMessage] = useState("");

  const fetchData = async () => {
    try {
      const userId = localStorage.getItem('user_id');
      if (!userId) return;

      const { data: areas } = await axios.get('http://localhost:8000/api/users/parking/nearby');
      setParkingAreas(areas);
      
      const { data: userVehicles } = await axios.get(`http://localhost:8000/api/vehicles/user/${userId}`);
      setVehicles(userVehicles);
      if (userVehicles.length > 0 && !selectedVehicle) setSelectedVehicle(userVehicles[0].vehicle_id);

      // Fetch active booking
      try {
        const { data: active } = await axios.get(`http://localhost:8000/api/bookings/active/${userId}`);
        setActiveBooking(active);
      } catch (e) {
        setActiveBooking(null);
      }

      // Fetch booking history
      try {
        const { data: hist } = await axios.get(`http://localhost:8000/api/bookings/history/${userId}`);
        setHistory(hist);
      } catch (e) {
        setHistory([]);
      }
    } catch (e) { console.error("User fetch failed", e); }
  };

  useEffect(() => {
    fetchData();
    const channel = supabase.channel('user-realtime').on('postgres_changes', 
      { event: '*', schema: 'public', table: 'Slot' }, (p) => {
        if (selectedArea && (p.new as any).area_id === selectedArea.area_id) {
          setSlots(prev => prev.map(s => s.slot_id === (p.new as any).slot_id ? (p.new as any) : s));
        }
      }
    ).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [selectedArea]);

  useEffect(() => {
    if (selectedArea) {
      axios.get(`http://localhost:8000/api/slots/area/${selectedArea.area_id}`).then(r => setSlots(r.data));
    }
  }, [selectedArea]);

  // Countdown timer for active booking
  useEffect(() => {
    if (!activeBooking) return;
    
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const expiry = new Date(activeBooking.slot.block_expiry_time).getTime();
      const diff = expiry - now;
      
      if (diff <= 0) {
        setCountdown("00:00");
        setActiveBooking(null);
        fetchData(); // Refresh to check status
        return;
      }
      
      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setCountdown(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
    }, 1000);
    
    return () => clearInterval(interval);
  }, [activeBooking]);

  const handleBookSlot = async (slotId: string) => {
    const userId = localStorage.getItem('user_id');
    if (!userId) return alert("Please login first!");
    if (!selectedVehicle) return alert("Please add a vehicle first!");
    try {
      setMessage("Blocking slot...");
      const response = await axios.post('http://localhost:8000/api/slots/block', {
        slot_id: slotId,
        user_id: userId,
        vehicle_id: selectedVehicle,
        user_lat: 12.9716, // Mock Bengaluru Location
        user_lng: 77.5946
      });
      setActiveBooking(response.data);
      setMessage("Success! Slot Blocked for 3 minutes.");
      setTimeout(() => setMessage(""), 5000);
    } catch (e: any) {
      alert(e.response?.data?.detail || "Booking failed");
      setMessage("");
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const userId = localStorage.getItem('user_id');
    if (!userId) return alert("Please login first!");

    try {
      const vehicleData = {
        ...vehicleForm,
        user_id: userId
      };
      await axios.post('http://localhost:8000/api/users/vehicle/add', vehicleData);
      setShowVehicleModal(false);
      setVehicleForm({ vehicle_number: "", vehicle_type: "car", fastag_id: "" });
      fetchData(); // Refresh vehicle list
      alert("Vehicle added successfully!");
    } catch (e: any) {
      alert(e.response?.data?.detail || "Failed to add vehicle");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-black flex items-center gap-3 font-heading uppercase tracking-tight">
            <Navigation className="text-primary" size={40} /> HELLO, CUSTOMER
          </h1>
          <p className="opacity-60 mt-2 font-medium">Find and book your parking spot in seconds.</p>
        </div>
        <div className="glass-card flex items-center gap-4 py-3 px-8 border-primary/30">
          <Car className="text-primary" size={24} />
          <div className="flex flex-col">
            <span className="text-[10px] uppercase opacity-60 font-bold">Active Vehicle</span>
            <select 
              value={selectedVehicle}
              onChange={e => setSelectedVehicle(e.target.value)}
              className="bg-transparent border-none text-white outline-none font-black text-lg p-0"
            >
              {vehicles.map(v => <option key={v.vehicle_id} value={v.vehicle_id} className="text-slate-900">{v.vehicle_number} ({v.vehicle_type})</option>)}
              {vehicles.length === 0 && <option className="text-slate-900">No Vehicle Found</option>}
            </select>
          </div>
          <button 
            onClick={() => setShowVehicleModal(true)}
            className="ml-4 p-2 bg-primary/20 hover:bg-primary/30 rounded-lg transition"
            title="Add Vehicle"
          >
            <Plus size={20} className="text-primary" />
          </button>
        </div>
      </div>

      {activeBooking && (
        <div className="bg-primary/10 border border-primary/40 p-6 rounded-2xl flex justify-between items-center animate-pulse-subtle">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
              <Clock className="text-white" size={28} />
            </div>
            <div>
              <p className="font-black text-xl">SLOT {activeBooking.slot_id.slice(0,4).toUpperCase()} BLOCKED</p>
              <p className="opacity-70 text-sm">Please arrive at the parking area within <span className="text-primary font-bold">3 minutes</span> to confirm entry.</p>
            </div>
          </div>
          <div className="text-3xl font-black text-primary">{countdown}</div>
        </div>
      )}

      <div className="grid grid-cols-12 gap-8">
        {/* --- LEFT: NEARBY & HISTORY --- */}
        <div className="col-span-4 space-y-8">
          <div className="glass-card">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2 font-heading"><LayoutGrid size={20} className="text-primary" /> Nearby Areas</h2>
            <div className="space-y-3">
              {parkingAreas.map(area => (
                <div 
                  key={area.area_id} 
                  onClick={() => setSelectedArea(area)}
                  className={`p-5 rounded-2xl cursor-pointer border transition flex justify-between items-center ${selectedArea?.area_id === area.area_id ? 'bg-primary/20 border-primary' : 'bg-black/20 border-white/5 hover:border-white/20'}`}
                >
                  <div>
                    <p className="font-bold text-lg">{area.area_name}</p>
                    <p className="text-xs opacity-60 flex items-center gap-1 mt-1"><MapPin size={12}/>Within 500m • {area.parking_type.toUpperCase()}</p>
                  </div>
                  <Shield size={20} className={selectedArea?.area_id === area.area_id ? "text-primary" : "opacity-20"} />
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2 font-heading"><History size={20} className="text-secondary" /> Booking History</h2>
          <div className="space-y-3">
            {history.length > 0 ? history.map(booking => (
              <div key={booking.booking_id} className="p-4 rounded-2xl bg-black/20 border border-white/5">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-bold text-sm">{booking.booking_time.split('T')[0]}</p>
                    <p className="text-xs opacity-60">Slot {booking.slot?.slot_number || 'N/A'} • {booking.booking_status}</p>
                  </div>
                  <CheckCircle size={16} className="text-emerald-500" />
                </div>
              </div>
            )) : (
              <div className="opacity-40 text-center py-10">
                <Activity size={40} className="mx-auto mb-4" />
                <p className="text-sm">No past bookings found.</p>
              </div>
            )}
          </div>
          </div>
        </div>

        {/* --- RIGHT: SLOT SELECTION --- */}
        <div className="col-span-8">
          {selectedArea ? (
            <div className="glass-card">
              <div className="flex justify-between items-center mb-8 border-b border-white/10 pb-6">
                <div>
                  <h2 className="text-2xl font-black font-heading uppercase tracking-widest leading-none text-primary">
                    {selectedArea.area_name}
                  </h2>
                  <p className="opacity-60 text-xs mt-2 uppercase font-bold tracking-widest">Select a slot to block</p>
                </div>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-500"></div> <span className="text-[10px] uppercase font-bold">Available</span></div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-500"></div> <span className="text-[10px] uppercase font-bold">Occupied</span></div>
                </div>
              </div>
              
              <div className="parking-grid">
                {slots.map(slot => (
                  <div 
                    key={slot.slot_id} 
                    className={`slot glass-card h-32 group cursor-pointer ${slot.status}`}
                    onClick={() => slot.status === 'available' && handleBookSlot(slot.slot_id)}
                  >
                    <div className="flex flex-col items-center justify-center h-full transition group-hover:scale-110">
                      <Shield size={28} className="mb-2 opacity-50" />
                      <span className="text-2xl font-black">{slot.slot_number}</span>
                      <span className="text-[10px] uppercase font-bold mt-1 opacity-60">{slot.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="glass-card flex flex-col items-center justify-center py-32 text-center border-dashed border-white/10">
              <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
                <MapPin size={40} className="opacity-30" />
              </div>
              <h2 className="text-2xl font-black uppercase tracking-widest font-heading">Find Your Parking</h2>
              <p className="opacity-50 mt-2 max-w-xs">Select a parking area from the left to view real-time availability and block your spot.</p>
            </div>
          )}
        </div>
      </div>

      {/* Vehicle Add Modal */}
      {showVehicleModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass-card p-8 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-black font-heading uppercase tracking-widest">Add Vehicle</h2>
              <button 
                onClick={() => setShowVehicleModal(false)}
                className="p-2 hover:bg-white/10 rounded-lg transition"
              >
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleAddVehicle} className="space-y-5">
              <div className="input-group">
                <Car className="input-icon" size={20} />
                <input 
                  type="text" 
                  placeholder="Vehicle Number (e.g., KA01AB1234)" 
                  value={vehicleForm.vehicle_number}
                  onChange={e => setVehicleForm({...vehicleForm, vehicle_number: e.target.value.toUpperCase()})}
                  required 
                />
              </div>

              <div className="input-group">
                <Shield className="input-icon" size={20} />
                <select 
                  value={vehicleForm.vehicle_type}
                  onChange={e => setVehicleForm({...vehicleForm, vehicle_type: e.target.value})}
                  className="w-full bg-black/20 p-4 rounded-xl text-white outline-none pl-12"
                >
                  <option value="car" className="text-slate-900">Car</option>
                  <option value="bike" className="text-slate-900">Bike</option>
                  <option value="truck" className="text-slate-900">Truck</option>
                  <option value="bus" className="text-slate-900">Bus</option>
                </select>
              </div>

              <div className="input-group">
                <input 
                  type="text" 
                  placeholder="FASTag ID (Optional)" 
                  value={vehicleForm.fastag_id}
                  onChange={e => setVehicleForm({...vehicleForm, fastag_id: e.target.value})}
                  className="pl-6"
                />
              </div>

              <button type="submit" className="btn-primary w-full py-4 text-lg font-bold mt-6">
                Add Vehicle
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
