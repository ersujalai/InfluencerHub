import React, { useState } from 'react';
import api from '../../services/api';
import { FiStar, FiX, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';

const SubmitReviewModal = ({ contractId, isBiz, onClose, onSuccess }) => {
  const [rating, setRating] = useState(5);
  const [communicationRating, setCommunicationRating] = useState(5);
  const [qualityRating, setQualityRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const renderStars = (currentVal, setter) => {
    return (
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setter(star)}
            className="focus:outline-none transition-transform hover:scale-110"
          >
            <FiStar 
              className={`w-6 h-6 ${star <= currentVal ? 'text-amber-400 fill-amber-400' : 'text-gray-600'}`} 
            />
          </button>
        ))}
      </div>
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reviewText.trim()) {
      setErrorMsg('Review feedback text is required.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      await api.post('/reviews/', {
        contract: contractId,
        rating,
        communication_rating: communicationRating,
        quality_rating: qualityRating,
        review_text: reviewText
      });
      onSuccess();
    } catch (err) {
      console.error('Error submitting review:', err);
      if (err.response && err.response.data && err.response.data.detail) {
        setErrorMsg(err.response.data.detail);
      } else {
        setErrorMsg('Failed to submit campaign review.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-3xl p-6 max-w-md w-full space-y-6 shadow-2xl animate-scale-up relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white"
        >
          <FiX className="w-5 h-5" />
        </button>

        <div>
          <h3 className="text-lg font-bold text-gray-150">Submit Campaign Review</h3>
          <p className="text-xs text-gray-500 mt-1">Provide feedback on cooperation quality and ratings. Reviews will update profiles ratings.</p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
            <FiAlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Overall rating */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-300">Overall Rating</span>
            {renderStars(rating, setRating)}
          </div>

          {/* Comm rating */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-300">Communication</span>
            {renderStars(communicationRating, setCommunicationRating)}
          </div>

          {/* Quality/Clarity rating */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-300">
              {isBiz ? 'Quality of Deliverables' : 'Clarity of Brief & Payment'}
            </span>
            {renderStars(qualityRating, setQualityRating)}
          </div>

          {/* Review text */}
          <div className="space-y-2">
            <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Review Feedback Details</label>
            <textarea
              required
              rows="4"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder={isBiz ? 'Describe deliverable quality, deadlines compliance, and team cooperation...' : 'Describe brief clarity, payment speeds, and brand team communications...'}
              className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-xs text-gray-250 placeholder-gray-650 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SubmitReviewModal;
