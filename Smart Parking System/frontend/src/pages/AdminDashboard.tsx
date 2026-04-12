import React, { useEffect, useState } from 'react';
import axios from '../services/api';
import { Shield, Users, Warehouse, Activity, DollarSign, List, Bell, Navigation, LogOut, Search, Clock, ChevronLeft, ChevronRight, BarChart3, Database } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import '../App.css';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ users: 0, owners: 0, revenue: 0, active: 0, areas: 0 });
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    // Mocking admin stats and logs for initial UI load
    setStats({ users: 124, owners: 18, revenue: 12450, active: 42, areas: 12 });
    setRecentLogs([
      { id: 1, type: 'CHECKIN', user: 'John Doe', location: 'Mall Center', time: '10:45 AM', status: 'SUCCESS' },
      { id: 2, type: 'CHECKOUT', user: 'Jane Smith', location: 'Apex Sector A', time: '10:30 AM', status: 'SUCCESS' },
      { id: 3, type: 'BOOKING', user: 'Mike Ross', location: 'Central Hub', time: '10:15 AM', status: 'PENDING' },
      { id: 4, type: 'CHECKIN', user: 'Harvey Specter', location: 'Pearl Tower', time: '09:50 AM', status: 'SUCCESS' },
    ]);
  }, []);

  const logout = () => { localStorage.clear(); navigate('/login'); };

  return (
    <div className="min-h-screen bg-deep text-slate-100 flex overflow-hidden font-outfit">
      <div className="bg-apex-gradient"></div>

      {/* --- TOP NAVIGATION BAR --- */}
      <nav className="apex-top-nav">
        <div className="flex items-center gap-4 mr-12">
          <div className="w-10 h-10 rounded-xl bg-indigo-500 shadow-lg shadow-indigo-500/20 flex items-center justify-center">
            <Shield className="text-white" size={24} />
          </div>
          <span className="text-xl font-black tracking-tight text-gradient">Global Admin</span>
        </div>

        <div className="flex-1 flex justify-center nav-group">
          <button className={`nav-item-top active`}>
            <BarChart3 size={18} /> <span>System Metrics</span>
          </button>
          <button className={`nav-item-top`}>
            <Users size={18} /> <span>Consumer Audit</span>
          </button>
          <button className={`nav-item-top`}>
            <Warehouse size={18} /> <span>Provider Ops</span>
          </button>
          <button className={`nav-item-top`}>
            <Database size={18} /> <span>Database Logs</span>
          </button>
        </div>

        <button onClick={logout} className="logout-btn-top">
          <LogOut size={18} /> <span>Sign Out</span>
        </button>
      </nav>

      {/* --- ELITE ADMIN CONTENT --- */}
      <main className="dashboard-main relative z-10 transition-all duration-300">
        <div className="animate-fade-in space-y-10">
          <header className="flex justify-between items-end">
            <div className="space-y-1">
              <h1 className="text-4xl font-black tracking-tighter text-gradient uppercase">Control Center</h1>
              <p className="text-slate-400 font-medium">Real-time system health and operational auditing across all nodes.</p>
            </div>
            <div className="flex gap-4">
               <div className="apex-card py-3 px-6 border-white/10 flex items-center gap-4 bg-slate-900/40">
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Kernel Version 4.2.0-AE</span>
               </div>
            </div>
          </header>

          <div className="grid grid-cols-5 gap-6">
             <div className="apex-card p-6 flex flex-col justify-between hover:border-indigo-500/20 transition-all">
                <Users size={24} className="text-indigo-500 mb-6" />
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1 block">Active Users</span>
                  <p className="text-3xl font-black text-white leading-none">{stats.users}</p>
                </div>
             </div>
             <div className="apex-card p-6 flex flex-col justify-between hover:border-emerald-500/20 transition-all">
                <Warehouse size={24} className="text-emerald-500 mb-6" />
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1 block">Providers</span>
                  <p className="text-3xl font-black text-white leading-none">{stats.owners}</p>
                </div>
             </div>
             <div className="apex-card p-6 flex flex-col justify-between hover:border-brand-success/20 transition-all">
                <DollarSign size={24} className="text-brand-success mb-6" />
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1 block">System GPV</span>
                  <p className="text-3xl font-black text-white leading-none">${stats.revenue}</p>
                </div>
             </div>
             <div className="apex-card p-6 flex flex-col justify-between hover:border-amber-500/20 transition-all">
                <Activity size={24} className="text-amber-500 mb-6" />
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1 block">Live Flow</span>
                  <p className="text-3xl font-black text-white leading-none">{stats.active}</p>
                </div>
             </div>
             <div className="apex-card p-6 flex flex-col justify-between hover:border-slate-500/20 transition-all">
                <Navigation size={24} className="text-slate-400 mb-6" />
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1 block">Oper. Sectors</span>
                  <p className="text-3xl font-black text-white leading-none">{stats.areas}</p>
                </div>
             </div>
          </div>

          <div className="apex-card p-10 bg-slate-900/40 border-white/10 shadow-2xl">
             <div className="flex justify-between items-center mb-10">
                <h3 className="text-2xl font-black tracking-tight text-gradient uppercase">Transactional Audit Log</h3>
                <div className="relative w-72">
                  <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                  <input type="text" placeholder="Filter by user or hash..." className="apex-input pl-10 text-xs py-2.5 bg-slate-950/40" />
                </div>
             </div>

             <div className="overflow-hidden border border-white/5 rounded-2xl">
                <table className="w-full text-left">
                   <thead className="bg-slate-950/40 border-b border-white/5">
                      <tr>
                         <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Operation</th>
                         <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Requester</th>
                         <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Target Node</th>
                         <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Timestamp</th>
                         <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Status</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-white/5">
                      {recentLogs.map(log => (
                         <tr key={log.id} className="hover:bg-white/[0.02] transition-colors group">
                            <td className="px-6 py-5">
                               <div className="flex items-center gap-2">
                                  <div className={`w-1.5 h-1.5 rounded-full ${log.type === 'CHECKIN' ? 'bg-emerald-500' : 'bg-indigo-500'}`}></div>
                                  <span className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors">{log.type}</span>
                               </div>
                            </td>
                            <td className="px-6 py-5">
                               <span className="text-sm font-medium text-slate-300">{log.user}</span>
                            </td>
                            <td className="px-6 py-5">
                               <span className="text-sm font-medium text-slate-300">{log.location}</span>
                            </td>
                            <td className="px-6 py-5">
                               <div className="flex items-center gap-2 text-slate-500">
                                  <Clock size={14} />
                                  <span className="text-xs font-medium">{log.time}</span>
                               </div>
                            </td>
                            <td className="px-6 py-5">
                               <span className={`badge ${log.status === 'SUCCESS' ? 'badge-success' : 'badge-warning'} opacity-80 backdrop-blur-none`}>{log.status}</span>
                            </td>
                         </tr>
                      ))}
                   </tbody>
                </table>
             </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
