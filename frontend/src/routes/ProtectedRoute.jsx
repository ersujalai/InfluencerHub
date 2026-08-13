import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-gray-950">
        <div className="relative h-12 w-12">
          <div className="absolute h-12 w-12 rounded-full border-4 border-indigo-500/20"></div>
          <div className="absolute h-12 w-12 rounded-full border-4 border-t-indigo-500 animate-spin"></div>
        </div>
      </div>
    );
  }

  const token = localStorage.getItem('access_token');

  // Not logged in or missing access token -> Redirect immediately to login page with history replacement
  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }

  // Check if role is allowed
  const userRole = user.role?.toUpperCase();
  const isAllowed = allowedRoles.map(role => role.toUpperCase()).includes(userRole);

  if (!isAllowed) {
    // Redirect to their default dashboard depending on role
    if (userRole === 'ADMIN') {
      return <Navigate to="/admin/dashboard" replace />;
    } else if (userRole === 'BUSINESS') {
      return <Navigate to="/business/dashboard" replace />;
    } else if (userRole === 'CREATOR') {
      return <Navigate to="/creator/dashboard" replace />;
    } else {
      return <Navigate to="/login" replace />;
    }
  }

  // Authorized -> render child routes
  return <Outlet />;
};

export default ProtectedRoute;
