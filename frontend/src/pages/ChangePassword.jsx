import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import api from '../services/api';
import { FiLock, FiCheck, FiAlertCircle, FiEye, FiEyeOff } from 'react-icons/fi';

const ChangePassword = () => {
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm();

  const newPassword = watch('new_password');

  const onSubmit = async (data) => {
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      await api.put('/auth/change-password/', {
        old_password: data.old_password,
        new_password: data.new_password,
      });
      setSuccessMsg('Password changed successfully!');
      reset(); // Clear inputs on success
    } catch (err) {
      console.error('Password change error:', err);
      
      let msg = 'Failed to change password. Please check your inputs.';
      const resData = err.response?.data;
      if (resData) {
        if (resData.old_password) {
          msg = resData.old_password[0] || msg;
        } else if (resData.new_password) {
          msg = resData.new_password[0] || msg;
        } else if (resData.detail) {
          msg = resData.detail;
        }
      }
      setErrorMsg(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-100">Security Settings</h1>
        <p className="text-sm text-gray-400 mt-1">Manage and update your account password</p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm flex items-center gap-3 animate-fade-in">
          <FiCheck className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-sm flex items-center gap-3 animate-fade-in">
          <FiAlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="p-8 rounded-2xl bg-gray-900/30 border border-gray-800/80 space-y-6 glassmorphism">
        <h4 className="text-sm font-semibold text-gray-200 flex items-center gap-2">
          <FiLock className="text-indigo-400" /> Change Password
        </h4>

        {/* Old Password */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Current Password</label>
          <div className="relative flex items-center">
            <input
              type={showOldPassword ? 'text' : 'password'}
              {...register('old_password', { required: 'Current password is required' })}
              placeholder="••••••••"
              className={`w-full pl-4 pr-11 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all ${
                errors.old_password ? 'border-red-500/50' : ''
              }`}
            />
            <button
              type="button"
              onClick={() => setShowOldPassword(!showOldPassword)}
              className="absolute right-3.5 text-gray-500 hover:text-gray-300 transition-colors p-1"
              title={showOldPassword ? 'Hide password' : 'Show password'}
            >
              {showOldPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
            </button>
          </div>
          {errors.old_password && <p className="text-red-400 text-xs mt-1.5">{errors.old_password.message}</p>}
        </div>

        {/* New Password */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">New Password</label>
          <div className="relative flex items-center">
            <input
              type={showNewPassword ? 'text' : 'password'}
              {...register('new_password', { 
                required: 'New password is required',
                minLength: { value: 6, message: 'Password must be at least 6 characters' }
              })}
              placeholder="••••••••"
              className={`w-full pl-4 pr-11 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all ${
                errors.new_password ? 'border-red-500/50' : ''
              }`}
            />
            <button
              type="button"
              onClick={() => setShowNewPassword(!showNewPassword)}
              className="absolute right-3.5 text-gray-500 hover:text-gray-300 transition-colors p-1"
              title={showNewPassword ? 'Hide password' : 'Show password'}
            >
              {showNewPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
            </button>
          </div>
          {errors.new_password && <p className="text-red-400 text-xs mt-1.5">{errors.new_password.message}</p>}
        </div>

        {/* Confirm Password */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Confirm New Password</label>
          <div className="relative flex items-center">
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              {...register('confirm_new_password', { 
                required: 'Please confirm your new password',
                validate: value => value === newPassword || 'New passwords do not match'
              })}
              placeholder="••••••••"
              className={`w-full pl-4 pr-11 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all ${
                errors.confirm_new_password ? 'border-red-500/50' : ''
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
          {errors.confirm_new_password && <p className="text-red-400 text-xs mt-1.5">{errors.confirm_new_password.message}</p>}
        </div>

        {/* Submit */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-indigo-500/20 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {saving ? 'Updating...' : 'Change Password'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChangePassword;
