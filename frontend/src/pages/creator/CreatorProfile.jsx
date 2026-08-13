import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import api from '../../services/api';
import { FiCamera, FiCheck, FiAlertCircle, FiPlus, FiX, FiRefreshCw, FiLoader } from 'react-icons/fi';

const CreatorProfile = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);

  // Custom states for JSON arrays
  const [languages, setLanguages] = useState([]);
  const [langInput, setLangInput] = useState('');
  const [portfolio, setPortfolio] = useState([]);
  const [portfolioInput, setPortfolioInput] = useState('');

  // Scraper states
  const [syncing, setSyncing] = useState(false);
  const [posts, setPosts] = useState([]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get('/creators/profile/');
        const profile = response.data;

        // Populate standard inputs
        setValue('bio', profile.bio || '');
        setValue('category', profile.category || 'Lifestyle');
        setValue('pricing', profile.pricing);
        setValue('experience', profile.experience || '');
        setValue('followers', profile.followers || 0);
        setValue('engagement_rate', profile.engagement_rate || 0);
        setValue('location', profile.location || '');

        // Populate social links
        const socials = profile.social_links || {};
        setValue('instagram', socials.instagram || '');
        setValue('youtube', socials.youtube || '');
        setValue('tiktok', socials.tiktok || '');
        setValue('twitter', socials.twitter || '');

        // Set arrays
        setLanguages(profile.languages || []);
        setPortfolio(profile.portfolio || []);
        setPosts(profile.posts || []);
        
        if (profile.avatar) {
          setAvatarPreview(profile.avatar);
        }
      } catch (err) {
        console.error('Error fetching creator profile:', err);
        setErrorMsg('Failed to load profile details.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [setValue]);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const addLanguage = () => {
    const trim = langInput.trim();
    if (trim && !languages.includes(trim)) {
      setLanguages([...languages, trim]);
      setLangInput('');
    }
  };

  const removeLanguage = (lang) => {
    setLanguages(languages.filter(l => l !== lang));
  };

  const addPortfolioItem = () => {
    const trim = portfolioInput.trim();
    if (trim && !portfolio.includes(trim)) {
      setPortfolio([...portfolio, trim]);
      setPortfolioInput('');
    }
  };

  const removePortfolioItem = (item) => {
    setPortfolio(portfolio.filter(p => p !== item));
  };

  const handleSync = async () => {
    setSyncing(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const response = await api.post('/creators/refresh/');
      const profile = response.data;
      
      setValue('bio', profile.bio || '');
      setValue('followers', profile.followers || 0);
      setValue('engagement_rate', profile.engagement_rate || 0);
      setPosts(profile.posts || []);

      setSuccessMsg('Social metrics synced successfully via web scraper!');
    } catch (err) {
      console.error('Error syncing social metrics:', err);
      setErrorMsg('Failed to sync social metrics.');
    } finally {
      setSyncing(false);
    }
  };

  const onSubmit = async (data) => {
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    const formData = new FormData();
    formData.append('bio', data.bio);
    formData.append('category', data.category);
    formData.append('pricing', data.pricing);
    formData.append('experience', data.experience);
    formData.append('followers', data.followers);
    formData.append('engagement_rate', data.engagement_rate);
    formData.append('location', data.location);

    // Append lists as stringified JSON strings
    formData.append('languages', JSON.stringify(languages));
    formData.append('portfolio', JSON.stringify(portfolio));

    // Group social handles
    const socialLinks = {
      instagram: data.instagram,
      youtube: data.youtube,
      tiktok: data.tiktok,
      twitter: data.twitter,
    };
    formData.append('social_links', JSON.stringify(socialLinks));

    if (avatarFile) {
      formData.append('avatar', avatarFile);
    }

    try {
      const response = await api.put('/creators/profile/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setSuccessMsg('Profile updated successfully!');
      if (response.data.avatar) {
        setAvatarPreview(response.data.avatar);
      }
    } catch (err) {
      console.error('Error updating creator profile:', err);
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Creator Profile</h1>
          <p className="text-sm text-gray-400 mt-1">Configure your portfolio, statistics, and social links</p>
        </div>
        <button
          type="button"
          onClick={handleSync}
          disabled={syncing}
          className="px-4 py-2.5 bg-indigo-600/10 border border-indigo-500/20 hover:bg-indigo-650 text-indigo-400 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50 active:scale-[0.98]"
        >
          {syncing ? (
            <>
              <FiLoader className="w-3.5 h-3.5 animate-spin" /> Syncing...
            </>
          ) : (
            <>
              <FiRefreshCw className="w-3.5 h-3.5" /> Sync Social Stats
            </>
          )}
        </button>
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
        {/* Avatar Upload */}
        <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-gray-800/55">
          <div className="relative group">
            <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-800 border-2 border-gray-700 flex items-center justify-center text-gray-500 relative">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="font-extrabold text-2xl">C</span>
              )}
            </div>
            <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-full cursor-pointer">
              <FiCamera className="w-6 h-6 text-white" />
              <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
            </label>
          </div>
          <div className="text-center sm:text-left">
            <h4 className="text-sm font-semibold text-gray-200">Profile Photo</h4>
            <p className="text-xs text-gray-500 mt-1">Recommended size 400x400. PNG or JPG.</p>
          </div>
        </div>

        {/* Basic Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Category / Niche</label>
            <select
              {...register('category')}
              className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all"
            >
              {['Tech', 'Fashion', 'Beauty', 'Lifestyle', 'Gaming', 'Food', 'Fitness', 'Travel', 'Education'].map(cat => (
                <option key={cat} value={cat} className="bg-gray-950">{cat}</option>
              ))}
            </select>
          </div>

          {/* Pricing */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Base Collab Pricing (₹)</label>
            <input
              type="number"
              step="0.01"
              {...register('pricing', { required: 'Pricing is required', min: { value: 0, message: 'Price cannot be negative' } })}
              placeholder="0.00"
              className={`w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all ${
                errors.pricing ? 'border-red-500/50' : ''
              }`}
            />
            {errors.pricing && <p className="text-red-400 text-xs mt-1.5">{errors.pricing.message}</p>}
          </div>

          {/* Followers count */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Follower Count</label>
            <input
              type="number"
              {...register('followers')}
              placeholder="0"
              className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all"
            />
          </div>

          {/* Engagement rate */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Engagement Rate (%)</label>
            <input
              type="number"
              step="0.01"
              {...register('engagement_rate')}
              placeholder="0.00"
              className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all"
            />
          </div>

          {/* Location */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Location</label>
            <input
              type="text"
              {...register('location')}
              placeholder="e.g. London, UK"
              className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all"
            />
          </div>

          {/* Bio */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Bio / Tagline</label>
            <textarea
              {...register('bio')}
              rows={3}
              placeholder="Brief tagline or introduction describing yourself..."
              className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all resize-none"
            ></textarea>
          </div>
        </div>

        {/* Custom Lists (Languages & Portfolio) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-gray-800/55">
          {/* Languages */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Languages Spoken</label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={langInput}
                onChange={(e) => setLangInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLanguage(); } }}
                placeholder="Type and press Enter"
                className="flex-1 px-4 py-2.5 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 transition-all"
              />
              <button
                type="button"
                onClick={addLanguage}
                className="p-3 bg-gray-800 hover:bg-gray-700 text-white rounded-xl transition-all"
              >
                <FiPlus className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {languages.map((lang) => (
                <span key={lang} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-xs">
                  {lang}
                  <button type="button" onClick={() => removeLanguage(lang)} className="text-indigo-400 hover:text-indigo-200">
                    <FiX className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
              {languages.length === 0 && <span className="text-xs text-gray-500">No languages added yet.</span>}
            </div>
          </div>

          {/* Portfolio Links */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Portfolio / Case Studies (URLs)</label>
            <div className="flex gap-2 mb-3">
              <input
                type="url"
                value={portfolioInput}
                onChange={(e) => setPortfolioInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addPortfolioItem(); } }}
                placeholder="https://mywork.com"
                className="flex-1 px-4 py-2.5 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 transition-all"
              />
              <button
                type="button"
                onClick={addPortfolioItem}
                className="p-3 bg-gray-800 hover:bg-gray-700 text-white rounded-xl transition-all"
              >
                <FiPlus className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              {portfolio.map((item) => (
                <div key={item} className="flex justify-between items-center px-4 py-2 bg-gray-950/30 border border-gray-850 rounded-xl text-xs">
                  <span className="truncate text-gray-300 max-w-[80%]">{item}</span>
                  <button type="button" onClick={() => removePortfolioItem(item)} className="text-red-400 hover:text-red-300">
                    <FiX className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {portfolio.length === 0 && <span className="text-xs text-gray-500">No portfolio links added.</span>}
            </div>
          </div>
        </div>

        {/* Social Accounts */}
        <div className="pt-6 border-t border-gray-800/55 space-y-6">
          <h4 className="text-sm font-semibold text-gray-200">Social Media Accounts</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Instagram Username</label>
              <input
                type="text"
                {...register('instagram')}
                placeholder="@username"
                className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">YouTube Channel URL</label>
              <input
                type="url"
                {...register('youtube')}
                placeholder="https://youtube.com/c/channel"
                className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">TikTok Username</label>
              <input
                type="text"
                {...register('tiktok')}
                placeholder="@username"
                className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Twitter / X Username</label>
              <input
                type="text"
                {...register('twitter')}
                placeholder="@username"
                className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 transition-all"
              />
            </div>
          </div>
        </div>

        {/* Experience Details */}
        <div className="pt-6 border-t border-gray-800/55">
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Experience & Collaborations</label>
          <textarea
            {...register('experience')}
            rows={4}
            placeholder="Describe your past brands, campaigns, and experience..."
            className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-200 focus:outline-none focus:ring-2 focus:border-indigo-500/50 transition-all resize-none"
          ></textarea>
        </div>

        {/* Action Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-indigo-500/20 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {saving ? 'Saving changes...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Crawled Public Posts Grid */}
      {posts.length > 0 && (
        <div className="space-y-4 pt-6 border-t border-gray-800/55">
          <div>
            <h3 className="text-sm font-bold text-gray-250 uppercase tracking-wider text-left">Crawled Public Feed Posts</h3>
            <p className="text-[10px] text-gray-500 mt-1 text-left">Recent public updates scraped from connected social channels.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {posts.map((post) => (
              <div key={post.id} className="rounded-2xl border border-gray-800 bg-gray-900/30 overflow-hidden glassmorphism flex flex-col justify-between">
                {post.image_url && (
                  <img src={post.image_url} alt="Feed Post" className="w-full h-40 object-cover" />
                )}
                <div className="p-4 space-y-3">
                  <p className="text-[11px] text-gray-400 leading-relaxed text-left line-clamp-3">{post.content}</p>
                  <div className="flex justify-between items-center text-[10px] text-gray-500 font-semibold border-t border-gray-850 pt-2.5">
                    <span>❤️ {post.likes.toLocaleString()} Likes</span>
                    <span>💬 {post.comments.toLocaleString()} Comments</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CreatorProfile;
