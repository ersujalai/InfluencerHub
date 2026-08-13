import api from './api';

const authService = {
  login: async (username, password, email = null, otp = null) => {
    const payload = email && otp ? { email, otp } : { username, password };
    const response = await api.post('/auth/login/', payload);
    const data = response.data.success ? response.data.data : response.data;
    if (data.access) {
      localStorage.setItem('access_token', data.access);
      localStorage.setItem('refresh_token', data.refresh);
      localStorage.setItem('user', JSON.stringify(data.user));
    }
    return data;
  },

  register: async (userData) => {
    const response = await api.post('/auth/register/', userData);
    return response.data.success ? response.data.data : response.data;
  },

  sendOTP: async (email, action = null) => {
    const response = await api.post('/auth/register/send-otp/', { email, action });
    return response.data.success ? response.data.data : response.data;
  },

  logout: async () => {
    const refreshToken = localStorage.getItem('refresh_token');
    try {
      if (refreshToken) {
        await api.post('/auth/logout/', { refresh: refreshToken });
      }
    } catch (error) {
      console.error('Logout error on backend:', error);
    } finally {
      // Remove all auth tokens and clear session storage immediately
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      sessionStorage.clear();
    }
  },

  getCurrentUser: () => {
    try {
      const userStr = localStorage.getItem('user');
      return userStr && userStr !== "undefined" ? JSON.parse(userStr) : null;
    } catch (e) {
      console.error("Stale user state inside local storage", e);
      return null;
    }
  },

  getProfile: async () => {
    const response = await api.get('/auth/profile/');
    localStorage.setItem('user', JSON.stringify(response.data));
    return response.data;
  }
};

export default authService;
