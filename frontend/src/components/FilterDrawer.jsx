import React, { useEffect } from 'react';
import { FiX, FiFilter, FiRefreshCw, FiMapPin, FiCheckCircle } from 'react-icons/fi';

const FilterDrawer = ({ 
  isOpen, 
  onClose, 
  category, setCategory,
  platform, setPlatform,
  followersMin, setFollowersMin,
  followersMax, setFollowersMax,
  pricingMin, setPricingMin,
  pricingMax, setPricingMax,
  location, setLocation,
  isVerified, setIsVerified,
  clearFilters,
  applyFilters,
  categories,
  platforms
}) => {

  // Prevent background scroll
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Listen to Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <>
      {/* Semi-transparent dark overlay */}
      <div 
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-50 transition-opacity duration-300 ease-in-out ${
          isOpen ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'
        }`}
        onClick={onClose}
      />

      {/* Drawer panel */}
      <div 
        className={`fixed top-0 left-0 h-full bg-gray-950 border-r border-gray-800/80 shadow-2xl z-50 flex flex-col transition-transform duration-300 ease-in-out transform w-full max-w-xs sm:max-w-[320px] md:max-w-[340px] ${
          isOpen ? 'translate-x-0 visible' : '-translate-x-full invisible'
        }`}
      >
        {/* Drawer Header */}
        <div className="h-16 px-6 flex justify-between items-center border-b border-gray-800/80">
          <h3 className="font-bold text-gray-200 flex items-center gap-2 text-base">
            <FiFilter className="text-indigo-400" /> Filters
          </h3>
          <button 
            onClick={onClose} 
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800/40 rounded-lg transition-all"
            title="Close Filters"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
          {/* Category */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-900/50 border border-gray-850 rounded-xl text-gray-300 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat} className="bg-gray-950">{cat}</option>
              ))}
            </select>
          </div>

          {/* Platform */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Social Platform</label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-900/50 border border-gray-850 rounded-xl text-gray-300 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
            >
              <option value="">All Platforms</option>
              {platforms.map(plat => (
                <option key={plat.value} value={plat.value} className="bg-gray-950">{plat.name}</option>
              ))}
            </select>
          </div>

          {/* Followers Range */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Followers Range</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={followersMin}
                onChange={(e) => setFollowersMin(e.target.value)}
                placeholder="Min"
                className="w-1/2 px-3 py-2 bg-gray-900/50 border border-gray-850 rounded-xl text-gray-300 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
              />
              <input
                type="number"
                value={followersMax}
                onChange={(e) => setFollowersMax(e.target.value)}
                placeholder="Max"
                className="w-1/2 px-3 py-2 bg-gray-900/50 border border-gray-850 rounded-xl text-gray-300 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
              />
            </div>
          </div>

          {/* Pricing Range */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Pricing Range (₹)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={pricingMin}
                onChange={(e) => setPricingMin(e.target.value)}
                placeholder="Min"
                className="w-1/2 px-3 py-2 bg-gray-900/50 border border-gray-850 rounded-xl text-gray-300 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
              />
              <input
                type="number"
                value={pricingMax}
                onChange={(e) => setPricingMax(e.target.value)}
                placeholder="Max"
                className="w-1/2 px-3 py-2 bg-gray-900/50 border border-gray-850 rounded-xl text-gray-300 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
              />
            </div>
          </div>

          {/* Location */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Location</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-500">
                <FiMapPin className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. London"
                className="w-full pl-9 pr-3 py-2.5 bg-gray-900/50 border border-gray-850 rounded-xl text-gray-300 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
              />
            </div>
          </div>

          {/* Verification */}
          <div className="flex items-center gap-3 py-1">
            <input
              type="checkbox"
              id="verified_toggle_drawer"
              checked={isVerified}
              onChange={(e) => setIsVerified(e.target.checked)}
              className="w-4 h-4 rounded border-gray-800 text-indigo-600 focus:ring-indigo-500/50 focus:ring-offset-gray-950 bg-gray-950"
            />
            <label htmlFor="verified_toggle_drawer" className="text-xs font-semibold text-gray-300 cursor-pointer select-none flex items-center gap-1.5">
              <FiCheckCircle className="text-indigo-400" /> Verified Creators Only
            </label>
          </div>
        </div>

        {/* Drawer Footer Actions */}
        <div className="p-6 border-t border-gray-800/80 bg-gray-950/45 flex flex-col gap-3">
          <button
            onClick={() => {
              applyFilters();
              onClose();
            }}
            className="w-full py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white text-sm font-semibold rounded-xl transition-all shadow-md hover:shadow-indigo-500/20 active:scale-[0.98]"
          >
            Apply Filters
          </button>
          <button
            onClick={() => {
              clearFilters();
              onClose();
            }}
            className="w-full py-2.5 bg-gray-900 hover:bg-gray-800/80 border border-gray-800 text-gray-300 text-sm font-semibold rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <FiRefreshCw className="w-3.5 h-3.5" /> Reset Filters
          </button>
        </div>
      </div>
    </>
  );
};

export default FilterDrawer;
