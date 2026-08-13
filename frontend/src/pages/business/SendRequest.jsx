import { FaRupeeSign } from 'react-icons/fa';
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import api from '../../services/api';
import { FiArrowLeft, FiAlertCircle, FiCheck, FiCalendar } from 'react-icons/fi';
import WritingAssistant from '../../components/WritingAssistant';


const SendRequest = () => {
  const { id } = useParams(); // CreatorProfile ID
  const navigate = useNavigate();

  const [creatorProfile, setCreatorProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm();

  const titleVal = watch('title');
  const categoryVal = creatorProfile?.category || 'Lifestyle';

  useEffect(() => {
    const fetchCreatorDetails = async () => {
      try {
        const response = await api.get(`/creators/${id}/`);
        setCreatorProfile(response.data);
      } catch (err) {
        console.error('Error fetching creator profile details:', err);
        setErrorMsg('Failed to load creator profile details.');
      } finally {
        setLoading(false);
      }
    };
    fetchCreatorDetails();
  }, [id]);

  const onSubmit = async (data) => {
    if (!creatorProfile?.user_id) {
      setErrorMsg('Creator ID is missing. Cannot send request.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const payload = {
        title: data.title,
        description: data.description,
        budget: parseFloat(data.budget),
        deadline: data.deadline,
        creator: creatorProfile.user_id, // Links to custom User ID
      };

      await api.post('/campaigns/requests/', payload);
      setSuccessMsg('Collaboration request sent successfully!');
      
      // Clear forms or redirect to campaigns board after a short delay
      setTimeout(() => {
        navigate('/business/campaigns');
      }, 1500);
    } catch (err) {
      console.error('Error creating campaign request:', err);
      let msg = 'Failed to send collaboration request. Please try again.';
      if (err.response?.data) {
        const dataErr = err.response.data;
        if (typeof dataErr === 'object') {
          msg = Object.keys(dataErr).map(k => `${k}: ${dataErr[k]}`).join(' | ');
        }
      }
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-10 w-10 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
      </div>
    );
  }

  if (errorMsg && !creatorProfile) {
    return (
      <div className="max-w-md mx-auto mt-12 text-center p-8 rounded-2xl bg-gray-900/30 border border-gray-800/80 glassmorphism space-y-4">
        <FiAlertCircle className="w-12 h-12 text-red-400 mx-auto" />
        <h3 className="text-lg font-bold text-gray-200">Error Loading Creator</h3>
        <p className="text-sm text-gray-500">{errorMsg}</p>
        <Link to="/business/search" className="inline-block px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 transition-colors">
          Back to Discover
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <Link 
        to={`/business/creator/${id}`}
        className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-indigo-400 transition-colors"
      >
        <FiArrowLeft className="w-4 h-4" /> Back to Profile
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-gray-100">Send Collaboration Request</h1>
        <p className="text-sm text-gray-400 mt-1">
          Initiate a new campaign offer for <span className="text-indigo-400 font-semibold">@{creatorProfile?.username}</span>
        </p>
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

      <form onSubmit={handleSubmit(onSubmit)} className="p-8 rounded-2xl bg-gray-900/30 border border-gray-800/80 space-y-6 glassmorphism">
        {/* Campaign Title */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Campaign / Collab Title</label>
          <input
            type="text"
            {...register('title', { required: 'Campaign title is required' })}
            placeholder="e.g. Autumn Clothing Instagram Promotion"
            className={`w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all ${
              errors.title ? 'border-red-500/50 focus:ring-red-500/20' : ''
            }`}
          />
          {errors.title && <p className="text-red-400 text-xs mt-1.5">{errors.title.message}</p>}
        </div>

        {/* Budget & Deadline Group */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Budget */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Offered Budget (₹)</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                <FaRupeeSign className="w-4 h-4" />
              </span>
              <input
                type="number"
                step="0.01"
                {...register('budget', { 
                  required: 'Budget is required', 
                  min: { value: 0.01, message: 'Budget must be greater than 0' } 
                })}
                placeholder="0.00"
                className={`w-full pl-10 pr-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all ${
                  errors.budget ? 'border-red-500/50 focus:ring-red-500/20' : ''
                }`}
              />
            </div>
            {errors.budget && <p className="text-red-400 text-xs mt-1.5">{errors.budget.message}</p>}
          </div>

          {/* Deadline */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Completion Deadline</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                <FiCalendar className="w-4 h-4" />
              </span>
              <input
                type="date"
                {...register('deadline', { 
                  required: 'Deadline date is required',
                  validate: value => new Date(value) > new Date() || 'Deadline must be in the future'
                })}
                className={`w-full pl-10 pr-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all ${
                  errors.deadline ? 'border-red-500/50 focus:ring-red-500/20' : ''
                }`}
              />
            </div>
            {errors.deadline && <p className="text-red-400 text-xs mt-1.5">{errors.deadline.message}</p>}
          </div>
        </div>

        {/* Campaign Description / Deliverables */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Campaign Brief & Deliverables</label>
            <WritingAssistant
              mode="brief"
              contextData={{ title: titleVal, category: categoryVal }}
              onInsert={(text) => setValue('description', text)}
            />
          </div>
          <textarea
            {...register('description', { required: 'Brief description is required' })}
            rows={5}
            placeholder="Outline what you want the creator to do (e.g. 1 Instagram Post, 2 Stories, tag @yourbrand, keep post live for 30 days)..."
            className={`w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all resize-none ${
              errors.description ? 'border-red-500/50 focus:ring-red-500/20' : ''
            }`}
          ></textarea>
          {errors.description && <p className="text-red-400 text-xs mt-1.5">{errors.description.message}</p>}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-2">
          <Link
            to={`/business/creator/${id}`}
            className="px-5 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold rounded-xl transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-indigo-500/20 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {submitting ? 'Sending Request...' : 'Send Request'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SendRequest;
