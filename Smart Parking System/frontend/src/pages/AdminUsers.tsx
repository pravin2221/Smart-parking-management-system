import React, { useEffect, useState } from 'react';
import axios from '../services/api';
import { User, Shield, Trash2, Mail, Phone } from 'lucide-react';
import './../App.css';

const AdminUsers = () => {
  const [users, setUsers] = useState<any[]>([]);

  const fetchUsers = async () => {
    try {
      const { data } = await axios.get('http://localhost:8000/api/users/');
      setUsers(data);
    } catch (error) {
      console.error("Error fetching users", error);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDelete = async (userId: string) => {
    if (window.confirm("Are you sure you want to remove this user?")) {
      await axios.delete(`http://localhost:8000/api/users/${userId}`);
      fetchUsers();
    }
  };

  return (
    <div className="admin-view">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Manage Users</h1>
        <button className="btn-primary flex items-center gap-2">
          <User size={20} /> Add New User
        </button>
      </div>

      <div className="grid gap-4">
        {users.map(u => (
          <div key={u.user_id} className="glass-card flex justify-between items-center p-6 bg-slate-800/50">
            <div className="flex items-center gap-6">
              <div className={`p-4 rounded-full ${u.role === 'admin' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-700/50'}`}>
                {u.role === 'admin' ? <Shield size={24} /> : <User size={24} />}
              </div>
              <div>
                <h3 className="font-bold text-xl">{u.first_name} {u.last_name}</h3>
                <div className="flex gap-4 opacity-70 text-sm mt-1">
                  <span className="flex items-center gap-1"><Mail size={14} /> {u.email}</span>
                  <span className="flex items-center gap-1"><Phone size={14} /> {u.phone_number}</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <span className={`px-4 py-1 rounded-full text-xs font-heading ${u.role === 'admin' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                {u.role.toUpperCase()}
              </span>
              <button 
                onClick={() => handleDelete(u.user_id)}
                className="p-3 text-red-400 hover:bg-red-500/20 rounded-xl transition"
              >
                <Trash2 size={20} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminUsers;
