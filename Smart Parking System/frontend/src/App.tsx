import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import './App.css';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import OwnerDashboard from './pages/OwnerDashboard';
import UserDashboard from './pages/UserDashboard';
import Notification from './components/Notification';

const MainLayout = () => {
  return (
    <div className="app-container">
      <Notification />
      <div className="app-content">
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/owner" element={<OwnerDashboard />} />
          <Route path="/user" element={<UserDashboard />} />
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
