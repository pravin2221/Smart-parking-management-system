import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Shield, Warehouse, Key, Mail, Navigation, ArrowRight } from 'lucide-react';
import axios from 'axios';
import '../App.css';

const Login = () => {
  const [role, setRole] = useState('user');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (email === 'admin@parking.com' && password === 'admin123') {
        localStorage.setItem('user_role', 'admin');
        navigate('/admin');
        return;
      }

      const endpoint = role === 'user' ? 'http://localhost:8000/api/users/login' : 'http://localhost:8000/api/owners/login';
      const response = await axios.post(endpoint, { email, password });
      
      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('user_role', response.data.role);
      localStorage.setItem('user_id', (response.data.user_id || response.data.owner_id).toString());
      
      navigate('/dashboard');
    } catch (error: any) {
      alert(error.response?.data?.detail || "Login failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden bg-deep">
      <div className="bg-apex-gradient"></div>
      
      <div className="apex-card max-w-[440px] w-full animate-fade-in relative z-10 border-white/5">
        <header className="text-center mb-10">
          <div className="w-14 h-14 bg-brand-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-brand-500/20">
            <Navigation className="text-brand-500" size={28} />
          </div>
          <h1 className="text-3xl font-black tracking-tight mb-2 text-gradient">Welcome back</h1>
          <p className="text-slate-400 font-medium text-sm">Sign in to manage your parking sessions</p>
        </header>

        <div className="bg-slate-900/50 p-1.5 rounded-2xl flex gap-1 mb-8 border border-white/5">
          {['user', 'owner', 'admin'].map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                role === r 
                ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20' 
                : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={18} />
              <input 
                type="email" 
                placeholder="name@company.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="apex-input pl-12"
                required 
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Password</label>
            <div className="relative">
              <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={18} />
              <input 
                type="password" 
                placeholder="••••••••" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="apex-input pl-12"
                required 
              />
            </div>
          </div>

          <button type="submit" className="btn-apex w-full mt-4 group">
            Sign In <ArrowRight size={18} className="translate-x-0 group-hover:translate-x-1 transition-transform" />
          </button>
        </form>

        <footer className="mt-10 pt-8 border-t border-white/5 text-center">
          <p className="text-slate-500 text-sm font-medium">
            New to the platform?{' '}
            <button 
              onClick={() => navigate('/register')} 
              className="text-brand-500 hover:text-brand-400 font-bold transition-colors"
            >
              Create an account
            </button>
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Login;
