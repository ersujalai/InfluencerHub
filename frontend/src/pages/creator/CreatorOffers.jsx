import { FaRupeeSign } from 'react-icons/fa';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 

  FiBriefcase, FiCalendar, FiCheck, FiX, 
  FiPercent, FiMessageSquare, FiAlertCircle, FiClock, FiFileText
} from 'react-icons/fi';

const CreatorOffers = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  // Negotiation form state
  const [negotiatingId, setNegotiatingId] = useState(null);
  const [counterBudget, setCounterBudget] = useState('');
  const [counterMessage, setCounterMessage] = useState('');
  const [submittingCounter, setSubmittingCounter] = useState(false);

  const fetchOffers = async () => {
    try {
      const response = await api.get('/campaigns/requests/');
      setRequests(response.data.results || response.data);
    } catch (err) {
      console.error('Error fetching creator offers:', err);
      setErrorMsg('Failed to load campaigns offers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOffers();
  }, []);

  const handleAccept = async (id) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await api.post(`/campaigns/requests/${id}/accept/`);
      setSuccessMsg('You accepted the campaign request!');
      fetchOffers();
    } catch (err) {
      console.error('Error accepting request:', err);
      setErrorMsg(err.response?.data?.detail || 'Failed to accept request.');
    }
  };

  const handleReject = async (id) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await api.post(`/campaigns/requests/${id}/reject/`);
      setSuccessMsg('Campaign request declined.');
      fetchOffers();
    } catch (err) {
      console.error('Error rejecting request:', err);
      setErrorMsg(err.response?.data?.detail || 'Failed to decline request.');
    }
  };

  const handleNegotiateSubmit = async (e, id) => {
    e.preventDefault();
    if (!counterBudget || parseFloat(counterBudget) <= 0) {
      setErrorMsg('Please enter a valid counter budget.');
      return;
    }
    if (!counterMessage.strip ? !counterMessage.trim() : !counterMessage) {
      setErrorMsg('Please specify a counter brief or negotiation message.');
      return;
    }

    setSubmittingCounter(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await api.post(`/campaigns/requests/${id}/negotiate/`, {
        budget: parseFloat(counterBudget),
        description: counterMessage
      });
      setSuccessMsg('Counter-offer sent successfully!');
      setNegotiatingId(null);
      setCounterBudget('');
      setCounterMessage('');
      fetchOffers();
    } catch (err) {
      console.error('Error submitting counter-offer:', err);
      setErrorMsg(err.response?.data?.detail || 'Failed to send counter-offer.');
    } finally {
      setSubmittingCounter(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">Pending</span>;
      case 'ACCEPTED':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Accepted</span>;
      case 'REJECTED':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">Declined</span>;
      case 'NEGOTIATING':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">Negotiating</span>;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-10 w-10 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-100">Received Collaboration Offers</h1>
        <p className="text-sm text-gray-400 mt-1">Review and manage sponsorship requests sent by businesses.</p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm flex items-center gap-3 animate-fade-in">
          <FiCheck className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-sm flex items-center gap-3 animate-fade-in">
          <FiAlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="space-y-4">
        {requests.map((offer) => {
          const isSender = offer.sender === user.id;
          const isFinalized = ['ACCEPTED', 'REJECTED'].includes(offer.status);

          return (
            <div key={offer.id} className="p-6 rounded-2xl bg-gray-900/35 border border-gray-800/80 glassmorphism space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center font-bold text-indigo-400 overflow-hidden shrink-0">
                    {offer.business_details?.logo ? (
                      <img src={offer.business_details.logo} alt="Logo" className="w-full h-full object-cover" />
                    ) : (
                      offer.business_details?.company_name?.charAt(0).toUpperCase() || 'B'
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-200 text-base">{offer.title}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      From <span className="text-gray-400 font-semibold">{offer.business_details?.company_name || `@${offer.business_details?.username}`}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(offer.status)}
                </div>
              </div>

              {/* Description Brief */}
              <div className="p-4 rounded-xl bg-gray-950/40 border border-gray-850/80">
                <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <FiBriefcase className="text-indigo-400" /> Collaboration Brief
                </p>
                <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                  {offer.description}
                </p>
              </div>

              {/* Stats Block */}
              <div className="flex flex-wrap gap-4 text-xs">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-950/40 border border-gray-850">
                  <FaRupeeSign className="text-emerald-400" />
                  <span className="text-gray-400">Budget:</span>
                  <span className="text-gray-200 font-bold">₹{parseFloat(offer.budget).toFixed(2)}</span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-950/40 border border-gray-850">
                  <FiCalendar className="text-indigo-400" />
                  <span className="text-gray-400">Deadline:</span>
                  <span className="text-gray-200 font-bold">{offer.deadline}</span>
                </div>
                {offer.status === 'NEGOTIATING' && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300">
                    <FiClock />
                    <span>Last updated by: <strong>@{offer.sender_username}</strong></span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              {!isFinalized && (
                <div className="pt-4 border-t border-gray-850 flex flex-wrap gap-3">
                  {/* Accept Button: Only show if you are NOT the last sender */}
                  {!isSender && (
                    <button
                      onClick={() => handleAccept(offer.id)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-1"
                    >
                      <FiCheck /> Accept Offer
                    </button>
                  )}

                  {/* Negotiate Button: Only show if you are NOT the last sender */}
                  {!isSender && negotiatingId !== offer.id && (
                    <button
                      onClick={() => {
                        setNegotiatingId(offer.id);
                        setCounterBudget(offer.budget);
                        setCounterMessage('');
                      }}
                      className="px-4 py-2 bg-indigo-600/10 border border-indigo-500/20 hover:bg-indigo-600 hover:text-white text-xs font-semibold text-indigo-400 rounded-xl transition-colors flex items-center gap-1"
                    >
                      <FiMessageSquare /> Suggest Counter-Offer
                    </button>
                  )}

                  {/* Decline Button */}
                  <button
                    onClick={() => handleReject(offer.id)}
                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold rounded-xl transition-colors flex items-center gap-1"
                  >
                    <FiX /> Decline
                  </button>
                </div>
              )}

              {offer.status === 'ACCEPTED' && offer.contract_id && (
                <div className="pt-4 border-t border-gray-850 flex justify-end">
                  <button
                    onClick={() => navigate(`/creator/contract/${offer.contract_id}`)}
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-all shadow-md active:scale-[0.98] flex items-center gap-1.5 animate-fade-in"
                  >
                    <FiFileText /> View Contract & Milestones
                  </button>
                </div>
              )}

              {/* Negotiate Form Block */}
              {negotiatingId === offer.id && (
                <form 
                  onSubmit={(e) => handleNegotiateSubmit(e, offer.id)} 
                  className="mt-4 p-5 rounded-xl border border-indigo-500/20 bg-indigo-500/5 space-y-4 animate-fade-in"
                >
                  <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Suggest Counter Terms</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-1">
                      <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">Counter Budget (₹)</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                          <FaRupeeSign className="w-3.5 h-3.5" />
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          value={counterBudget}
                          onChange={(e) => setCounterBudget(e.target.value)}
                          placeholder="0.00"
                          className="w-full pl-8 pr-3 py-2 bg-gray-950/60 border border-gray-800 rounded-lg text-gray-200 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">Counter brief / Deliverables modification</label>
                      <textarea
                        rows={2}
                        value={counterMessage}
                        onChange={(e) => setCounterMessage(e.target.value)}
                        placeholder="Explain why you are counter-offering (e.g. requesting more due to post requirements)..."
                        className="w-full px-3 py-2 bg-gray-950/60 border border-gray-800 rounded-lg text-gray-200 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
                      ></textarea>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setNegotiatingId(null)}
                      className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingCounter}
                      className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold"
                    >
                      {submittingCounter ? 'Sending...' : 'Send Counter'}
                    </button>
                  </div>
                </form>
              )}

            </div>
          );
        })}

        {requests.length === 0 && (
          <div className="p-12 text-center rounded-2xl bg-gray-900/15 border border-gray-800/80 glassmorphism">
            <FiBriefcase className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h4 className="font-bold text-gray-300">No Offers Received</h4>
            <p className="text-xs text-gray-500 mt-2 max-w-sm mx-auto">
              You haven't received any collaboration requests yet. Keep optimizing your profile to attract brands!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreatorOffers;
