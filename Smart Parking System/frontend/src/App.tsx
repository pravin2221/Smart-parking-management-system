import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from './lib/supabaseClient';
import { Car, Shield, Clock, Users, Warehouse, LogOut } from 'lucide-react';
import './App.css';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import OwnerDashboard from './pages/OwnerDashboard';
import UserDashboard from './pages/UserDashboard';

const Navigation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const hideNav = ['/', '/login', '/register'].includes(location.pathname);
  const userRole = localStorage.getItem('user_role');

  if (hideNav) return null;

  const handleLogout = () => {
    localStorage.removeItem('user_role');
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="flex items-center gap-2">
        <Car size={32} color="#6366f1" />
        <span className="text-xl font-extrabold tracking-tight">PARKSMITH</span>
      </div>
      <div className="flex gap-8 items-center">
        {userRole === 'admin' && (
          <Link to="/admin" className="hover:text-primary flex items-center gap-2 transition font-bold">
            <Shield size={18} /> Admin Panel
          </Link>
        )}
        {userRole === 'owner' && (
          <Link to="/owner" className="hover:text-primary flex items-center gap-2 transition font-bold">
            <Warehouse size={18} /> Owner Portal
          </Link>
        )}
        {userRole === 'user' && (
          <Link to="/user" className="hover:text-primary flex items-center gap-2 transition font-bold">
            <Car size={18} /> User Booking
          </Link>
        )}
        <button 
          onClick={handleLogout}
          className="p-3 text-red-100 hover:text-red-400 opacity-60 hover:opacity-100 transition"
        >
          <LogOut size={22} />
        </button>
      </div>
    </nav>
  );
};

const MainLayout = () => {
  const location = useLocation();
  const isAuthPage = ['/', '/login', '/register'].includes(location.pathname);

  return (
    <div className="app-container">
      <Navigation />
      <div className={isAuthPage ? "auth-wrapper" : "app-content"}>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/owner" element={<OwnerDashboard />} />
          <Route path="/user" element={<UserDashboard />} />
          {/* Default dashboard for each role */}
          <Route path="/dashboard" element={<DashboardRedirect />} />
        </Routes>
      </div>
    </div>
  );
}

// Redirects /dashboard to role-specific dashboard
const DashboardRedirect = () => {
  const navigate = useNavigate();
  useEffect(() => {
    const role = localStorage.getItem('user_role');
    if (role === 'admin') navigate('/admin');
    else if (role === 'owner') navigate('/owner');
    else if (role === 'user') navigate('/user');
    else navigate('/login');
  }, []);
  return null;
};

function App() {
  return (
    <Router>
      <MainLayout />
    </Router>
  );
}

export default App;
