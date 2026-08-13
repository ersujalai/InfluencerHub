import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { FiMail, FiAlertCircle } from 'react-icons/fi';
import api from '../services/api';
import Logo from '../components/Logo';
import BackButton from '../components/BackButton';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    setApiError('');
    setSuccessMsg('');
    try {
      const response = await api.post('/auth/forgot-password/', { email: data.email });
      if (response.data.success) {
        setSuccessMsg(response.data.message || 'Password reset OTP code sent successfully.');
        setTimeout(() => {
          navigate('/reset-password', { state: { email: data.email } });
        }, 1500);
      } else {
        setApiError(response.data.message || 'Failed to send reset code.');
      }
    } catch (err) {
      setApiError(err.response?.data?.message || 'User not found with this email address or failed to send email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 relative overflow-hidden px-4 py-12">
      {/* Background glowing blobs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-indigo-600/10 blur-3xl"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 h-80 rounded-full bg-purple-600/10 blur-3xl"></div>

      {/* Forgot Password Card */}
      <div className="w-full max-w-md p-8 rounded-2xl glassmorphism glow-primary relative z-10 flex flex-col items-center">
        <BackButton />
        <Link to="/" className="mb-6 flex justify-center hover:scale-105 transition-transform duration-300">
          <Logo expanded={true} />
        </Link>
        
        <div className="text-center mb-8 w-full">
          <h1 className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-3xl font-extrabold text-transparent tracking-tight">
            Forgot Password
          </h1>
          <p className="text-gray-400 text-sm mt-2">Enter your email to receive reset code</p>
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
            <div className="relative">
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
            {errors.email && <p className="text-red-400 text-xs mt-1.5">{errors.email.message}</p>}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-650 hover:to-pink-650 text-white font-bold rounded-xl transition-all shadow-md active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? 'Sending...' : 'Send OTP'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ForgotPassword;
