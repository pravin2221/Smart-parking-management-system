import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Shield, MapPin, List, DollarSign, Activity, Trash2, Edit, Plus } from 'lucide-react';
import '../App.css';

const AdminDashboard = () => {
  const [parkingAreas, setParkingAreas] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [showAddArea, setShowAddArea] = useState(false);
  const [newArea, setNewArea] = useState({
    area_name: '', area_latitude: 0, area_longitude: 0, parking_type: 'normal_land', total_slots: 10, owner_id: ''
  });

  const fetchData = async () => {
    try {
      const { data: areas } = await axios.get('http://localhost:8000/api/admin/parking/all');
      const { data: bookingData } = await axios.get('http://localhost:8000/api/admin/bookings/all');
      setParkingAreas(areas);
      setBookings(bookingData);
    } catch (e) { console.error("Admin fetch failed", e); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreateArea = async (e: React.FormEvent) => {
    e.preventDefault();
    await axios.post('http://localhost:8000/api/admin/parking/create', newArea);
    setShowAddArea(false);
    fetchData();
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10">
      <div className="flex justify-between items-center">
        <h1 className="text-4xl font-black flex items-center gap-3">
          <Shield className="text-primary" size={40} /> SYSTEM ADMIN
        </h1>
        <div className="flex gap-4">
          <button className="btn-primary flex items-center gap-2" onClick={() => setShowAddArea(true)}>
            <Plus size={20} /> Create Parking Area
          </button>
        </div>
      </div>

      {/* --- STATS --- */}
      <div className="grid grid-cols-4 gap-6">
        <div className="glass-card flex flex-col items-center">
          <MapPin size={32} className="text-primary mb-2" />
          <span className="text-3xl font-bold">{parkingAreas.length}</span>
          <span className="text-xs uppercase opacity-60">Total Areas</span>
        </div>
        <div className="glass-card flex flex-col items-center">
          <List size={32} className="text-secondary mb-2" />
          <span className="text-3xl font-bold">{parkingAreas.reduce((acc, a) => acc + a.total_slots, 0)}</span>
          <span className="text-xs uppercase opacity-60">Total Capacity</span>
        </div>
        <div className="glass-card flex flex-col items-center">
          <Activity size={32} className="text-emerald-500 mb-2" />
          <span className="text-3xl font-bold">{bookings.length}</span>
          <span className="text-xs uppercase opacity-60">Total Bookings</span>
        </div>
        <div className="glass-card flex flex-col items-center">
          <DollarSign size={32} className="text-indigo-400 mb-2" />
          <span className="text-3xl font-bold">$1,240</span>
          <span className="text-xs uppercase opacity-60">Total Revenue</span>
        </div>
      </div>

      {/* --- BOOKINGS MANAGEMENT --- */}
      <div className="glass-card space-y-6">
        <h2 className="text-2xl font-bold border-b border-white/10 pb-4">All Bookings</h2>
        <div className="grid gap-4">
          {bookings.map(booking => (
            <div key={booking.booking_id} className="flex justify-between items-center bg-black/20 p-4 rounded-xl border border-white/5">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center font-bold">
                  B
                </div>
                <div>
                  <p className="font-bold">Booking {booking.booking_id.slice(0,8)}</p>
                  <p className="text-xs opacity-60">User: {booking.user_id} • Slot: {booking.slot_id} • Status: {booking.booking_status}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className={`px-3 py-1 rounded-full text-[10px] uppercase font-bold ${booking.booking_status === 'confirmed' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                  {booking.booking_status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- ADD AREA MODAL --- */}
      {showAddArea && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[1000] p-4 text-white">
          <div className="glass-card w-full max-w-md p-10 relative">
            <h2 className="text-2xl font-bold mb-6">Create New Parking Area</h2>
            <form onSubmit={handleCreateArea} className="space-y-4">
              <input type="text" placeholder="Area Name" className="w-full bg-white/10 p-4 rounded-xl text-white outline-none" onChange={e => setNewArea({...newArea, area_name: e.target.value})} required />
              <div className="grid grid-cols-2 gap-4">
                <input type="number" step="any" placeholder="Latitude" className="w-full bg-white/10 p-4 rounded-xl text-white outline-none" onChange={e => setNewArea({...newArea, area_latitude: parseFloat(e.target.value)})} required />
                <input type="number" step="any" placeholder="Longitude" className="w-full bg-white/10 p-4 rounded-xl text-white outline-none" onChange={e => setNewArea({...newArea, area_longitude: parseFloat(e.target.value)})} required />
              </div>
              <select className="w-full bg-white/10 p-4 rounded-xl text-white outline-none" onChange={e => setNewArea({...newArea, parking_type: e.target.value as any})} required>
                <option value="normal_land" className="text-slate-900">Normal Land</option>
                <option value="multi_level" className="text-slate-900">Multi Level</option>
              </select>
              <input type="number" placeholder="Total Slots" className="w-full bg-white/10 p-4 rounded-xl text-white outline-none" onChange={e => setNewArea({...newArea, total_slots: parseInt(e.target.value)})} required />
              <button type="submit" className="btn-primary w-full py-4 text-lg font-bold">Initialize Parking Area</button>
              <button type="button" onClick={() => setShowAddArea(false)} className="w-full py-4 opacity-70">Cancel</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
