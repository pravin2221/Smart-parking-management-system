import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Shield, Warehouse, Key, Mail } from 'lucide-react';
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
      const response = await axios.post(endpoint, {
        email, password
      });
      localStorage.setItem('user_role', response.data.role);
      localStorage.setItem('user_id', response.data.user_id || response.data.owner_id);
      navigate('/dashboard');
    } catch (error: any) {
      alert(error.response?.data?.detail || "Login failed");
    }
  };

  return (
    <div className="auth-container">
      <div className="login-card animate-fade-in">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black mb-2 font-heading tracking-tight">Welcome Back</h1>
          <p className="text-slate-400">Sign in to your account</p>
        </div>

        <div className="role-selector mb-8">
          <button 
            className={`role-btn ${role === 'user' ? 'active' : ''}`}
            onClick={() => setRole('user')}
          >
            <User size={24} />
            <span>User</span>
          </button>
          <button 
            className={`role-btn ${role === 'owner' ? 'active' : ''}`}
            onClick={() => setRole('owner')}
          >
            <Warehouse size={24} />
            <span>Owner</span>
          </button>
          <button 
            className={`role-btn ${role === 'admin' ? 'active' : ''}`}
            onClick={() => setRole('admin')}
          >
            <Shield size={24} />
            <span>Admin</span>
          </button>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="input-group">
            <Mail className="input-icon" size={20} />
            <input 
              type="email" 
              placeholder="Email Address" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required 
            />
          </div>

          <div className="input-group">
            <Key className="input-icon" size={20} />
            <input 
              type="password" 
              placeholder="Password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required 
            />
          </div>

          <button type="submit" className="btn-primary w-full py-4 text-lg font-bold">
            Sign In
          </button>
        </form>

        <p className="text-center mt-8 text-slate-400">
          Don't have an account? <span className="text-indigo-400 cursor-pointer hover:font-bold transition-all" onClick={() => navigate('/register')}>Register</span>
        </p>
      </div>
    </div>
  );
};

export default Login;
