import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiUser, FiLock, FiMail, FiAlertCircle, FiEye, FiEyeOff } from 'react-icons/fi';
import Logo from '../components/Logo';
import BackButton from '../components/BackButton';
import OTPInput from '../components/OTPInput';

const Login = () => {
  const { user, login, sendOTP } = useAuth();
  const navigate = useNavigate();
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginMode, setLoginMode] = useState('password'); // 'password' or 'otp'
  const [showPassword, setShowPassword] = useState(false);

  // OTP States
  const [otpVal, setOtpVal] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpMsg, setOtpMsg] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Redirect to dashboard if already logged in
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (user && token) {
      const role = user.role?.toUpperCase();
      if (role === 'ADMIN') navigate('/admin/dashboard', { replace: true });
      else if (role === 'BUSINESS') navigate('/business/dashboard', { replace: true });
      else if (role === 'CREATOR') navigate('/creator/dashboard', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const emailVal = watch('email');

  const handleSendOTP = async () => {
    if (!emailVal || !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(emailVal)) {
      setApiError('Please enter a valid email address first.');
      return;
    }
    setOtpLoading(true);
    setApiError('');
    setOtpMsg('');
    try {
      await sendOTP(emailVal, 'login');
      setOtpSent(true);
      setOtpMsg('OTP code sent successfully to your email.');
      setCountdown(30);
    } catch (err) {
      setApiError(err.message || err.detail || 'Failed to send OTP. Make sure account exists.');
    } finally {
      setOtpLoading(false);
    }
  };

  const onSubmit = async (data) => {
    setLoading(true);
    setApiError('');
    try {
      let loggedUser;
      if (loginMode === 'otp') {
        if (!otpSent) {
          setApiError('Please request email OTP first.');
          setLoading(false);
          return;
        }
        if (otpVal.length !== 6) {
          setApiError('Please enter the 6-digit OTP verification code.');
          setLoading(false);
          return;
        }
        loggedUser = await login(null, null, data.email, otpVal);
      } else {
        loggedUser = await login(data.username, data.password);
      }
      
      // Redirect to correct dashboard based on role with replace: true to remove /login from history
      const role = loggedUser.role?.toUpperCase();
      if (role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true });
      } else if (role === 'BUSINESS') {
        navigate('/business/dashboard', { replace: true });
      } else if (role === 'CREATOR') {
        navigate('/creator/dashboard', { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
    } catch (err) {
      console.error(err);
      setApiError(err.message || err.detail || 'Failed to login. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 relative overflow-hidden px-4 py-12">
      {/* Background glowing blobs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-indigo-600/10 blur-3xl"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 h-80 rounded-full bg-purple-600/10 blur-3xl"></div>

      {/* Login Card */}
      <div className="w-full max-w-md p-8 rounded-2xl glassmorphism glow-primary relative z-10 flex flex-col items-center">
        <BackButton />
        <Link to="/" className="mb-6 flex justify-center hover:scale-105 transition-transform duration-300">
          <Logo expanded={true} />
        </Link>
        <div className="text-center mb-6 w-full">
          <h1 className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-3xl font-extrabold text-transparent tracking-tight">
            Welcome Back
          </h1>
          <p className="text-gray-400 text-sm mt-2">Log in to collaborate and grow</p>
        </div>

        {/* Tab Selection */}
        <div className="flex gap-4 w-full mb-6 border-b border-gray-800/80 pb-2">
          <button
            type="button"
            onClick={() => { setLoginMode('password'); setApiError(''); }}
            className={`flex-1 pb-2 text-sm font-semibold transition-all border-b-2 text-center ${
              loginMode === 'password' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-gray-300'
            }`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => { setLoginMode('otp'); setApiError(''); }}
            className={`flex-1 pb-2 text-sm font-semibold transition-all border-b-2 text-center ${
              loginMode === 'otp' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-400 hover:text-gray-300'
            }`}
          >
            Email OTP
          </button>
        </div>

        {apiError && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-sm flex items-center gap-3 w-full">
            <FiAlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <span className="break-words w-full">{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 w-full">
          {loginMode === 'password' ? (
            <>
              {/* Username */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Username</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                    <FiUser className="w-5 h-5" />
                  </span>
                  <input
                    type="text"
                    {...register('username', { required: 'Username is required' })}
                    placeholder="Enter your username"
                    className={`w-full pl-11 pr-4 py-3 bg-gray-900/50 border rounded-xl text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 transition-all ${
                      errors.username 
                        ? 'border-red-500/50 focus:ring-red-500/20' 
                        : 'border-gray-800/80 focus:border-indigo-500/50 focus:ring-indigo-500/20'
                    }`}
                  />
                </div>
                {errors.username && <p className="text-red-400 text-xs mt-1.5">{errors.username.message}</p>}
              </div>

              {/* Password */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Password</label>
                  <Link to="/forgot-password" className="text-xs text-indigo-400 hover:underline">Forgot password?</Link>
                </div>
                <div className="relative flex items-center">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                    <FiLock className="w-5 h-5" />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...register('password', { required: 'Password is required' })}
                    placeholder="••••••••"
                    className={`w-full pl-11 pr-11 py-3 bg-gray-900/50 border rounded-xl text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 transition-all ${
                      errors.password 
                        ? 'border-red-500/50 focus:ring-red-500/20' 
                        : 'border-gray-800/80 focus:border-indigo-500/50 focus:ring-indigo-500/20'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 text-gray-500 hover:text-gray-300 transition-colors p-1"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-red-400 text-xs mt-1.5">{errors.password.message}</p>}
              </div>
            </>
          ) : (
            <>
              {/* Email Address */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                      <FiMail className="w-5 h-5" />
                    </span>
                    <input
                      type="email"
                      {...register('email', { 
                        required: 'Email is required',
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: 'Invalid email address'
                        }
                      })}
                      placeholder="john@example.com"
                      className={`w-full pl-11 pr-4 py-3 bg-gray-900/50 border rounded-xl text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 transition-all ${
                        errors.email ? 'border-red-500/50 focus:ring-red-500/20' : 'border-gray-800/80 focus:border-indigo-500/50 focus:ring-indigo-500/20'
                      }`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendOTP}
                    disabled={otpLoading || countdown > 0}
                    className="px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl border border-indigo-500/35 transition-all disabled:opacity-50 whitespace-nowrap"
                  >
                    {otpLoading ? 'Sending...' : countdown > 0 ? `Resend in ${countdown}s` : 'Send OTP'}
                  </button>
                </div>
                {errors.email && <p className="text-red-400 text-xs mt-1.5">{errors.email.message}</p>}
                {otpMsg && <p className="text-emerald-400 text-xs mt-1.5">{otpMsg}</p>}
              </div>

              {/* OTP Verification Code */}
              {otpSent && (
                <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/10 space-y-2 animate-slide-in">
                  <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-wider text-center">Email OTP Verification Code</label>
                  <OTPInput 
                    value={otpVal} 
                    onChange={setOtpVal} 
                    onComplete={(code) => {
                      setOtpVal(code);
                      setApiError('');
                      // Auto submit form
                      setTimeout(() => {
                        handleSubmit(onSubmit)();
                      }, 100);
                    }}
                  />
                </div>
              )}
            </>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-bold rounded-xl transition-all shadow-[0_0_20px_-3px_rgba(99,102,241,0.3)] hover:shadow-[0_0_25px_-3px_rgba(99,102,241,0.5)] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
          >
            {loading ? 'Sign In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-gray-400">
          Don't have an account?{' '}
          <Link to="/register" className="text-indigo-400 font-semibold hover:underline">
            Sign Up
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
