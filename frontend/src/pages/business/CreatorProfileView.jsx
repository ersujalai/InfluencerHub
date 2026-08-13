import { FaRupeeSign } from 'react-icons/fa';
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import { 
  FiMapPin, FiCheckCircle, FiUsers, 
  FiArrowLeft, FiYoutube, FiInstagram, FiTwitter, 
  FiExternalLink, FiFileText, FiStar, FiMail, FiBriefcase,
  FiAlertCircle, FiMessageSquare
} from 'react-icons/fi';
import { SiTiktok } from 'react-icons/si';


const CreatorProfileView = () => {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const fetchCreatorDetails = async () => {
      try {
        const response = await api.get(`/creators/${id}/`);
        setProfile(response.data);
      } catch (err) {
        console.error('Error fetching creator profile:', err);
        setErrorMsg('Failed to load creator profile details. It may not exist.');
      } finally {
        setLoading(false);
      }
    };

    fetchCreatorDetails();
  }, [id]);

  const formatFollowers = (count) => {
    if (!count) return '0';
    if (count >= 1000000) return (count / 1000000).toFixed(1) + 'M';
    if (count >= 1000) return (count / 1000).toFixed(1) + 'K';
    return count.toString();
  };

  const getPlatformIcon = (key) => {
    switch (key.toLowerCase()) {
      case 'instagram':
        return <FiInstagram className="w-5 h-5 text-pink-400" />;
      case 'youtube':
        return <FiYoutube className="w-5 h-5 text-red-500" />;
      case 'tiktok':
        return <SiTiktok className="w-4 h-4 text-gray-200" />;
      case 'twitter':
        return <FiTwitter className="w-5 h-5 text-sky-400" />;
      default:
        return null;
    }
  };

  const getSocialUrl = (key, value) => {
    if (!value || typeof value !== 'string') return '#';
    const trimmed = value.trim();
    if (!trimmed) return '#';

    if (key.toLowerCase() === 'instagram') {
      let username = trimmed;
      // Strip domain if full URL was provided
      username = username.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '');
      // Strip leading @ and trailing slashes
      username = username.replace(/^@/, '').replace(/\/$/, '');
      return `https://www.instagram.com/${username}/`;
    }

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }

    if (key.toLowerCase() === 'twitter') {
      const handle = trimmed.replace(/^@/, '');
      return `https://twitter.com/${handle}`;
    }
    if (key.toLowerCase() === 'tiktok') {
      const handle = trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
      return `https://www.tiktok.com/${handle}`;
    }
    if (key.toLowerCase() === 'youtube') {
      return `https://youtube.com/${trimmed}`;
    }

    return trimmed;
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-10 w-10 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
      </div>
    );
  }

  if (errorMsg || !profile) {
    return (
      <div className="max-w-md mx-auto mt-12 text-center p-8 rounded-2xl bg-gray-900/30 border border-gray-800/80 glassmorphism space-y-4">
        <FiAlertCircle className="w-12 h-12 text-red-400 mx-auto" />
        <h3 className="text-lg font-bold text-gray-200">Error Loading Profile</h3>
        <p className="text-sm text-gray-500">{errorMsg || 'Creator profile not found.'}</p>
        <Link to="/business/search" className="inline-block px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 transition-colors">
          Back to Search
        </Link>
      </div>
    );
  }

  const socials = typeof profile.social_links === 'object' && profile.social_links !== null ? profile.social_links : {};
  const activeSocials = Object.keys(socials).filter(key => {
    const val = socials[key];
    return val && typeof val === 'string' && val.trim() !== '';
  });

  return (
    <div className="w-full space-y-6">
      {/* Back to search */}
      <Link 
        to="/business/search" 
        className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-indigo-400 transition-colors"
      >
        <FiArrowLeft className="w-4 h-4" /> Back to Discover
      </Link>

      {/* Profile Header Card */}
      <div className="relative p-8 rounded-2xl bg-gray-900/35 border border-gray-800/80 glassmorphism overflow-hidden">
        {/* Banner backdrop decor */}
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border-b border-gray-850"></div>
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl"></div>

        {/* User Info header info */}
        <div className="relative flex flex-col md:flex-row items-center md:items-end gap-6 pt-16 text-center md:text-left">
          <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 p-1 shrink-0 shadow-xl shadow-black/30">
            <div className="w-full h-full rounded-full bg-gray-900 overflow-hidden flex items-center justify-center font-extrabold text-white text-3xl">
              {profile.avatar ? (
                <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                profile.username?.charAt(0).toUpperCase()
              )}
            </div>
          </div>
          
          <div className="flex-1 space-y-2">
            <div className="flex flex-col md:flex-row md:items-center gap-2 justify-center md:justify-start">
              <h1 className="text-3xl font-extrabold text-gray-100 tracking-tight">{profile.username}</h1>
              {profile.is_verified && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 px-2.5 py-0.5 bg-indigo-500/10 border border-indigo-500/20 rounded-full w-fit mx-auto md:mx-0">
                  <FiCheckCircle className="w-4.5 h-4.5" /> Verified
                </span>
              )}
            </div>
            
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-2 text-xs text-gray-400">
              <span className="font-semibold text-purple-300 capitalize">{profile.category || 'Niche N/A'} Niche</span>
              <span className="hidden md:inline text-gray-600">•</span>
              <span className="flex items-center gap-1"><FiMapPin /> {profile.location || 'Unknown Location'}</span>
              <span className="hidden md:inline text-gray-600">•</span>
              <span className="flex items-center gap-1"><FiMail /> {profile.email}</span>
            </div>
          </div>

          <div className="pt-4 md:pt-0 shrink-0 flex flex-col sm:flex-row gap-3">
            <Link 
              to={`/business/chat?user=${profile.user_id || profile.id}`}
              state={{ contact: { id: profile.user_id || profile.id, username: profile.username, avatar: profile.avatar, role: 'CREATOR', category: profile.category } }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold rounded-xl border border-gray-700 transition-all text-center text-sm"
            >
              <FiMessageSquare className="w-4 h-4 text-indigo-400" />
              Message Creator
            </Link>
            <Link 
              to={`/business/send-request/${profile.id}`}
              className="inline-block px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/15 hover:shadow-indigo-500/30 transition-all active:scale-[0.98] text-center text-sm"
            >
              Invite to Campaign
            </Link>
          </div>
        </div>
      </div>

      {/* Grid panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Stats & Social Links */}
        <div className="space-y-6 lg:col-span-1">
          {/* Stats card */}
          <div className="p-6 rounded-2xl bg-gray-900/35 border border-gray-800/80 glassmorphism space-y-6">
            <h3 className="text-sm font-bold text-gray-200 border-b border-gray-800 pb-3">Creator Statistics</h3>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-3 rounded-xl bg-gray-950/40 border border-gray-850">
                <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider flex items-center justify-center gap-1">
                  <FiUsers /> Followers
                </p>
                <p className="text-base font-bold text-gray-200 mt-1">{formatFollowers(profile.followers)}</p>
              </div>
              <div className="text-center p-3 rounded-xl bg-gray-950/40 border border-gray-850">
                <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider flex items-center justify-center gap-1">
                  <FiStar /> Engagement
                </p>
                <p className="text-base font-bold text-indigo-400 mt-1">{profile.engagement_rate || '0'}%</p>
              </div>
              <div className="text-center p-3 rounded-xl bg-gray-950/40 border border-gray-850">
                <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider flex items-center justify-center gap-1">
                  <FaRupeeSign /> Base Rate
                </p>
                <p className="text-base font-bold text-emerald-400 mt-1">₹{parseFloat(profile.pricing || 0).toFixed(0)}</p>
              </div>
            </div>
          </div>

          {/* Social Accounts */}
          <div className="p-6 rounded-2xl bg-gray-900/35 border border-gray-800/80 glassmorphism space-y-4">
            <h3 className="text-sm font-bold text-gray-200 border-b border-gray-800 pb-3">Connected Channels</h3>
            
            <div className="space-y-2">
              {activeSocials.map(key => (
                <a 
                  key={key} 
                  href={getSocialUrl(key, socials[key])} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 bg-gray-950/40 border border-gray-850 hover:border-gray-700 rounded-xl transition-all group"
                >
                  <div className="flex items-center gap-3">
                    {getPlatformIcon(key)}
                    <span className="text-xs text-gray-300 font-semibold capitalize">{key}</span>
                  </div>
                  <span className="text-[10px] text-gray-500 group-hover:text-indigo-400 flex items-center gap-1">
                    {socials[key]} <FiExternalLink />
                  </span>
                </a>
              ))}
              {activeSocials.length === 0 && (
                <p className="text-xs text-gray-500 text-center py-4">No social accounts connected.</p>
              )}
            </div>
          </div>

          {/* Languages Spoken */}
          <div className="p-6 rounded-2xl bg-gray-900/35 border border-gray-800/80 glassmorphism space-y-4">
            <h3 className="text-sm font-bold text-gray-200 border-b border-gray-800 pb-3">Languages Spoken</h3>
            <div className="flex flex-wrap gap-2">
              {profile.languages?.map(lang => (
                <span key={lang} className="px-3 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-xs font-medium">
                  {lang}
                </span>
              ))}
              {(!profile.languages || profile.languages.length === 0) && (
                <p className="text-xs text-gray-500 text-center w-full py-2">No languages specified.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Bio, Experience & Portfolio */}
        <div className="lg:col-span-2 space-y-6">
          {/* Biography */}
          <div className="p-8 rounded-2xl bg-gray-900/35 border border-gray-800/80 glassmorphism space-y-4">
            <h3 className="text-base font-bold text-gray-200 flex items-center gap-2">
              <FiFileText className="text-indigo-400" /> About Creator
            </h3>
            <p className="text-sm text-gray-400 leading-relaxed whitespace-pre-line">
              {profile.bio || 'This creator hasn\'t written a bio yet.'}
            </p>
          </div>

          {/* Experience */}
          <div className="p-8 rounded-2xl bg-gray-900/35 border border-gray-800/80 glassmorphism space-y-4">
            <h3 className="text-base font-bold text-gray-200 flex items-center gap-2">
              <FiBriefcase className="text-indigo-400" /> Experience & Achievements
            </h3>
            <p className="text-sm text-gray-400 leading-relaxed whitespace-pre-line">
              {profile.experience || 'No experience details listed.'}
            </p>
          </div>

          {/* Portfolio Links */}
          <div className="p-8 rounded-2xl bg-gray-900/35 border border-gray-800/80 glassmorphism space-y-4">
            <h3 className="text-base font-bold text-gray-200 flex items-center gap-2">
              <FiExternalLink className="text-indigo-400" /> Portfolio & Work References
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profile.portfolio?.map((item, idx) => (
                <a 
                  key={idx} 
                  href={item} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-4 bg-gray-950/40 border border-gray-850 hover:border-gray-700 rounded-xl transition-all group"
                >
                  <span className="text-xs text-gray-300 font-semibold truncate max-w-[80%]">{item}</span>
                  <FiExternalLink className="w-4 h-4 text-gray-500 group-hover:text-indigo-400" />
                </a>
              ))}
              {(!profile.portfolio || profile.portfolio.length === 0) && (
                <p className="text-xs text-gray-500 col-span-2 text-center py-4">No portfolio items provided.</p>
              )}
            </div>
          </div>

          {/* Crawled Public Feed Posts */}
          {profile.posts && profile.posts.length > 0 && (
            <div className="p-8 rounded-2xl bg-gray-900/35 border border-gray-800/80 glassmorphism space-y-4">
              <h3 className="text-base font-bold text-gray-200 flex items-center gap-2">
                <FiFileText className="text-indigo-400" /> Recent Public Posts
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {profile.posts.map((post) => (
                  <div key={post.id} className="rounded-2xl border border-gray-800 bg-gray-950/20 overflow-hidden flex flex-col justify-between">
                    {post.image_url && (
                      <img src={post.image_url} alt="Feed Post" className="w-full h-44 object-cover" />
                    )}
                    <div className="p-4 space-y-3">
                      <p className="text-[11px] text-gray-400 leading-relaxed text-left line-clamp-3">{post.content}</p>
                      <div className="flex justify-between items-center text-[10px] text-gray-500 font-semibold border-t border-gray-850 pt-2.5">
                        <span>❤️ {(post.likes || 0).toLocaleString()} Likes</span>
                        <span>💬 {(post.comments || 0).toLocaleString()} Comments</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default CreatorProfileView;
