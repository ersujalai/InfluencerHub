import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  FiFileText, FiCheckCircle, FiClock, FiAlertCircle, 
  FiArrowLeft, FiEdit3, FiUploadCloud, FiThumbsUp, FiMessageCircle,
  FiLock, FiUnlock
} from 'react-icons/fi';
import SubmitReviewModal from '../reviews/SubmitReviewModal';

const ContractDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Signature state
  const [typedName, setTypedName] = useState('');
  const [signing, setSigning] = useState(false);

  // Deliverables submission state
  const [activeMilestoneId, setActiveMilestoneId] = useState(null);
  const [deliverablesText, setDeliverablesText] = useState('');
  const [submittingMilestone, setSubmittingMilestone] = useState(false);

  // Deliverables review state
  const [reviewMilestoneId, setReviewMilestoneId] = useState(null);
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [reviewingMilestone, setReviewingMilestone] = useState(false);

  // Review states
  const [contractReviews, setContractReviews] = useState([]);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const fetchReviews = async () => {
    try {
      const response = await api.get(`/reviews/contract/${id}/`);
      setContractReviews(response.data);
    } catch (err) {
      console.error('Error fetching contract reviews:', err);
    }
  };

  const fetchContract = async () => {
    try {
      const response = await api.get(`/campaigns/contracts/${id}/`);
      setContract(response.data);
    } catch (err) {
      console.error('Error fetching contract details:', err);
      setErrorMsg('Failed to load contract details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContract();
    fetchReviews();
  }, [id]);

  const handleSignContract = async (e) => {
    e.preventDefault();
    if (!typedName.trim()) return;

    setSigning(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const response = await api.post(`/campaigns/contracts/${id}/sign/`, {
        signature: typedName
      });
      setContract(response.data);
      setSuccessMsg('Contract signed successfully!');
      setTypedName('');
    } catch (err) {
      console.error('Error signing contract:', err);
      setErrorMsg('Failed to sign contract. Try again.');
    } finally {
      setSigning(false);
    }
  };

  const handleSubmitMilestone = async (e) => {
    e.preventDefault();
    if (!deliverablesText.trim()) return;

    setSubmittingMilestone(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await api.post(`/campaigns/milestones/${activeMilestoneId}/submit/`, {
        deliverables: deliverablesText
      });
      setSuccessMsg('Deliverables submitted successfully!');
      setDeliverablesText('');
      setActiveMilestoneId(null);
      fetchContract();
    } catch (err) {
      console.error('Error submitting milestone:', err);
      setErrorMsg('Failed to submit deliverables.');
    } finally {
      setSubmittingMilestone(false);
    }
  };

  const handleReviewMilestone = async (action) => {
    if (action === 'REJECT' && !reviewFeedback.trim()) {
      setErrorMsg('Feedback explaining revision requirements is required on rejection.');
      return;
    }

    setReviewingMilestone(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await api.post(`/campaigns/milestones/${reviewMilestoneId}/review/`, {
        action: action,
        feedback: reviewFeedback
      });
      setSuccessMsg(action === 'APPROVE' ? 'Milestone deliverables approved!' : 'Revision request sent successfully.');
      setReviewFeedback('');
      setReviewMilestoneId(null);
      fetchContract();
    } catch (err) {
      console.error('Error reviewing milestone:', err);
      setErrorMsg('Failed to submit review.');
    } finally {
      setReviewingMilestone(false);
    }
  };

  const handleLockEscrow = async () => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await api.post(`/payments/escrows/${id}/lock/`);
      setSuccessMsg('Budget successfully locked in platform Escrow account!');
      fetchContract();
    } catch (err) {
      console.error('Error locking escrow:', err);
      if (err.response && err.response.data && err.response.data.detail) {
        setErrorMsg(err.response.data.detail);
      } else {
        setErrorMsg('Failed to lock escrow budget. Check wallet balance.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReleaseEscrow = async () => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await api.post(`/payments/escrows/${id}/release/`);
      setSuccessMsg('Escrow payout released successfully to creator!');
      fetchContract();
    } catch (err) {
      console.error('Error releasing escrow:', err);
      if (err.response && err.response.data && err.response.data.detail) {
        setErrorMsg(err.response.data.detail);
      } else {
        setErrorMsg('Failed to release escrow funds.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 rounded-full border-4 border-indigo-500/25 border-t-indigo-500 animate-spin"></div>
      </div>
    );
  }

  if (errorMsg && !contract) {
    return (
      <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-200 flex items-center gap-3">
        <FiAlertCircle className="w-5 h-5 text-red-400 shrink-0" />
        <span>{errorMsg}</span>
      </div>
    );
  }

  const isBiz = contract.business_details?.id === user.id;
  const isCreator = contract.creator_details?.id === user.id;
  const amHost = isBiz;

  const signedByMe = isBiz ? !!contract.business_signature : !!contract.creator_signature;
  const partnerSigned = isBiz ? !!contract.creator_signature : !!contract.business_signature;
  const partnerName = isBiz ? contract.creator_details?.username : contract.business_details?.company_name || contract.business_details?.username;
  const hasReviewed = contractReviews.some(r => r.reviewer === user.id);

  return (
    <div className="w-full space-y-6">
      {/* Back Header */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate(isBiz ? '/business/campaigns' : '/creator/offers')}
          className="p-2 bg-gray-900/50 hover:bg-gray-800 text-gray-400 hover:text-white rounded-xl border border-gray-800/80 transition-colors"
        >
          <FiArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-gray-150 flex items-center gap-2">
            <FiFileText className="text-indigo-400" /> Contract & Campaign Brief
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">Agreement ID: #{contract.id} • Status: <span className="text-indigo-400 font-semibold">{contract.status}</span></p>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm flex items-center gap-3">
          <FiCheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm flex items-center gap-3">
          <FiAlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left/Middle: Contract Details Sheet & Signatures */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contract Terms Agreement Sheet */}
          <div className="p-8 rounded-3xl bg-gray-900/35 border border-gray-800/80 glassmorphism relative overflow-hidden space-y-6">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl"></div>
            
            {/* Header info */}
            <div className="border-b border-gray-850 pb-6">
              <h2 className="text-lg font-bold text-gray-200">{contract.title}</h2>
              <p className="text-xs text-gray-500 mt-1">Official Campaign Cooperation Contract</p>
            </div>

            {/* Main variables */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-gray-950/45 border border-gray-850">
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Campaign Budget</p>
                <p className="text-lg font-bold text-indigo-400 mt-1">₹{contract.budget}</p>
              </div>
              <div className="p-4 rounded-2xl bg-gray-950/45 border border-gray-850">
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Completion Deadline</p>
                <p className="text-sm font-semibold text-gray-300 mt-1.5">{contract.deadline}</p>
              </div>
            </div>

            {/* Escrow Budget Security Panel */}
            <div className="p-4 rounded-2xl bg-indigo-950/20 border border-indigo-900/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                  {contract.escrow_status === 'RELEASED' ? <FiUnlock className="w-4 h-4" /> : <FiLock className="w-4 h-4" />}
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Escrow Security status</p>
                  <p className="text-xs font-semibold text-gray-300 mt-0.5">
                    {contract.escrow_status === 'HELD' && '🔒 Budget Secured in Escrow'}
                    {contract.escrow_status === 'RELEASED' && '✅ Payment Released to Creator'}
                    {!contract.escrow_status && '⚠️ Unfunded Escrow (Awaiting Deposit)'}
                  </p>
                </div>
              </div>

              {/* Payment Actions */}
              <div className="flex gap-2">
                {isBiz && !contract.escrow_status && contract.status === 'SIGNED' && (
                  <button
                    onClick={handleLockEscrow}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md transition-colors"
                  >
                    Lock Budget in Escrow
                  </button>
                )}

                {isBiz && contract.escrow_status === 'HELD' && (
                  <button
                    onClick={handleReleaseEscrow}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md transition-colors"
                  >
                    Release Escrow Payment
                  </button>
                )}
              </div>
            </div>

            {/* Campaign Brief Description */}
            <div className="space-y-2">
              <h4 className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Campaign Terms & Brief</h4>
              <div className="p-5 rounded-2xl bg-gray-950/45 border border-gray-850 text-xs text-gray-400 leading-relaxed whitespace-pre-wrap">
                {contract.brief}
              </div>
            </div>

            {/* Signatures block */}
            <div className="pt-6 border-t border-gray-850 grid grid-cols-2 gap-6">
              {/* Business signature info */}
              <div className="space-y-2">
                <p className="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Brand Authorization</p>
                {contract.business_signature ? (
                  <div className="p-4 rounded-2xl bg-gray-950/20 border border-gray-850 space-y-1">
                    <p 
                      className="text-lg text-indigo-300" 
                      style={{ fontFamily: "'Great Vibes', 'Caveat', 'Brush Script MT', cursive" }}
                    >
                      {contract.business_signature}
                    </p>
                    <p className="text-[9px] text-gray-650">Signed: {new Date(contract.business_signed_at).toLocaleDateString()}</p>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-gray-950/10 border border-dashed border-gray-850 text-[10px] text-gray-650 italic">
                    Awaiting brand signature
                  </div>
                )}
              </div>

              {/* Creator signature info */}
              <div className="space-y-2">
                <p className="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Influencer Acceptance</p>
                {contract.creator_signature ? (
                  <div className="p-4 rounded-2xl bg-gray-950/20 border border-gray-850 space-y-1">
                    <p 
                      className="text-lg text-indigo-300" 
                      style={{ fontFamily: "'Great Vibes', 'Caveat', 'Brush Script MT', cursive" }}
                    >
                      {contract.creator_signature}
                    </p>
                    <p className="text-[9px] text-gray-650">Signed: {new Date(contract.creator_signed_at).toLocaleDateString()}</p>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-gray-950/10 border border-dashed border-gray-850 text-[10px] text-gray-650 italic">
                    Awaiting creator signature
                  </div>
                )}
              </div>
            </div>

            {/* Review Block */}
            {contract.status === 'COMPLETED' && (
              <div className="pt-6 border-t border-gray-850 space-y-3">
                <h4 className="text-[10px] text-gray-550 font-bold uppercase tracking-wider">Campaign Feedback Rating</h4>
                {hasReviewed ? (
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
                    <FiCheckCircle className="w-4 h-4 text-emerald-400" />
                    <span>You have submitted your feedback for this campaign contract.</span>
                  </div>
                ) : (
                  <button
                    onClick={() => setReviewModalOpen(true)}
                    className="py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-md"
                  >
                    Leave Campaign Review
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Signature Box (if not signed by me yet) */}
          {!signedByMe && contract.status === 'DRAFT' && (
            <div className="p-6 rounded-3xl bg-indigo-600/5 border border-indigo-500/25 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2">
                  <FiEdit3 className="text-indigo-400" /> Sign Contract Agreement
                </h3>
                <p className="text-xs text-gray-500 mt-1">To finalize cooperation, type your full name in the signature field.</p>
              </div>

              <form onSubmit={handleSignContract} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                  <div>
                    <label className="block text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Type Your Legal Name</label>
                    <input
                      type="text"
                      required
                      value={typedName}
                      onChange={(e) => setTypedName(e.target.value)}
                      placeholder="e.g. Alex Business"
                      className="w-full px-4 py-2.5 bg-gray-950/40 border border-gray-850 rounded-xl text-xs text-gray-250 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Stylized script preview */}
                  <div className="p-3.5 rounded-xl bg-gray-950/60 border border-gray-850 flex items-center justify-center min-h-[46px]">
                    {typedName ? (
                      <p 
                        className="text-2xl text-indigo-400"
                        style={{ fontFamily: "'Great Vibes', 'Caveat', 'Brush Script MT', cursive" }}
                      >
                        {typedName}
                      </p>
                    ) : (
                      <span className="text-[10px] text-gray-650 italic">Signature Font Preview</span>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={signing || !typedName.trim()}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl disabled:opacity-50 transition-all shadow-lg shadow-indigo-600/10 active:scale-[0.98]"
                  >
                    {signing ? 'Signing...' : 'Sign & Authorize'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Right side: Milestones Vertical Timeline */}
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-gray-900/35 border border-gray-800/80 glassmorphism space-y-6">
            <div>
              <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2">
                Campaign Progress Milestones
              </h3>
              <p className="text-[10px] text-gray-550 mt-1">Submit deliverables and track authorization steps.</p>
            </div>

            {/* Timeline element */}
            <div className="relative pl-6 border-l border-gray-850 space-y-8">
              {contract.milestones.map((m, idx) => {
                let badgeClass = 'bg-gray-800 text-gray-400 border-gray-700';
                if (m.status === 'SUBMITTED') badgeClass = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
                if (m.status === 'APPROVED') badgeClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                if (m.status === 'REJECTED') badgeClass = 'bg-red-500/10 text-red-400 border-red-500/20';

                const isCurrentPending = m.status === 'PENDING' || m.status === 'REJECTED';
                const showSubmitBtn = isCreator && isCurrentPending && contract.status === 'SIGNED';
                const showReviewBtn = isBiz && m.status === 'SUBMITTED';

                return (
                  <div key={m.id} className="relative group space-y-3">
                    {/* Node circle on timeline */}
                    <div className={`absolute -left-[31px] top-1.5 w-4 h-4 rounded-full border-4 bg-gray-950 transition-colors ${
                      m.status === 'APPROVED' ? 'border-emerald-500' : 
                      m.status === 'SUBMITTED' ? 'border-amber-500' :
                      m.status === 'REJECTED' ? 'border-red-500' : 'border-gray-800'
                    }`}></div>

                    {/* Content details */}
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-bold text-gray-250 truncate max-w-[70%]">
                          {m.title}
                        </h4>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-semibold border ${badgeClass}`}>
                          {m.status}
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-550 mt-1 leading-relaxed">{m.description}</p>
                      <p className="text-[8px] text-gray-650 mt-1 font-semibold">Due: {m.due_date}</p>
                    </div>

                    {/* Deliverables details panel if submitted */}
                    {m.deliverables && (
                      <div className="p-3 rounded-xl bg-gray-950/60 border border-gray-850 space-y-1">
                        <p className="text-[8px] text-gray-600 font-bold uppercase tracking-wider">Creator Submission</p>
                        <p className="text-[10px] text-gray-400 break-words leading-normal">{m.deliverables}</p>
                      </div>
                    )}

                    {/* Feedback details panel if reviewed */}
                    {m.feedback && (
                      <div className="p-3 rounded-xl bg-gray-950/20 border border-gray-850/40 space-y-1">
                        <p className="text-[8px] text-gray-600 font-bold uppercase tracking-wider flex items-center gap-1">
                          <FiMessageCircle /> Brand Feedback
                        </p>
                        <p className="text-[10px] text-gray-400 break-words leading-normal italic">"{m.feedback}"</p>
                      </div>
                    )}

                    {/* Creator submission actions trigger */}
                    {showSubmitBtn && (
                      <button
                        onClick={() => {
                          setActiveMilestoneId(m.id);
                          setReviewMilestoneId(null);
                        }}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <FiUploadCloud /> Submit Deliverables
                      </button>
                    )}

                    {/* Business review action trigger */}
                    {showReviewBtn && (
                      <button
                        onClick={() => {
                          setReviewMilestoneId(m.id);
                          setActiveMilestoneId(null);
                        }}
                        className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-[10px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <FiThumbsUp /> Review Submission
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Submit Deliverables Modal (Creator) */}
      {activeMilestoneId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 max-w-md w-full space-y-6 shadow-2xl animate-scale-up relative">
            <div>
              <h3 className="text-lg font-bold text-gray-150">Submit Deliverables</h3>
              <p className="text-xs text-gray-500 mt-1">Provide links/details of your content draft or final post.</p>
            </div>

            <form onSubmit={handleSubmitMilestone} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Deliverables Info / URL</label>
                <textarea
                  required
                  rows={3}
                  value={deliverablesText}
                  onChange={(e) => setDeliverablesText(e.target.value)}
                  placeholder="e.g. YouTube Draft URL: https://youtu.be/... or Google Drive Link"
                  className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-xs text-gray-250 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveMilestoneId(null)}
                  className="px-4 py-2 bg-gray-850 text-gray-300 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingMilestone || !deliverablesText.trim()}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl disabled:opacity-50"
                >
                  {submittingMilestone ? 'Submitting...' : 'Upload Submission'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Submission Modal (Business) */}
      {reviewMilestoneId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 max-w-md w-full space-y-6 shadow-2xl animate-scale-up relative">
            <div>
              <h3 className="text-lg font-bold text-gray-150">Review Deliverables</h3>
              <p className="text-xs text-gray-500 mt-1">Evaluate creator submission and record feedback notes.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Review Feedback Notes</label>
                <textarea
                  rows={3}
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  placeholder="e.g. Approved, great work! OR Please adjust lighting on 0:45 timestamp..."
                  className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-xs text-gray-250 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReviewMilestoneId(null)}
                  className="px-4 py-2 bg-gray-850 text-gray-300 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewMilestone('REJECT')}
                  disabled={reviewingMilestone || !reviewFeedback.trim()}
                  className="px-4 py-2 bg-red-600/10 hover:bg-red-600/20 text-red-400 border border-red-500/20 text-xs font-semibold rounded-xl disabled:opacity-50"
                >
                  Request Revision
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewMilestone('APPROVE')}
                  disabled={reviewingMilestone}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl"
                >
                  Approve Deliverable
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {reviewModalOpen && (
        <SubmitReviewModal
          contractId={contract.id}
          isBiz={isBiz}
          onClose={() => setReviewModalOpen(false)}
          onSuccess={() => {
            setReviewModalOpen(false);
            setSuccessMsg('Review feedback submitted successfully!');
            fetchReviews();
          }}
        />
      )}
    </div>
  );
};

export default ContractDetails;
