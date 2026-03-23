import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Shield, Warehouse, Key, Mail, Phone, MapPin } from "lucide-react";
import axios from "axios";
import "../App.css";

const Register = () => {
    const [role, setRole] = useState("user");
    const [formData, setFormData] = useState({
        first_name: "", last_name: "", email: "", phone_number: "", password: "",
        latitude: 12.9716, longitude: 77.5946,
        // For owners
        area_name: "", area_latitude: 12.9716, area_longitude: 77.5946, parking_type: "normal_land", total_slots: 10
    });
    const navigate = useNavigate();

    const handleRegister = async (e: React.FormEvent) => {
        console.log("Submit Clicked!", formData);
        e.preventDefault();
        try {
            console.log("Sending POST to register...");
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
                    area_latitude: formData.area_latitude,
                    area_longitude: formData.area_longitude,
                    parking_type: formData.parking_type,
                    total_slots: formData.total_slots
                };
            }
            const response = await axios.post(endpoint, dataToSend);
            console.log("Response Received:", response.data);
            alert("Registration successful! Please login.");
            navigate("/login");
        } catch (error: any) {
            console.error("Registration Error:", error);
            const errMsg = error.response?.data?.detail || "Registration failed";
            alert(errMsg);
        }
    };

    return (
        <div className="auth-container">
            <div className="login-card animate-fade-in">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-black mb-2 font-heading">Join Smart Parking</h1>
                    <p className="text-slate-400">Create your account as</p>
                </div>

                <div className="role-selector mb-8">
                    <button 
                        type="button"
                        className={`role-btn ${role === 'user' ? 'active' : ''}`}
                        onClick={() => setRole('user')}
                    >
                        <User size={24} />
                        <span>User</span>
                    </button>
                    <button 
                        type="button"
                        className={`role-btn ${role === 'owner' ? 'active' : ''}`}
                        onClick={() => setRole('owner')}
                    >
                        <Warehouse size={24} />
                        <span>Owner</span>
                    </button>
                </div>

                <form onSubmit={handleRegister} className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="input-group">
                            <User className="input-icon" size={20} />
                            <input type="text" placeholder="First Name" onChange={e => setFormData({...formData, first_name: e.target.value})} required />
                        </div>
                        <div className="input-group">
                            <input type="text" placeholder="Last Name" onChange={e => setFormData({...formData, last_name: e.target.value})} required className="pl-6" />
                        </div>
                    </div>

                    <div className="input-group">
                        <Mail className="input-icon" size={20} />
                        <input type="email" placeholder="Email Address" onChange={e => setFormData({...formData, email: e.target.value})} required />
                    </div>

                    <div className="input-group">
                        <Phone className="input-icon" size={20} />
                        <input type="text" placeholder="Phone Number" onChange={e => setFormData({...formData, phone_number: e.target.value})} required />
                    </div>

                    {role === 'owner' && (
                        <div className="space-y-4 pt-4 border-t border-white/10">
                            <p className="text-xs uppercase font-bold text-primary tracking-widest">Parking Area Details</p>
                            <div className="input-group">
                                <Warehouse className="input-icon" size={20} />
                                <input type="text" placeholder="Parking Area Name" onChange={e => setFormData({...formData, area_name: e.target.value})} required />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="input-group">
                                    <select className="w-full bg-black/20 p-4 rounded-xl text-white outline-none pl-6" onChange={e => setFormData({...formData, parking_type: e.target.value})}>
                                        <option value="normal_land" className="text-slate-900">Normal Land</option>
                                        <option value="multi_level" className="text-slate-900">Multi Level</option>
                                    </select>
                                </div>
                                <div className="input-group">
                                    <input type="number" placeholder="Total Slots" onChange={e => setFormData({...formData, total_slots: parseInt(e.target.value)})} required className="pl-6" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="input-group">
                                    <MapPin className="input-icon" size={20} />
                                    <input type="number" step="0.0001" placeholder="Area Latitude" onChange={e => setFormData({...formData, area_latitude: parseFloat(e.target.value)})} required />
                                </div>
                                <div className="input-group">
                                    <input type="number" step="0.0001" placeholder="Area Longitude" onChange={e => setFormData({...formData, area_longitude: parseFloat(e.target.value)})} required className="pl-6" />
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="input-group">
                        <Key className="input-icon" size={20} />
                        <input type="password" placeholder="Password" onChange={e => setFormData({...formData, password: e.target.value})} required />
                    </div>

                    <button type="submit" className="btn-primary w-full py-4 text-lg font-bold mt-4">
                        Complete Registration
                    </button>
                </form>

                <div className="text-center mt-6 text-slate-400">
                    Already have an account? <span className="text-primary cursor-pointer hover:underline" onClick={() => navigate("/login")}>Login</span>
                </div>
            </div>
        </div>
    );
};

export default Register;
