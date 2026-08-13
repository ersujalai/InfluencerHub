import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiUser, FiLock, FiMail, FiPhone, FiAlertCircle, FiEye, FiEyeOff } from 'react-icons/fi';
import Logo from '../components/Logo';
import BackButton from '../components/BackButton';
import OTPInput from '../components/OTPInput';

const Register = () => {
  const { register: registerUser, sendOTP } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role')?.toUpperCase();
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState(roleParam === 'BUSINESS' ? 'BUSINESS' : 'CREATOR');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // OTP States
  const [otpSent, setOtpSent] = useState(false);
  const [otpMsg, setOtpMsg] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [otpVal, setOtpVal] = useState('');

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

  const password = watch('password');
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
      await sendOTP(emailVal);
      setOtpSent(true);
      setOtpMsg('OTP code sent successfully to your email.');
      setCountdown(30);
    } catch (err) {
      setApiError(err.message || err.detail || 'Failed to send OTP email.');
    } finally {
      setOtpLoading(false);
    }
  };

  const onSubmit = async (data) => {
    if (!otpSent) {
      setApiError('Please request email OTP first.');
      return;
    }
    if (otpVal.length !== 6) {
      setApiError('Please enter the 6-digit OTP verification code.');
      return;
    }
    setLoading(true);
    setApiError('');
    try {
      // Map form data and selected role
      const payload = {
        username: data.username,
        password: data.password,
        email: data.email,
        first_name: data.first_name,
        last_name: data.last_name,
        phone_number: data.phone_number,
        role: selectedRole,
        otp: otpVal,
      };

      await registerUser(payload);
      // Redirect to login page on success with a success state/message
      navigate('/login', { state: { message: 'Registration successful! Please log in.' } });
    } catch (err) {
      console.error(err);
      // Construct a generic error message from backend validation responses
      let errorMsg = 'Failed to register. Please check details.';
      if (typeof err === 'object') {
        const keys = Object.keys(err);
        if (keys.length > 0) {
          // If it's a validation error array or object, join them
          errorMsg = keys.map(k => `${k}: ${err[k]}`).join(' | ');
        }
      } else if (typeof err === 'string') {
        errorMsg = err;
      }
      setApiError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 relative overflow-hidden px-4 py-12">
      {/* Background glowing blobs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-indigo-600/10 blur-3xl"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 h-80 rounded-full bg-purple-600/10 blur-3xl"></div>

      {/* Register Card */}
      <div className="w-full max-w-xl p-8 rounded-2xl glassmorphism glow-primary relative z-10 flex flex-col items-center">
        <BackButton />
        <Link to="/" className="mb-6 flex justify-center hover:scale-105 transition-transform duration-300">
          <Logo expanded={true} />
        </Link>
        <div className="text-center mb-8 w-full">
          <h1 className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-3xl font-extrabold text-transparent tracking-tight">
            Create Account
          </h1>
          <p className="text-gray-400 text-sm mt-2">Join our collaboration hub today</p>
        </div>

        {apiError && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-sm flex items-center gap-3">
            <FiAlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <span className="break-words w-full">{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Role Selection Blocks */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">I want to join as a...</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setSelectedRole('CREATOR')}
                className={`p-4 rounded-xl border text-left transition-all ${
                  selectedRole === 'CREATOR'
                    ? 'border-indigo-500 bg-indigo-500/5 text-indigo-300 shadow-[0_0_15px_-3px_rgba(99,102,241,0.2)]'
                    : 'border-gray-800/80 bg-gray-900/20 text-gray-400 hover:border-gray-700 hover:text-gray-300'
                }`}
              >
                <div className="font-bold text-sm">Creator</div>
                <div className="text-[10px] text-gray-500 mt-1">Showcase my profile & get campaigns</div>
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('BUSINESS')}
                className={`p-4 rounded-xl border text-left transition-all ${
                  selectedRole === 'BUSINESS'
                    ? 'border-indigo-500 bg-indigo-500/5 text-indigo-300 shadow-[0_0_15px_-3px_rgba(99,102,241,0.2)]'
                    : 'border-gray-800/80 bg-gray-900/20 text-gray-400 hover:border-gray-700 hover:text-gray-300'
                }`}
              >
                <div className="font-bold text-sm">Business</div>
                <div className="text-[10px] text-gray-500 mt-1">Find creators & run marketing campaigns</div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                  placeholder="johndoe"
                  className={`w-full pl-11 pr-4 py-3 bg-gray-900/50 border rounded-xl text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 transition-all ${
                    errors.username ? 'border-red-500/50 focus:ring-red-500/20' : 'border-gray-800/80 focus:border-indigo-500/50 focus:ring-indigo-500/20'
                  }`}
                />
              </div>
              {errors.username && <p className="text-red-400 text-xs mt-1.5">{errors.username.message}</p>}
            </div>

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
                  {otpLoading ? 'Sending...' : countdown > 0 ? `Resend in ${countdown}s` : otpSent ? 'Resend OTP' : 'Send OTP'}
                </button>
              </div>
              {errors.email && <p className="text-red-400 text-xs mt-1.5">{errors.email.message}</p>}
              {otpMsg && <p className="text-emerald-400 text-xs mt-1.5">{otpMsg}</p>}
            </div>

            {/* OTP Verification Code */}
            {otpSent && (
              <div className="md:col-span-2 p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/10 space-y-2 animate-slide-in">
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

            {/* First Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">First Name</label>
              <input
                type="text"
                {...register('first_name', { required: 'First name is required' })}
                placeholder="John"
                className={`w-full px-4 py-3 bg-gray-900/50 border rounded-xl text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 transition-all ${
                  errors.first_name ? 'border-red-500/50 focus:ring-red-500/20' : 'border-gray-800/80 focus:border-indigo-500/50 focus:ring-indigo-500/20'
                }`}
              />
              {errors.first_name && <p className="text-red-400 text-xs mt-1.5">{errors.first_name.message}</p>}
            </div>

            {/* Last Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Last Name</label>
              <input
                type="text"
                {...register('last_name', { required: 'Last name is required' })}
                placeholder="Doe"
                className={`w-full px-4 py-3 bg-gray-900/50 border rounded-xl text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 transition-all ${
                  errors.last_name ? 'border-red-500/50 focus:ring-red-500/20' : 'border-gray-800/80 focus:border-indigo-500/50 focus:ring-indigo-500/20'
                }`}
              />
              {errors.last_name && <p className="text-red-400 text-xs mt-1.5">{errors.last_name.message}</p>}
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Phone Number</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                  <FiPhone className="w-5 h-5" />
                </span>
                <input
                  type="text"
                  maxLength={10}
                  {...register('phone_number', {
                    required: 'Phone number is required',
                    pattern: {
                      value: /^\d{10}$/,
                      message: 'Phone number must be exactly 10 digits'
                    },
                    onChange: (e) => {
                      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                    }
                  })}
                  placeholder="e.g. 9876543210"
                  className={`w-full pl-11 pr-4 py-3 bg-gray-900/50 border rounded-xl text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 transition-all ${
                    errors.phone_number ? 'border-red-500/50 focus:ring-red-500/20' : 'border-gray-800/80 focus:border-indigo-500/50 focus:ring-indigo-500/20'
                  }`}
                />
              </div>
              {errors.phone_number && <p className="text-red-400 text-xs mt-1.5">{errors.phone_number.message}</p>}
            </div>

            {/* Empty space helper on desktop */}
            <div className="hidden md:block"></div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Password</label>
              <div className="relative flex items-center">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                  <FiLock className="w-5 h-5" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password', { 
                    required: 'Password is required',
                    minLength: { value: 6, message: 'Password must be at least 6 characters' }
                  })}
                  placeholder="••••••••"
                  className={`w-full pl-11 pr-11 py-3 bg-gray-900/50 border rounded-xl text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 transition-all ${
                    errors.password ? 'border-red-500/50 focus:ring-red-500/20' : 'border-gray-800/80 focus:border-indigo-500/50 focus:ring-indigo-500/20'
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

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Confirm Password</label>
              <div className="relative flex items-center">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                  <FiLock className="w-5 h-5" />
                </span>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  {...register('confirm_password', { 
                    required: 'Please confirm your password',
                    validate: value => value === password || 'Passwords do not match'
                  })}
                  placeholder="••••••••"
                  className={`w-full pl-11 pr-11 py-3 bg-gray-900/50 border rounded-xl text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 transition-all ${
                    errors.confirm_password ? 'border-red-500/50 focus:ring-red-500/20' : 'border-gray-800/80 focus:border-indigo-500/50 focus:ring-indigo-500/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 text-gray-500 hover:text-gray-300 transition-colors p-1"
                  title={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirm_password && <p className="text-red-400 text-xs mt-1.5">{errors.confirm_password.message}</p>}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold rounded-xl transition-all shadow-[0_0_20px_-3px_rgba(99,102,241,0.3)] hover:shadow-[0_0_25px_-3px_rgba(99,102,241,0.5)] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none mt-4"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="h-4.5 w-4.5 rounded-full border-2 border-white/20 border-t-white animate-spin"></span>
                Creating account...
              </span>
            ) : 'Sign Up'}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-gray-400">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-400 font-semibold hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
