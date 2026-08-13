import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';

// Pages
import LandingPage from '../pages/LandingPage';
import Login from '../pages/Login';
import Register from '../pages/Register';
import ForgotPassword from '../pages/ForgotPassword';
import ResetPassword from '../pages/ResetPassword';
import CreatorDashboard from '../pages/creator/CreatorDashboard';
import BusinessDashboard from '../pages/business/BusinessDashboard';
import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminUsers from '../pages/admin/AdminUsers';
import AdminApprovals from '../pages/admin/AdminApprovals';
import AdminTransactions from '../pages/admin/AdminTransactions';
import AdminSettings from '../pages/admin/AdminSettings';
import BusinessProfile from '../pages/business/BusinessProfile';
import CreatorProfile from '../pages/creator/CreatorProfile';
import ChangePassword from '../pages/ChangePassword';
import CreatorSearch from '../pages/business/CreatorSearch';
import CreatorProfileView from '../pages/business/CreatorProfileView';
import SendRequest from '../pages/business/SendRequest';
import CreatorOffers from '../pages/creator/CreatorOffers';
import BusinessOffers from '../pages/business/BusinessOffers';
import Chat from '../pages/chat/Chat';
import MeetingsList from '../pages/meetings/MeetingsList';
import MeetingRoom from '../pages/meetings/MeetingRoom';
import ContractDetails from '../pages/contracts/ContractDetails';
import WalletView from '../pages/payments/WalletView';

// Layouts & Guards
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';

// Helper inline page components for unfinished modules
const PlaceholderPage = ({ title }) => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
    <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl text-indigo-400">
      <span className="text-sm font-semibold capitalize tracking-wide">{title} Module</span>
    </div>
    <h2 className="text-2xl font-bold text-gray-200">Coming Soon in Next Module</h2>
    <p className="text-gray-500 max-w-sm">
      This section is under active development. You will be able to manage this feature once the corresponding module is built.
    </p>
  </div>
);

const AppRoutes = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center gap-4">
        <div className="relative w-16 h-16 flex items-center justify-center">
          <Logo expanded={false} className="w-full h-full" />
          <div className="absolute -inset-2 border-2 border-t-indigo-500 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  // Root redirect handler
  const getRootRedirect = () => {
    if (!user) return <Navigate to="/" replace />;
    
    const role = user.role?.toUpperCase();
    if (role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
    if (role === 'BUSINESS') return <Navigate to="/business/dashboard" replace />;
    if (role === 'CREATOR') return <Navigate to="/creator/dashboard" replace />;
    
    return <Navigate to="/login" replace />;
  };

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Shared Fullscreen Protected Call Room */}
      <Route element={<ProtectedRoute allowedRoles={['BUSINESS', 'CREATOR']} />}>
        <Route path="/meeting/:roomName" element={<MeetingRoom />} />
      </Route>

      {/* Protected Creator Routes */}
      <Route element={<ProtectedRoute allowedRoles={['CREATOR']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/creator/dashboard" element={<CreatorDashboard />} />
          <Route path="/creator/offers" element={<CreatorOffers />} />
          <Route path="/creator/chat" element={<Chat />} />
          <Route path="/creator/meetings" element={<MeetingsList />} />
          <Route path="/creator/contract/:id" element={<ContractDetails />} />
          <Route path="/creator/wallet" element={<WalletView />} />
          <Route path="/creator/profile" element={<CreatorProfile />} />
          <Route path="/creator/settings" element={<ChangePassword />} />
        </Route>
      </Route>

      {/* Protected Business Routes */}
      <Route element={<ProtectedRoute allowedRoles={['BUSINESS']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/business/dashboard" element={<BusinessDashboard />} />
          <Route path="/business/search" element={<CreatorSearch />} />
          <Route path="/business/creator/:id" element={<CreatorProfileView />} />
          <Route path="/business/send-request/:id" element={<SendRequest />} />
          <Route path="/business/campaigns" element={<BusinessOffers />} />
          <Route path="/business/chat" element={<Chat />} />
          <Route path="/business/meetings" element={<MeetingsList />} />
          <Route path="/business/contract/:id" element={<ContractDetails />} />
          <Route path="/business/wallet" element={<WalletView />} />
          <Route path="/business/profile" element={<BusinessProfile />} />
          <Route path="/business/settings" element={<ChangePassword />} />
        </Route>
      </Route>

      {/* Protected Admin Routes */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/approvals" element={<AdminApprovals />} />
          <Route path="/admin/transactions" element={<AdminTransactions />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
        </Route>
      </Route>

      {/* Fallback Redirects */}
      <Route path="/" element={<LandingPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
