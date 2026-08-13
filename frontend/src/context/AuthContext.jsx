import React, { createContext, useState, useEffect, useContext } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const storedUser = authService.getCurrentUser();
      const accessToken = localStorage.getItem('access_token');
      
      if (accessToken && storedUser) {
        setUser(storedUser);
        try {
          // Verify & update user details from backend
          const updatedUser = await authService.getProfile();
          setUser(updatedUser);
        } catch (error) {
          console.error('Failed to sync profile on load', error);
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          localStorage.removeItem('user');
          sessionStorage.clear();
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    };

    initializeAuth();

    // Event listener for BFCache (Safari/Firefox/Chrome Back-Forward Cache) and PopState navigation
    const handlePopStateOrPageShow = (event) => {
      const accessToken = localStorage.getItem('access_token');
      // If token is missing, user is logged out, or page was restored from BFCache after logout
      if (!accessToken) {
        setUser(null);
        const publicPaths = ['/login', '/register', '/forgot-password', '/reset-password', '/'];
        if (!publicPaths.includes(window.location.pathname)) {
          window.location.replace('/login');
        }
      } else if (event?.persisted) {
        // Force sync if restored from BFCache
        initializeAuth();
      }
    };

    window.addEventListener('popstate', handlePopStateOrPageShow);
    window.addEventListener('pageshow', handlePopStateOrPageShow);

    return () => {
      window.removeEventListener('popstate', handlePopStateOrPageShow);
      window.removeEventListener('pageshow', handlePopStateOrPageShow);
    };
  }, []);

  const login = async (username, password, email = null, otp = null) => {
    setLoading(true);
    try {
      const data = await authService.login(username, password, email, otp);
      setUser(data.user);
      return data.user;
    } catch (error) {
      throw error.response?.data || { detail: 'Login failed. Please check your credentials.', message: 'Login failed. Please check your credentials.' };
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      const data = await authService.register(userData);
      return data;
    } catch (error) {
      throw error.response?.data || { detail: 'Registration failed.', message: 'Registration failed.' };
    } finally {
      setLoading(false);
    }
  };

  const sendOTP = async (email, action = null) => {
    try {
      const data = await authService.sendOTP(email, action);
      return data;
    } catch (error) {
      throw error.response?.data || { detail: 'Failed to send OTP.', message: 'Failed to send OTP.' };
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error', error);
    } finally {
      setUser(null);
      setLoading(false);
      // Immediately replace history URL with /login so user cannot press Back to return
      window.location.replace('/login');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, sendOTP, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
