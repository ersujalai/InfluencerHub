import { FaRupeeSign } from 'react-icons/fa';
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../services/api';
import { FiCamera, FiCheck, FiAlertCircle, FiGlobe} from 'react-icons/fi';


const BusinessProfile = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [logoPreview, setLogoPreview] = useState(null);
  const [logoFile, setLogoFile] = useState(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get('/businesses/profile/');
        const profile = response.data;
        
        // Fill form values
        setValue('company_name', profile.company_name);
        setValue('industry', profile.industry);
        setValue('website', profile.website || '');
        setValue('budget', profile.budget);
        setValue('description', profile.description || '');
        setValue('location', profile.location || '');
        
        if (profile.logo) {
          setLogoPreview(profile.logo);
        }
      } catch (err) {
        console.error('Error fetching business profile:', err);
        setErrorMsg('Failed to load profile details.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [setValue]);

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const onSubmit = async (data) => {
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    const formData = new FormData();
    formData.append('company_name', data.company_name);
    formData.append('industry', data.industry);
    formData.append('website', data.website);
    formData.append('budget', data.budget);
    formData.append('description', data.description);
    formData.append('location', data.location);

    if (logoFile) {
      formData.append('logo', logoFile);
    }

    try {
      const response = await api.put('/businesses/profile/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setSuccessMsg('Profile updated successfully!');
      if (response.data.logo) {
        setLogoPreview(response.data.logo);
      }
    } catch (err) {
      console.error('Error updating business profile:', err);
      setErrorMsg(err.response?.data?.detail || 'Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-10 w-10 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Company Profile</h1>
          <p className="text-sm text-gray-400 mt-1">Configure how creators see your brand and campaigns</p>
        </div>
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

      <form onSubmit={handleSubmit(onSubmit)} className="p-8 rounded-2xl bg-gray-900/30 border border-gray-800/80 space-y-8 glassmorphism">
        {/* Logo upload */}
        <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-gray-800/55">
          <div className="relative group">
            <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gray-800 border-2 border-gray-700 flex items-center justify-center text-gray-500 relative">
              {logoPreview ? (
                <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <span className="font-extrabold text-2xl">B</span>
              )}
            </div>
            <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-2xl cursor-pointer">
              <FiCamera className="w-6 h-6 text-white" />
              <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
            </label>
          </div>
          <div className="text-center sm:text-left">
            <h4 className="text-sm font-semibold text-gray-200">Company Logo</h4>
            <p className="text-xs text-gray-500 mt-1">PNG, JPG or JPEG. Max size 2MB.</p>
          </div>
        </div>

        {/* Input grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Company Name */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Company Name</label>
            <input
              type="text"
              {...register('company_name', { required: 'Company name is required' })}
              className={`w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all ${
                errors.company_name ? 'border-red-500/50' : ''
              }`}
            />
            {errors.company_name && <p className="text-red-400 text-xs mt-1.5">{errors.company_name.message}</p>}
          </div>

          {/* Industry */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Industry</label>
            <input
              type="text"
              {...register('industry', { required: 'Industry is required' })}
              placeholder="e.g., Fashion, Tech, Beverage"
              className={`w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all ${
                errors.industry ? 'border-red-500/50' : ''
              }`}
            />
            {errors.industry && <p className="text-red-400 text-xs mt-1.5">{errors.industry.message}</p>}
          </div>

          {/* Website */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Website</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                <FiGlobe className="w-4 h-4" />
              </span>
              <input
                type="url"
                {...register('website', {
                  pattern: {
                    value: /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([\/\w .-]*)*\/?$/,
                    message: 'Please enter a valid URL'
                  }
                })}
                placeholder="https://example.com"
                className={`w-full pl-10 pr-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all ${
                  errors.website ? 'border-red-500/50' : ''
                }`}
              />
            </div>
            {errors.website && <p className="text-red-400 text-xs mt-1.5">{errors.website.message}</p>}
          </div>

          {/* Campaign Budget */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Average Campaign Budget (₹)</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                <FaRupeeSign className="w-4 h-4" />
              </span>
              <input
                type="number"
                step="0.01"
                {...register('budget', { required: 'Budget is required', min: { value: 0, message: 'Budget cannot be negative' } })}
                placeholder="0.00"
                className={`w-full pl-10 pr-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all ${
                  errors.budget ? 'border-red-500/50' : ''
                }`}
              />
            </div>
            {errors.budget && <p className="text-red-400 text-xs mt-1.5">{errors.budget.message}</p>}
          </div>

          {/* Location */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Location / HQ</label>
            <input
              type="text"
              {...register('location')}
              placeholder="e.g. New York, USA"
              className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all"
            />
          </div>

          {/* Company Description */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Company Description</label>
            <textarea
              {...register('description')}
              rows={4}
              placeholder="Tell creators about your brand mission and target audience..."
              className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all resize-none"
            ></textarea>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-indigo-500/20 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {saving ? 'Saving changes...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default BusinessProfile;
