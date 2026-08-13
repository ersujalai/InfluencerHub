import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FiMail, FiLock, FiAlertCircle, FiEye, FiEyeOff } from 'react-icons/fi';
import api from '../services/api';
import Logo from '../components/Logo';
import BackButton from '../components/BackButton';
import OTPInput from '../components/OTPInput';

const ResetPassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const initialEmail = location.state?.email || '';

  const [apiError, setApiError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [otpVal, setOtpVal] = useState('');

  // Resend OTP Cooldown
  const [countdown, setCountdown] = useState(0);
  const [otpLoading, setOtpLoading] = useState(false);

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
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: initialEmail
    }
  });

  const emailVal = watch('email');

  const handleSendOTP = async () => {
    if (!emailVal || !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(emailVal)) {
      setApiError('Please enter a valid email address first.');
      return;
    }
    setOtpLoading(true);
    setApiError('');
    setSuccessMsg('');
    try {
      const response = await api.post('/auth/forgot-password/', { email: emailVal });
      if (response.data.success) {
        setSuccessMsg(response.data.message || 'OTP code sent successfully to your email.');
        setCountdown(30);
      } else {
        setApiError(response.data.message || 'Failed to send OTP.');
      }
    } catch (err) {
      setApiError(err.response?.data?.message || 'Failed to send OTP. User not found.');
    } finally {
      setOtpLoading(false);
    }
  };

  const onSubmit = async (data) => {
    if (otpVal.length !== 6) {
      setApiError('Please enter the complete 6-digit OTP verification code.');
      return;
    }
    setLoading(true);
    setApiError('');
    setSuccessMsg('');
    try {
      const response = await api.post('/auth/reset-password/', {
        email: data.email,
        otp: otpVal,
        new_password: data.new_password
      });
      if (response.data.success) {
        setSuccessMsg('Password reset successfully! Redirecting to login...');
        setTimeout(() => {
          navigate('/login');
        }, 1500);
      } else {
        setApiError(response.data.message || 'Password reset failed.');
      }
    } catch (err) {
      setApiError(err.response?.data?.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 relative overflow-hidden px-4 py-12">
      {/* Background glowing blobs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-indigo-600/10 blur-3xl"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 h-80 rounded-full bg-purple-600/10 blur-3xl"></div>

      {/* Reset Password Card */}
      <div className="w-full max-w-md p-8 rounded-2xl glassmorphism glow-primary relative z-10 flex flex-col items-center">
        <BackButton />
        <Link to="/" className="mb-6 flex justify-center hover:scale-105 transition-transform duration-300">
          <Logo expanded={true} />
        </Link>
        
        <div className="text-center mb-8 w-full">
          <h1 className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-3xl font-extrabold text-transparent tracking-tight">
            Reset Password
          </h1>
          <p className="text-gray-400 text-sm mt-2">Enter the verification code to reset password</p>
        </div>

        {apiError && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-sm flex items-center gap-3 w-full">
            <FiAlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <span className="break-words w-full">{apiError}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-sm flex items-center gap-3 w-full">
            <span className="w-full">{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 w-full">
          {/* Email */}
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
                {otpLoading ? 'Sending...' : countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
              </button>
            </div>
            {errors.email && <p className="text-red-400 text-xs mt-1.5">{errors.email.message}</p>}
          </div>

          {/* OTP Code */}
          <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/10 space-y-2">
            <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-wider text-center">Email Verification Code</label>
            <OTPInput 
              value={otpVal} 
              onChange={setOtpVal} 
              onComplete={(code) => {
                setOtpVal(code);
                setApiError('');
              }}
            />
          </div>

          {/* New Password */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">New Password</label>
            <div className="relative flex items-center">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                <FiLock className="w-5 h-5" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                {...register('new_password', { 
                  required: 'New password is required',
                  minLength: { value: 6, message: 'Password must be at least 6 characters' }
                })}
                placeholder="••••••••"
                className={`w-full pl-11 pr-11 py-3 bg-gray-900/50 border rounded-xl text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 transition-all ${
                  errors.new_password ? 'border-red-500/50 focus:ring-red-500/20' : 'border-gray-800/80 focus:border-indigo-500/50 focus:ring-indigo-500/20'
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
            {errors.new_password && <p className="text-red-400 text-xs mt-1.5">{errors.new_password.message}</p>}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-650 hover:to-pink-650 text-white font-bold rounded-xl transition-all shadow-md active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
