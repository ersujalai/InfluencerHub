import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { FiUsers, FiLock, FiUnlock, FiSettings, FiCheckCircle, FiTrash2 } from 'react-icons/fi';

const AdminUsers = () => {
  const { user } = useAuth();
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await api.get('/analytics/admin/users/');
      setUsersList(response.data);
    } catch (err) {
      console.error('Error fetching users:', err);
      setErrorMsg('Failed to load user directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleBlock = async (userId) => {
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const response = await api.post(`/analytics/admin/users/${userId}/toggle-active/`);
      setUsersList(usersList.map(u => u.id === userId ? { ...u, is_active: response.data.is_active } : u));
      setSuccessMsg(`User status updated successfully.`);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Action failed.');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to permanently remove this user account? This action cannot be undone.')) {
      return;
    }
    setSuccessMsg('');
    setErrorMsg('');
    try {
      await api.delete(`/analytics/admin/users/${userId}/delete/`);
      setUsersList(usersList.filter(u => u.id !== userId));
      setSuccessMsg('User account removed successfully.');
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to remove user account.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-100">User Management Directory</h1>
        <p className="text-xs text-gray-400 mt-1">Manage active businesses, creators, and platform access</p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm flex items-center gap-3 animate-fade-in">
          <FiCheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-sm flex items-center gap-3 animate-fade-in">
          <FiSettings className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="p-6 rounded-3xl bg-gray-900/30 border border-gray-800/80 glassmorphism space-y-4">
        {loading ? (
          <div className="flex justify-center p-8"><FiSettings className="w-6 h-6 animate-spin text-indigo-400" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-800 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  <th className="pb-3">User ID</th>
                  <th className="pb-3">Username</th>
                  <th className="pb-3">Email Address</th>
                  <th className="pb-3">Role</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-xs text-gray-300 divide-y divide-gray-850/30">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-950/20 transition-all">
                    <td className="py-3.5 font-bold text-gray-500">#{u.id}</td>
                    <td className="py-3.5 font-semibold text-gray-200">@{u.username}</td>
                    <td className="py-3.5">{u.email}</td>
                    <td className="py-3.5">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        u.role === 'BUSINESS' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        u.is_active ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}>
                        {u.is_active ? 'Active' : 'Blocked'}
                      </span>
                    </td>
                    <td className="py-3.5 text-right flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleToggleBlock(u.id)}
                        disabled={u.id === user?.id}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1.5 transition-all ${
                          u.is_active
                            ? 'bg-rose-500/10 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/20'
                            : 'bg-emerald-500/10 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/20'
                        } disabled:opacity-30`}
                      >
                        {u.is_active ? (
                          <><FiLock /> Block</>
                        ) : (
                          <><FiUnlock /> Unblock</>
                        )}
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u.id)}
                        disabled={u.id === user?.id}
                        className="px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1.5 transition-all bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/20 disabled:opacity-30"
                        title="Permanently remove user"
                      >
                        <FiTrash2 /> Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsers;
