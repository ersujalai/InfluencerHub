import { FaRupeeSign } from 'react-icons/fa';
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { 
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, 
  LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler 
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import {FiBriefcase, FiStar, FiActivity, FiUsers, FiCompass, FiZap, FiAlertTriangle, FiCheckCircle } from 'react-icons/fi';


ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, BarElement, 
  ArcElement, Title, Tooltip, Legend, Filler
);

const CreatorDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [suggestions, setSuggestions] = useState([]);
  const [recommendedCampaigns, setRecommendedCampaigns] = useState([]);
  const [recsLoading, setRecsLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await api.get('/analytics/creator/');
        setData(response.data);
      } catch (err) {
        console.error('Error loading creator analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    const fetchSuggestions = async () => {
      try {
        const response = await api.get('/ai/suggestions/');
        setSuggestions(response.data);
      } catch (err) {
        console.error('Error loading AI suggestions:', err);
      }
    };
    const fetchRecommendedCampaigns = async () => {
      try {
        const response = await api.get('/ml/campaigns-for-creator/');
        setRecommendedCampaigns(response.data);
      } catch (err) {
        console.error('Error loading ML recommended campaigns:', err);
      } finally {
        setRecsLoading(false);
      }
    };
    fetchAnalytics();
    fetchSuggestions();
    fetchRecommendedCampaigns();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Chart 1: Monthly Earnings (Line)
  const earningsData = {
    labels: data.monthly_earnings.map(m => m.month),
    datasets: [
      {
        fill: true,
        label: 'Monthly Earnings (₹)',
        data: data.monthly_earnings.map(m => m.amount),
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4,
      }
    ]
  };

  const earningsOptions = {
    responsive: true,
    plugins: {
      legend: { labels: { color: '#9ca3af', font: { family: 'Outfit' } } }
    },
    scales: {
      x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#9ca3af' } },
      y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#9ca3af' } }
    }
  };

  // Chart 2: Follower Growth Trend (Line)
  const followersData = {
    labels: data.followers_history.map(m => m.month),
    datasets: [
      {
        fill: true,
        label: 'Simulated Follower Milestone Count',
        data: data.followers_history.map(m => m.followers),
        borderColor: 'rgb(99, 102, 241)',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        tension: 0.4,
      }
    ]
  };

  const followersOptions = {
    responsive: true,
    plugins: {
      legend: { labels: { color: '#9ca3af', font: { family: 'Outfit' } } }
    },
    scales: {
      x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#9ca3af' } },
      y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#9ca3af' } }
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-500/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
        <h1 className="text-3xl font-extrabold text-gray-100 tracking-tight">
          Welcome back, <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">{user?.first_name || user?.username}</span>!
        </h1>
        <p className="text-gray-400 mt-2 max-w-xl">
          Here's an overview of your creator stats and pending offers. Ready to find your next collaboration?
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Total Payouts Earned', value: `₹${data.total_earned.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, icon: FaRupeeSign, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
          { label: 'Active Campaigns', value: data.active_campaigns, icon: FiBriefcase, color: 'text-indigo-400', bg: 'bg-indigo-500/10 border-indigo-500/20' },
          { label: 'Completed Campaigns', value: data.completed_campaigns, icon: FiActivity, color: 'text-pink-400', bg: 'bg-pink-500/10 border-pink-500/20' },
          { label: 'Platform Star Rating', value: `${data.rating_average || '0.0'} ★`, icon: FiStar, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className={`p-6 rounded-2xl border ${stat.bg} relative overflow-hidden`}>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{stat.label}</p>
                  <p className="text-2xl font-bold mt-2 text-gray-100">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-xl bg-gray-900/50 ${stat.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payouts line chart */}
        <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Earnings Over Time</h3>
          <div className="h-72 flex items-center justify-center">
            <Line data={earningsData} options={earningsOptions} />
          </div>
        </div>

        {/* Followers growth trend line chart */}
        <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Follower Milestones Growth</h3>
          <div className="h-72 flex items-center justify-center">
            <Line data={followersData} options={followersOptions} />
          </div>
        </div>
      </div>

      {/* Quick Actions & Info Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Quick Actions</h3>
            <p className="text-xs text-gray-500 mt-1">Review active negotiation terms or review collaboration contracts.</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => navigate('/creator/offers')}
              className="py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <FiCompass className="w-4 h-4" /> View Offers
            </button>
            <button 
              onClick={() => navigate('/creator/wallet')}
              className="py-3 px-4 bg-gray-800 hover:bg-gray-700 text-gray-250 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-gray-700"
            >
              View Wallet
            </button>
          </div>
        </div>

        {/* Community Info Card */}
        <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-4 flex items-center gap-6">
          <div className="w-20 h-20 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex flex-col items-center justify-center">
            <FiUsers className="w-8 h-8 text-indigo-400" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-gray-250">Audience Growth</h4>
            <p className="text-xs text-gray-500 leading-relaxed">
              Your follower counts are pulled dynamically from connected channels. High engagements attract premium brand contracts.
            </p>
          </div>
        </div>
      </div>

      {/* Recommended Campaigns Section (ML Matching) */}
      <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-sm font-bold text-gray-200 uppercase tracking-wider flex items-center gap-2">
              <FiZap className="text-amber-400 animate-pulse" /> Recommended Campaigns (ML Compatibility)
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">Open sponsorship opportunities ranked by ML profile compatibility.</p>
          </div>
          <button 
            onClick={() => navigate('/creator/offers')}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            View All Offers &rarr;
          </button>
        </div>

        {recsLoading ? (
          <div className="h-32 flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : recommendedCampaigns.length === 0 ? (
          <div className="p-6 text-center text-xs text-gray-500 rounded-2xl bg-gray-950/40 border border-gray-850">
            No active open campaign opportunities found matching your profile category.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendedCampaigns.slice(0, 4).map((camp, idx) => (
              <div key={idx} className="p-5 rounded-2xl bg-gray-950/40 border border-gray-850 hover:border-indigo-500/40 space-y-3 transition-all">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h4 className="font-bold text-gray-200 text-sm">{camp.title}</h4>
                    <p className="text-[10px] text-gray-500 mt-0.5">Posted by @{camp.business_username}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-extrabold shrink-0">
                    {camp.compatibility_percentage}% Match
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-emerald-400 font-bold flex items-center">
                    <FaRupeeSign className="w-3 h-3" /> {camp.budget?.toLocaleString()} Budget
                  </span>
                  {camp.deadline && (
                    <span className="text-[10px] text-gray-500">Deadline: {camp.deadline}</span>
                  )}
                </div>

                {/* Missing Requirements Warnings */}
                {camp.missing_requirements && camp.missing_requirements.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-amber-500/5 border border-amber-500/15 space-y-1 text-[11px] text-amber-300">
                    <p className="font-bold text-[10px] uppercase flex items-center gap-1 text-amber-400">
                      <FiAlertTriangle className="w-3 h-3" /> Unmet Criteria:
                    </p>
                    {camp.missing_requirements.map((req, rIdx) => (
                      <p key={rIdx} className="text-gray-400 text-[10px]">• {req}</p>
                    ))}
                  </div>
                )}

                {/* Concrete Profile Improvement Suggestions */}
                {camp.improvement_suggestions && camp.improvement_suggestions.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-indigo-500/5 border border-indigo-500/15 space-y-1 text-[11px] text-indigo-300">
                    <p className="font-bold text-[10px] uppercase flex items-center gap-1 text-indigo-400">
                      <FiZap className="w-3 h-3 text-amber-400" /> Actionable Profile Improvement:
                    </p>
                    {camp.improvement_suggestions.map((sug, sIdx) => (
                      <p key={sIdx} className="text-gray-300 text-[10px]">💡 {sug}</p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AI Optimization Suggestions */}
      {suggestions.length > 0 && (
        <div className="p-6 rounded-3xl bg-indigo-600/[0.03] border border-indigo-500/15 space-y-4">
          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <FiStar className="text-indigo-400 animate-pulse" /> AI Optimization Insights
            </h3>
            <p className="text-[10px] text-gray-500 mt-1">Actionable recommendations calculated from your platform metrics.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {suggestions.map((s, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-gray-900/40 border border-gray-800 text-xs text-gray-300 leading-relaxed text-left">
                {s}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CreatorDashboard;
