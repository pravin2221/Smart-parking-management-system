import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Shield, Warehouse, Key, Mail, Phone, MapPin, Navigation, ArrowRight } from "lucide-react";
import axios from "axios";
import "../App.css";

const Register = () => {
    const [role, setRole] = useState("user");
    const [formData, setFormData] = useState({
        first_name: "", last_name: "", email: "", phone_number: "", password: "",
        latitude: 12.9716, longitude: 77.5946,
        area_name: "", address: "", area_latitude: 12.9716, area_longitude: 77.5946,
        parking_type: "normal_land", total_slots: 10,
        price_per_hour: 50.0, fine_per_min: 2.0, grace_time: 10
    });
    const navigate = useNavigate();

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const endpoint = role === 'user' ? 'http://localhost:8000/api/users/register' : 'http://localhost:8000/api/owners/register';
            let dataToSend;
            if (role === 'user') {
                dataToSend = {
                    first_name: formData.first_name,
                    last_name: formData.last_name,
                    email: formData.email,
                    phone_number: formData.phone_number,
                    password: formData.password,
                    latitude: formData.latitude,
                    longitude: formData.longitude
                };
            } else {
                dataToSend = {
                    first_name: formData.first_name,
                    last_name: formData.last_name,
                    email: formData.email,
                    phone_number: formData.phone_number,
                    password: formData.password,
                    latitude: formData.latitude,
                    longitude: formData.longitude,
                    area_name: formData.area_name,
                    address: formData.address,
                    area_latitude: formData.area_latitude,
                    area_longitude: formData.area_longitude,
                    parking_type: formData.parking_type,
                    total_slots: formData.total_slots,
                    price_per_hour: formData.price_per_hour,
                    fine_per_min: formData.fine_per_min,
                    grace_time: formData.grace_time
                };
            }
            await axios.post(endpoint, dataToSend);
            alert("Registration successful! Please login.");
            navigate("/login");
        } catch (error: any) {
            const errMsg = error.response?.data?.detail || "Registration failed";
            alert(errMsg);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden bg-deep">
            <div className="bg-apex-gradient"></div>

            <div className="apex-card max-w-[560px] w-full animate-fade-in relative z-10 border-white/5">
                <header className="text-center mb-10">
                    <div className="w-14 h-14 bg-brand-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-brand-500/20">
                        <Navigation className="text-brand-500" size={28} />
                    </div>
                    <h1 className="text-3xl font-black tracking-tight mb-2 text-gradient">Create account</h1>
                    <p className="text-slate-400 font-medium text-sm">Join the professional parking network</p>
                </header>

                <div className="bg-slate-900/50 p-1.5 rounded-2xl flex gap-1 mb-8 border border-white/5">
                    {['user', 'owner'].map((r) => (
                        <button
                            key={r}
                            type="button"
                            onClick={() => setRole(r)}
                            className={`flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${role === r
                                ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20'
                                : 'text-slate-500 hover:text-slate-300'
                                }`}
                        >
                            {r}
                        </button>
                    ))}
                </div>

                <form onSubmit={handleRegister} className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">First Name</label>
                            <input type="text" placeholder="John" className="apex-input" onChange={e => setFormData({ ...formData, first_name: e.target.value })} required />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Last Name</label>
                            <input type="text" placeholder="Doe" className="apex-input" onChange={e => setFormData({ ...formData, last_name: e.target.value })} required />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={18} />
                            <input type="email" placeholder="name@company.com" className="apex-input pl-12" onChange={e => setFormData({ ...formData, email: e.target.value })} required />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Phone Number</label>
                        <div className="relative">
                            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={18} />
                            <input type="text" placeholder="+1 (555) 000-0000" className="apex-input pl-12" onChange={e => setFormData({ ...formData, phone_number: e.target.value })} required />
                        </div>
                    </div>

                    {role === 'owner' && (
                        <div className="pt-6 mt-6 border-t border-white/5 space-y-5 animate-fade-in">
                            <h3 className="text-xs font-black uppercase tracking-widest text-brand-500 flex items-center gap-2">
                                <Warehouse size={16} /> Parking Area Details
                            </h3>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Facility Name</label>
                                <input type="text" placeholder="Metro Central Parking" className="apex-input" onChange={e => setFormData({ ...formData, area_name: e.target.value })} required />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Physical Address</label>
                                <div className="relative">
                                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={18} />
                                    <input type="text" placeholder="123 Parking Ave, Sector 4" className="apex-input pl-12" onChange={e => setFormData({ ...formData, address: e.target.value })} required />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Structure Type</label>
                                    <select className="apex-input bg-slate-900" onChange={e => setFormData({ ...formData, parking_type: e.target.value })}>
                                        <option value="normal_land" className="text-white">Normal Land</option>
                                        <option value="multi_level" className="text-white">Multi Level</option>
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Total Capacity</label>
                                    <input type="number" placeholder="50" className="apex-input font-mono" onChange={e => setFormData({ ...formData, total_slots: parseInt(e.target.value) })} required />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Base ($/Hr)</label>
                                    <input type="number" step="0.01" defaultValue="50.0" className="apex-input font-mono text-center" onChange={e => setFormData({ ...formData, price_per_hour: parseFloat(e.target.value) })} required />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Fine ($/m)</label>
                                    <input type="number" step="0.01" defaultValue="2.0" className="apex-input font-mono text-center" onChange={e => setFormData({ ...formData, fine_per_min: parseFloat(e.target.value) })} required />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Grace (m)</label>
                                    <input type="number" defaultValue="10" className="apex-input font-mono text-center" onChange={e => setFormData({ ...formData, grace_time: parseInt(e.target.value) })} required />
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Password</label>
                        <div className="relative">
                            <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={18} />
                            <input type="password" placeholder="••••••••" className="apex-input pl-12" onChange={e => setFormData({ ...formData, password: e.target.value })} required />
                        </div>
                    </div>

                    <button type="submit" className="btn-apex w-full mt-4 group">
                        Register Account <ArrowRight size={18} className="translate-x-0 group-hover:translate-x-1 transition-transform" />
                    </button>
                </form>

                <footer className="mt-10 pt-8 border-t border-white/5 text-center px-4">
                    <p className="text-slate-500 text-sm font-medium">
                        Already registered?{' '}
                        <button
                            onClick={() => navigate('/login')}
                            className="text-brand-500 hover:text-brand-400 font-bold transition-colors"
                        >
                            Sign in to your account
                        </button>
                    </p>
                </footer>
            </div>
        </div>
    );
};

export default Register;
