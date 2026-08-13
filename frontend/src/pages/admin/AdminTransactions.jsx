import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { FiCheckCircle, FiSettings} from 'react-icons/fi';


const AdminTransactions = () => {
  const [escrowsList, setEscrowsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchEscrows = async () => {
    setLoading(true);
    try {
      const response = await api.get('/analytics/admin/escrows/');
      setEscrowsList(response.data);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load active escrows.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEscrows();
  }, []);

  const handleReleaseEscrow = async (escrowId) => {
    if (!window.confirm("Are you sure you want to manually release this escrow payment?")) return;
    setSuccessMsg('');
    setErrorMsg('');
    try {
      await api.post(`/analytics/admin/escrows/${escrowId}/release/`);
      setSuccessMsg('Escrow payout released successfully to creator.');
      fetchEscrows();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Release override failed.');
    }
  };

  const handleRefundEscrow = async (escrowId) => {
    if (!window.confirm("Are you sure you want to manually refund this escrow back to the brand?")) return;
    setSuccessMsg('');
    setErrorMsg('');
    try {
      await api.post(`/analytics/admin/escrows/${escrowId}/refund/`);
      setSuccessMsg('Escrow refund processed successfully to brand.');
      fetchEscrows();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Refund override failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-100">Manual Escrow Overrides</h1>
        <p className="text-xs text-gray-400 mt-1">Super Admin overrides for payment releases, refunds, and dispute resolutions</p>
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
                  <th className="pb-3">Escrow ID</th>
                  <th className="pb-3">Contract Title</th>
                  <th className="pb-3">Funding Brand</th>
                  <th className="pb-3">Creator Account</th>
                  <th className="pb-3">Escrow Value</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Admin Overrides</th>
                </tr>
              </thead>
              <tbody className="text-xs text-gray-300 divide-y divide-gray-850/30">
                {escrowsList.map((e) => (
                  <tr key={e.id} className="hover:bg-gray-950/20 transition-all">
                    <td className="py-3.5 font-bold text-gray-500">#{e.id}</td>
                    <td className="py-3.5 font-semibold text-gray-200">{e.contract_title || `Contract #${e.contract}`}</td>
                    <td className="py-3.5">@{e.business_username}</td>
                    <td className="py-3.5">@{e.creator_username}</td>
                    <td className="py-3.5 text-emerald-450 font-bold">₹{parseFloat(e.amount).toLocaleString()}</td>
                    <td className="py-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                        e.status === 'HELD' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse' :
                        e.status === 'RELEASED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}>
                        {e.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      {e.status === 'HELD' ? (
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => handleReleaseEscrow(e.id)}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[9px] font-bold transition-all"
                          >
                            Release
                          </button>
                          <button
                            onClick={() => handleRefundEscrow(e.id)}
                            className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[9px] font-bold transition-all"
                          >
                            Refund
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-gray-650 italic">Override Locked</span>
                      )}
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

export default AdminTransactions;
