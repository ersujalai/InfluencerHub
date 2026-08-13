import { FaRupeeSign } from 'react-icons/fa';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { 
  FiSearch, FiFilter, FiTrendingUp, FiMapPin, 
  FiCheckCircle, FiUsers, FiTag,
  FiChevronLeft, FiChevronRight, FiYoutube, FiInstagram,
  FiTwitter, FiMessageSquare, FiZap
} from 'react-icons/fi';
import { SiTiktok } from 'react-icons/si';
import FilterDrawer from '../../components/FilterDrawer';
import MatchResults from '../../components/MatchResults';


const CreatorSearch = () => {
  const [creators, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [mlMode, setMlMode] = useState(false);
  const [mlResults, setMlResults] = useState([]);
  const [mlLoading, setMlLoading] = useState(false);

  const fetchMlMatches = async () => {
    setMlLoading(true);
    try {
      const params = {
        category: category || undefined,
        budget: pricingMax || undefined,
        platform: platform || undefined,
        min_followers: followersMin || undefined,
      };
      const response = await api.get('/ml/match/', { params });
      setMlResults(response.data);
    } catch (err) {
      console.error('Error fetching ML matches:', err);
    } finally {
      setMlLoading(false);
    }
  };

  // Filter states
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [followersMin, setFollowersMin] = useState('');
  const [followersMax, setFollowersMax] = useState('');
  const [pricingMin, setPricingMin] = useState('');
  const [pricingMax, setPricingMax] = useState('');
  const [platform, setPlatform] = useState('');
  const [location, setLocation] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [ordering, setOrdering] = useState('id'); // Default

  const categories = ['Tech', 'Fashion', 'Beauty', 'Lifestyle', 'Gaming', 'Food', 'Fitness', 'Travel', 'Education'];
  const platforms = [
    { name: 'Instagram', value: 'instagram', icon: FiInstagram },
    { name: 'YouTube', value: 'youtube', icon: FiYoutube },
    { name: 'TikTok', value: 'tiktok', icon: SiTiktok },
    { name: 'Twitter/X', value: 'twitter', icon: FiTwitter },
  ];

  const fetchCreators = async () => {
    setLoading(true);
    try {
      // Build query parameters
      const params = {
        page: page,
        search: search || undefined,
        category: category || undefined,
        followers_min: followersMin || undefined,
        followers_max: followersMax || undefined,
        pricing_min: pricingMin || undefined,
        pricing_max: pricingMax || undefined,
        platform: platform || undefined,
        location: location || undefined,
        is_verified: isVerified ? 'true' : undefined,
        ordering: ordering || undefined,
      };

      const response = await api.get('/creators/', { params });
      setCreators(response.data.results || []);
      setTotalCount(response.data.count || 0);
      setTotalPages(Math.ceil((response.data.count || 0) / 8));
    } catch (err) {
      console.error('Error fetching creators:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCreators();
  }, [page, category, platform, isVerified, ordering]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchCreators();
  };

  const applyFilters = () => {
    setPage(1);
    fetchCreators();
  };

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setFollowersMin('');
    setFollowersMax('');
    setPricingMin('');
    setPricingMax('');
    setPlatform('');
    setLocation('');
    setIsVerified(false);
    setOrdering('id');
    setPage(1);
    // Directly fetch with cleared params
    setTimeout(fetchCreators, 50);
  };

  const formatFollowers = (count) => {
    if (!count) return '0';
    if (count >= 1000000) return (count / 1000000).toFixed(1) + 'M';
    if (count >= 1000) return (count / 1000).toFixed(1) + 'K';
    return count.toString();
  };

  const activeFiltersCount = [
    category,
    platform,
    followersMin,
    followersMax,
    pricingMin,
    pricingMax,
    location,
    isVerified
  ].filter(val => val !== '' && val !== false && val !== undefined).length;

  return (
    <div className="w-full space-y-6">
      {/* Collapsible Filter Drawer */}
      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        category={category}
        setCategory={setCategory}
        platform={platform}
        setPlatform={setPlatform}
        followersMin={followersMin}
        setFollowersMin={setFollowersMin}
        followersMax={followersMax}
        setFollowersMax={setFollowersMax}
        pricingMin={pricingMin}
        setPricingMin={setPricingMin}
        pricingMax={pricingMax}
        setPricingMax={setPricingMax}
        location={location}
        setLocation={setLocation}
        isVerified={isVerified}
        setIsVerified={setIsVerified}
        clearFilters={clearFilters}
        applyFilters={applyFilters}
        categories={categories}
        platforms={platforms}
      />

      {/* Main Results grid container */}
      <div className="space-y-6">
        {/* Top Controls Bar */}
        <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 bg-gray-900/10 border border-gray-800/50 rounded-2xl p-4 glassmorphism">
          {/* Search Bar & Filters Trigger Button */}
          <div className="flex-1 flex flex-col sm:flex-row gap-3">
            <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                  <FiSearch className="w-5 h-5" />
                </span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search creator name or bio..."
                  className="w-full pl-11 pr-4 py-2.5 bg-gray-950/30 border border-gray-800/80 rounded-xl text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:border-indigo-500/50 focus:ring-indigo-500/20 transition-all text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-gray-850 hover:bg-gray-800 text-white rounded-xl text-sm font-semibold transition-colors border border-gray-800/85"
              >
                Search
              </button>
            </form>
            <button
              type="button"
              onClick={() => setIsFilterOpen(true)}
              className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all active:scale-[0.98] ${
                activeFiltersCount > 0 
                  ? 'bg-indigo-600/15 border-indigo-500/40 text-indigo-400 hover:bg-indigo-600/25' 
                  : 'bg-gray-900/40 border-gray-800/80 text-gray-400 hover:bg-gray-800/50 hover:text-gray-300'
              }`}
            >
              <FiFilter className="w-4.5 h-4.5" />
              <span>Filters {activeFiltersCount > 0 ? `(${activeFiltersCount})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const nextMode = !mlMode;
                setMlMode(nextMode);
                if (nextMode) fetchMlMatches();
              }}
              className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border text-sm font-bold shadow-lg transition-all active:scale-[0.98] ${
                mlMode 
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-400 shadow-purple-500/20' 
                  : 'bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border-indigo-500/40'
              }`}
            >
              <FiZap className={`w-4 h-4 ${mlMode ? 'animate-bounce text-amber-300' : ''}`} />
              <span>{mlMode ? 'Standard Search' : 'Find Best Creators (ML)'}</span>
            </button>
          </div>

          {/* Sorting controls */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            <span className="text-xs text-gray-500 font-semibold shrink-0">Sort By</span>
            <select
              value={ordering}
              onChange={(e) => { setOrdering(e.target.value); setPage(1); }}
              className="px-4 py-2.5 bg-gray-950/50 border border-gray-800 rounded-xl text-gray-300 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all"
            >
              <option value="id">Default</option>
              <option value="-followers">Followers: High to Low</option>
              <option value="followers">Followers: Low to High</option>
              <option value="pricing">Price: Low to High</option>
              <option value="-pricing">Price: High to Low</option>
              <option value="user__username">Username</option>
            </select>
          </div>
        </div>

        {mlMode ? (
          <MatchResults
            results={mlResults}
            loading={mlLoading}
            onRefresh={fetchMlMatches}
            title="AI Creator Match Ranking"
          />
        ) : (
          <>
            <div className="flex justify-between items-center px-2">
              <p className="text-xs text-gray-400 font-medium">Found <span className="text-indigo-400 font-bold">{totalCount}</span> creators</p>
            </div>

        {/* Loading Spinner */}
        {loading ? (
          <div className="flex h-[40vh] items-center justify-center">
            <div className="h-10 w-10 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
          </div>
        ) : (
          <>
            {/* Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
              {creators.map((creator) => (
                <div key={creator.id} className="group relative rounded-2xl bg-gray-900/35 border border-gray-800/80 p-6 flex flex-col justify-between h-full min-h-[350px] hover:border-indigo-500/40 hover:shadow-[0_0_20px_-3px_rgba(99,102,241,0.15)] hover:scale-[1.02] hover:-translate-y-1 transition-all duration-300 glassmorphism overflow-hidden">
                  
                  {/* Decorative glow backdrop on hover */}
                  <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-colors duration-300"></div>

                  <div className="flex-1 flex flex-col">
                    {/* Header: Avatar, Name & Category */}
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center font-bold text-white text-lg overflow-hidden shrink-0">
                        {creator.avatar ? (
                          <img src={creator.avatar} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                          creator.username?.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="overflow-hidden">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-bold text-gray-200 truncate group-hover:text-indigo-400 transition-colors">{creator.username}</h4>
                          {creator.is_verified && (
                            <FiCheckCircle className="w-4 h-4 text-indigo-400 shrink-0" title="Verified Creator" />
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-purple-300 px-2 py-0.5 bg-purple-500/10 border border-purple-500/20 rounded-full mt-1.5">
                          <FiTag className="w-3 h-3" /> {creator.category || 'Lifestyle'}
                        </span>
                      </div>
                    </div>

                    {/* Bio */}
                    <p className="text-xs text-gray-400 line-clamp-2 mt-4 leading-relaxed h-10 overflow-hidden">
                      {creator.bio || 'No bio provided yet.'}
                    </p>

                    {/* Stats Box */}
                    <div className="grid grid-cols-2 gap-4 mt-6 p-3 rounded-xl bg-gray-950/40 border border-gray-850/60 mt-auto">
                      <div className="text-center">
                        <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider flex items-center justify-center gap-1">
                          <FiUsers /> Followers
                        </p>
                        <p className="text-sm font-bold text-gray-200 mt-1">{formatFollowers(creator.followers)}</p>
                      </div>
                      <div className="text-center border-l border-gray-850">
                        <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider flex items-center justify-center gap-1">
                          <FaRupeeSign /> Base Rate
                        </p>
                        <p className="text-sm font-bold text-emerald-400 mt-1">₹{parseFloat(creator.pricing || 0).toFixed(0)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Footer: Location & Action Button */}
                  <div className="mt-6 pt-4 border-t border-gray-850 flex items-center justify-between gap-2 flex-shrink-0">
                    <span className="flex items-center gap-1 text-[10px] text-gray-500 truncate">
                      <FiMapPin className="shrink-0" /> {creator.location || 'Unknown Location'}
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/business/chat?user=${creator.user_id || creator.user?.id || creator.id}`}
                        state={{ contact: { id: creator.user_id || creator.user?.id || creator.id, username: creator.user?.username || creator.username, avatar: creator.avatar, role: 'CREATOR', category: creator.category } }}
                        className="p-2 bg-gray-800 hover:bg-gray-700 text-indigo-400 hover:text-indigo-300 rounded-xl border border-gray-700 transition-all"
                        title="Chat with Creator"
                      >
                        <FiMessageSquare className="w-4 h-4" />
                      </Link>
                      <Link
                        to={`/business/creator/${creator.id}`}
                        className="px-4 py-2 bg-indigo-600/10 border border-indigo-500/20 hover:bg-indigo-650 hover:border-indigo-650 hover:text-white hover:scale-105 active:scale-95 text-xs font-semibold text-indigo-400 rounded-xl transition-all shadow-md"
                      >
                        View Profile
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Empty State */}
            {creators.length === 0 && (
              <div className="p-12 text-center rounded-2xl bg-gray-900/15 border border-gray-800/80 glassmorphism">
                <FiUsers className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <h4 className="font-bold text-gray-300">No Creators Found</h4>
                <p className="text-xs text-gray-500 mt-2 max-w-sm mx-auto">
                  We couldn't find any creators matching your current filters. Try relaxing filters or clearing the search.
                </p>
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-3 pt-6">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  className="p-2.5 rounded-xl bg-gray-900/30 border border-gray-800 hover:bg-gray-800/50 disabled:opacity-30 disabled:pointer-events-none transition-all"
                >
                  <FiChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-xs text-gray-400 font-semibold">
                  Page {page} of {totalPages}
                </span>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                  className="p-2.5 rounded-xl bg-gray-900/30 border border-gray-800 hover:bg-gray-800/50 disabled:opacity-30 disabled:pointer-events-none transition-all"
                >
                  <FiChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </>
        )}
          </>
        )}
      </div>
    </div>
  );
};

export default CreatorSearch;
