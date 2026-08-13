import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { FiCheckCircle, FiSettings, FiTag } from 'react-icons/fi';

const AdminSettings = () => {
  const [commissionRate, setCommissionRate] = useState(10.0);
  const [savingSettings, setSavingSettings] = useState(false);
  const [categoriesList, setCategoriesList] = useState([]);
  const [newCategory, setNewCategory] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchSettings = async () => {
    try {
      const response = await api.get('/analytics/admin/settings/');
      setCommissionRate(response.data.commission_rate);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get('/analytics/admin/categories/');
      setCategoriesList(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchSettings();
    fetchCategories();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const response = await api.post('/analytics/admin/settings/', { commission_rate: commissionRate });
      setCommissionRate(response.data.commission_rate);
      setSuccessMsg('Platform commission rate updated successfully.');
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    const trim = newCategory.trim();
    if (!trim) return;
    setSuccessMsg('');
    setErrorMsg('');
    try {
      await api.post('/analytics/admin/categories/', { category: trim });
      setSuccessMsg(`Category '${trim}' registered successfully.`);
      setNewCategory('');
      fetchCategories();
    } catch (err) {
      setErrorMsg('Failed to create category.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-100">Platform Configurations</h1>
        <p className="text-xs text-gray-400 mt-1">Configure global fee structures, commission rates, and matchmaking niches</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Side: Commission Settings */}
        <div className="p-8 rounded-3xl bg-gray-900/30 border border-gray-800/80 glassmorphism space-y-6 text-left">
          <div>
            <h3 className="text-sm font-bold text-gray-250 uppercase tracking-wider flex items-center gap-1.5">
              <FiSettings className="text-indigo-400" /> Platform Fee Commission
            </h3>
            <p className="text-[10px] text-gray-500 mt-1">Configure global percentage commission deducted automatically from released escrow payouts.</p>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Commission Rate (%)</label>
              <div className="relative">
                <span className="absolute inset-y-0 right-4 flex items-center text-gray-500 text-xs font-bold">%</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-xs font-semibold"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-lg transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {savingSettings ? 'Updating settings...' : 'Save Settings'}
            </button>
          </form>
        </div>

        {/* Right Side: Categories Registration */}
        <div className="p-8 rounded-3xl bg-gray-900/30 border border-gray-800/80 glassmorphism space-y-6 text-left">
          <div>
            <h3 className="text-sm font-bold text-gray-250 uppercase tracking-wider flex items-center gap-1.5">
              <FiTag className="text-indigo-400" /> Creator Niche Categories
            </h3>
            <p className="text-[10px] text-gray-500 mt-1">Manage active niches and register new ones for creators profile classification.</p>
          </div>

          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. Photography"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="flex-1 px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 placeholder-gray-650 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-xs"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-lg transition-all active:scale-[0.98]"
            >
              Add
            </button>
          </form>

          <div className="pt-4 border-t border-gray-850">
            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Registered Niche Listings</h4>
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-2">
              {categoriesList.map((cat, idx) => (
                <span key={idx} className="px-2.5 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[9px] font-bold uppercase tracking-wider">
                  {cat}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
