import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Warehouse, DollarSign, Activity, List, Users, Plus, Shield, Clock } from 'lucide-react';
import '../App.css';

const OwnerDashboard = () => {
  const [myAreas, setMyAreas] = useState<any[]>([]);
  const [selectedArea, setSelectedArea] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [newTotalSlots, setNewTotalSlots] = useState(0);

  const fetchData = async () => {
    try {
      // In production, get owner_id from JWT and filter
      const { data: areas } = await axios.get('http://localhost:8000/api/owners/parking/all');
      setMyAreas(areas);
      if (areas.length > 0) setSelectedArea(areas[0]);
    } catch (e) {
      console.error("Owner fetch failed", e);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleUpdateSlots = async () => {
    if (!selectedArea) return;
    await axios.put(`http://localhost:8000/api/owners/parking/${selectedArea.area_id}/update-slots`, { total_slots: newTotalSlots });
    fetchData();
    alert("Slots updated! Available slots synced automatically.");
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10">
      <div className="flex justify-between items-center">
        <h1 className="text-4xl font-black flex items-center gap-3 font-heading">
          <Warehouse className="text-secondary" size={40} /> OWNER PORTAL
        </h1>
        <div className="flex gap-4">
          <button className="btn-primary flex items-center gap-2" onClick={fetchData}>
            <Activity size={20} /> Refresh Analytics
          </button>
        </div>
      </div>

      {/* --- REVENUE & STATS --- */}
      <div className="grid grid-cols-3 gap-6">
        <div className="glass-card flex flex-col items-center border-l-4 border-emerald-500">
          <DollarSign size={32} className="text-emerald-500 mb-2" />
          <span className="text-3xl font-bold">$420</span>
          <span className="text-xs uppercase opacity-60">Total Revenue</span>
        </div>
        <div className="glass-card flex flex-col items-center border-l-4 border-indigo-400">
          <List size={32} className="text-indigo-400 mb-2" />
          <span className="text-3xl font-bold">{selectedArea?.total_slots || 0}</span>
          <span className="text-xs uppercase opacity-60">Selected Slots</span>
        </div>
        <div className="glass-card flex flex-col items-center border-l-4 border-primary">
          <Users size={32} className="text-primary mb-2" />
          <span className="text-3xl font-bold">12</span>
          <span className="text-xs uppercase opacity-60">Active Bookings</span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* --- AREA MANAGEMENT --- */}
        <div className="col-span-4 space-y-6">
          <div className="glass-card">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><List size={20} /> My Parking Areas</h2>
            <div className="space-y-3">
              {myAreas.map(area => (
                <div 
                  key={area.area_id} 
                  onClick={() => { setSelectedArea(area); setNewTotalSlots(area.total_slots); }}
                  className={`p-4 rounded-xl cursor-pointer border transition ${selectedArea?.area_id === area.area_id ? 'bg-primary/20 border-primary' : 'bg-black/20 border-white/5 hover:border-white/20'}`}
                >
                  <p className="font-bold">{area.area_name}</p>
                  <p className="text-xs opacity-60">{area.parking_type.toUpperCase()} • {area.total_slots} Slots</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* --- SLOT CONFIGURATION --- */}
        <div className="col-span-8 space-y-6">
          {selectedArea && (
            <div className="glass-card">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-secondary"><Edit className="mr-2" /> Slot Configuration: {selectedArea.area_name}</h2>
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-xs uppercase opacity-60 mb-2">Total Managed Slots</p>
                  <input 
                    type="number" 
                    value={newTotalSlots} 
                    onChange={e => setNewTotalSlots(parseInt(e.target.value))}
                    className="bg-white/10 p-4 rounded-xl text-3xl font-black w-40 text-center outline-none border border-white/10" 
                  />
                </div>
                <div className="flex-1">
                  <p className="text-sm opacity-70 mb-4 italic">
                    Note: If you decrease slots, the system only removes currently AVAILABLE spots. Occupied or Blocked spots will remain until they are completed.
                  </p>
                  <button 
                    onClick={handleUpdateSlots}
                    className="btn-primary w-full py-4 text-lg font-bold"
                  >
                    Sync & Update Slots
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="glass-card">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-primary"><Clock size={20} /> Recent Entry/Exit Logs</h2>
            <div className="opacity-40 text-center py-10">
              <Activity size={48} className="mx-auto mb-4" />
              <p>No transactions found for this area yet.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper Icon for selection
const Edit = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
);

export default OwnerDashboard;
