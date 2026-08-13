import { FaRupeeSign } from 'react-icons/fa';
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { 
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, 
  LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler 
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { FiUsers, FiBriefcase, FiPlusCircle, FiLock, FiStar, FiZap } from 'react-icons/fi';
import MatchResults from '../../components/MatchResults';


ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, BarElement, 
  ArcElement, Title, Tooltip, Legend, Filler
);

const BusinessDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [suggestions, setSuggestions] = useState([]);
  const [mlMatches, setMlMatches] = useState([]);
  const [mlLoading, setMlLoading] = useState(true);
  const [showMlPanel, setShowMlPanel] = useState(true);

  const fetchMlMatches = async () => {
    setMlLoading(true);
    try {
      const response = await api.get('/ml/match/');
      setMlMatches(response.data);
    } catch (err) {
      console.error('Error fetching ML matches:', err);
    } finally {
      setMlLoading(false);
    }
  };

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await api.get('/analytics/business/');
        setData(response.data);
      } catch (err) {
        console.error('Error loading business analytics:', err);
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
    fetchAnalytics();
    fetchSuggestions();
    fetchMlMatches();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Chart 1: Monthly Spending (Bar)
  const barChartData = {
    labels: data.monthly_spending.map(m => m.month),
    datasets: [
      {
        label: 'Monthly Spent (₹)',
        data: data.monthly_spending.map(m => m.amount),
        backgroundColor: 'rgba(139, 92, 246, 0.85)',
        borderColor: 'rgb(139, 92, 246)',
        borderWidth: 1,
        borderRadius: 8,
      }
    ],
  };

  const barChartOptions = {
    responsive: true,
    plugins: {
      legend: { labels: { color: '#9ca3af', font: { family: 'Outfit' } } }
    },
    scales: {
      x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#9ca3af' } },
      y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#9ca3af' } }
    }
  };

  // Chart 2: Hired Categories Breakdown (Doughnut)
  const doughnutData = {
    labels: data.category_hires.map(c => c.category),
    datasets: [
      {
        data: data.category_hires.map(c => c.count),
        backgroundColor: [
          'rgba(139, 92, 246, 0.8)',
          'rgba(236, 72, 153, 0.8)',
          'rgba(99, 102, 241, 0.8)',
          'rgba(16, 185, 129, 0.8)',
          'rgba(245, 158, 11, 0.8)',
        ],
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    plugins: {
      legend: { position: 'bottom', labels: { color: '#9ca3af', font: { family: 'Outfit' } } }
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-indigo-500/10 border border-purple-500/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
        <h1 className="text-3xl font-extrabold text-gray-100 tracking-tight">
          Welcome back, <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">{user?.first_name || user?.username}</span>!
        </h1>
        <p className="text-gray-400 mt-2 max-w-xl">
          Scale your reach by collaborating with top influencers. Create a campaign and browse creators today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Active Campaigns', value: data.active_campaigns, icon: FiBriefcase, color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
          { label: 'Completed Campaigns', value: data.completed_campaigns, icon: FiUsers, color: 'text-indigo-400', bg: 'bg-indigo-500/10 border-indigo-500/20' },
          { label: 'Total Budget Spent', value: `₹${data.total_spent.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, icon: FaRupeeSign, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
          { label: 'Funds In Escrow', value: `₹${data.total_escrowed.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, icon: FiLock, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Spending Bar Chart */}
        <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 lg:col-span-2 space-y-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Marketing Spend Over Time</h3>
          <div className="h-72 flex items-center justify-center">
            <Bar data={barChartData} options={barChartOptions} />
          </div>
        </div>

        {/* Hired Categories Doughnut */}
        <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Hired Creator Categories</h3>
          <div className="h-72 flex items-center justify-center">
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </div>
        </div>
      </div>

      {/* Quick Actions & Metrics Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Quick Actions</h3>
            <p className="text-xs text-gray-500 mt-1">Start a new campaign request or find talented creators instantly.</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => navigate('/business/search')}
              className="py-3 px-4 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <FiPlusCircle className="w-4 h-4" /> Find Creators
            </button>
            <button 
              onClick={() => navigate('/business/campaigns')}
              className="py-3 px-4 bg-gray-800 hover:bg-gray-700 text-gray-250 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-gray-700"
            >
              View Campaigns
            </button>
          </div>
        </div>

        {/* Brand Ratings Profile */}
        <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-4 flex items-center gap-6">
          <div className="w-20 h-20 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex flex-col items-center justify-center">
            <FiStar className="w-8 h-8 text-purple-400 fill-purple-400" />
            <span className="text-xl font-bold mt-1 text-gray-200">{data.average_rating_given || '0.0'}</span>
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-gray-250">Average Rating Given</h4>
            <p className="text-xs text-gray-500 leading-relaxed">
              Your average score evaluation for completed campaigns. Providing ratings helps build a trustworthy community network.
            </p>
          </div>
        </div>
      </div>

      {/* ML Recommended Creator Matches Section */}
      <div className="space-y-4">
        <MatchResults 
          results={mlMatches}
          loading={mlLoading}
          onRefresh={fetchMlMatches}
          title="Top Recommended Creators (ML Matching)"
        />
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

export default BusinessDashboard;
