import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { 
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, 
  LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler 
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { FiUsers, FiTrendingUp, FiCheckCircle, FiActivity } from 'react-icons/fi';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, BarElement, 
  ArcElement, Title, Tooltip, Legend, Filler
);

const AdminDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await api.get('/analytics/admin/');
        setData(response.data);
      } catch (err) {
        console.error('Error loading admin analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Chart 1: Monthly Campaigns Trend (Line)
  const lineChartData = {
    labels: data.monthly_campaigns.map(m => m.month),
    datasets: [
      {
        fill: true,
        label: 'Campaigns Count',
        data: data.monthly_campaigns.map(m => m.campaigns),
        borderColor: 'rgb(99, 102, 241)',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        tension: 0.4,
      },
      {
        fill: true,
        label: 'Platform Volume (₹)',
        data: data.monthly_campaigns.map(m => m.volume),
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4,
        yAxisID: 'y1',
      }
    ],
  };

  const lineChartOptions = {
    responsive: true,
    plugins: {
      legend: { labels: { color: '#9ca3af', font: { family: 'Outfit' } } },
      tooltip: { bodyFont: { family: 'Outfit' }, titleFont: { family: 'Outfit' } }
    },
    scales: {
      x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#9ca3af' } },
      y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#9ca3af' } },
      y1: { type: 'linear', position: 'right', grid: { drawOnChartArea: false }, ticks: { color: '#9ca3af' } }
    }
  };

  // Chart 2: Creator Categories Breakdown (Doughnut)
  const doughnutData = {
    labels: data.categories_breakdown.map(c => c.category),
    datasets: [
      {
        data: data.categories_breakdown.map(c => c.count),
        backgroundColor: [
          'rgba(99, 102, 241, 0.8)',
          'rgba(16, 185, 129, 0.8)',
          'rgba(245, 158, 11, 0.8)',
          'rgba(236, 72, 153, 0.8)',
          'rgba(96, 165, 250, 0.8)',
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

  // Chart 3: Top Businesses Spent (Bar)
  const barData = {
    labels: data.top_businesses.map(b => b.company_name),
    datasets: [
      {
        label: 'Total Budget Spent (₹)',
        data: data.top_businesses.map(b => b.total_spent),
        backgroundColor: 'rgba(16, 185, 129, 0.85)',
        borderRadius: 8,
      }
    ]
  };

  const barOptions = {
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
    <div className="space-y-8 text-left">
      {/* Welcome Banner */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-red-500/10 via-amber-500/10 to-indigo-500/10 border border-red-500/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-red-500/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
        <h1 className="text-3xl font-extrabold text-gray-100 tracking-tight">Platform Management Console</h1>
        <p className="text-gray-400 mt-2 max-w-xl">
          Logged in as <span className="text-indigo-400 font-semibold">{user?.username}</span> (Super Admin). 
          Manage platform revenue, verification approvals, and user reports.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Total Users', value: data.total_creators + data.total_businesses, icon: FiUsers, color: 'text-indigo-400', bg: 'bg-indigo-500/10 border-indigo-500/20' },
          { label: 'Platform Revenue', value: `₹${data.platform_revenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, icon: FiTrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
          { label: 'Escrow Volume', value: `₹${data.platform_volume.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, icon: FiActivity, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
          { label: 'Contract Success', value: `${data.completion_rate}%`, icon: FiCheckCircle, color: 'text-pink-400', bg: 'bg-pink-500/10 border-pink-500/20' },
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
        {/* Monthly Campaigns Line Chart */}
        <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 lg:col-span-2 space-y-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Monthly Campaigns & Platform Volume</h3>
          <div className="h-72 flex items-center justify-center">
            <Line data={lineChartData} options={lineChartOptions} />
          </div>
        </div>

        {/* Categories Breakdown Doughnut */}
        <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Top Creator Categories</h3>
          <div className="h-72 flex items-center justify-center">
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </div>
        </div>
      </div>

      {/* Bottom Rankings Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Businesses */}
        <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Top Spender Businesses</h3>
          <div className="h-64 flex items-center justify-center">
            <Bar data={barData} options={barOptions} />
          </div>
        </div>

        {/* Top Creators Table */}
        <div className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Top Performing Creators</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-800 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  <th className="pb-3">Creator</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3">Followers</th>
                  <th className="pb-3">Avg Rating</th>
                  <th className="pb-3 text-right">Total Earnings</th>
                </tr>
              </thead>
              <tbody className="text-xs text-gray-300 divide-y divide-gray-850/30">
                {data.top_creators.map((c, i) => (
                  <tr key={i} className="hover:bg-gray-950/20 transition-colors">
                    <td className="py-3 font-semibold text-gray-200">@{c.username}</td>
                    <td className="py-3">{c.category || 'N/A'}</td>
                    <td className="py-3">{c.followers.toLocaleString()}</td>
                    <td className="py-3 text-amber-400">★ {c.rating}</td>
                    <td className="py-3 text-right text-emerald-400 font-bold">₹{c.earnings.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
