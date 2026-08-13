import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  FiCheckCircle, FiStar, FiUsers, FiTag, 
  FiChevronDown, FiChevronUp, FiSend, FiZap, 
  FiFilter, FiInfo, FiMessageSquare
} from 'react-icons/fi';
import { FaRupeeSign } from 'react-icons/fa';

/**
 * MatchResults Component
 * Renders ML-ranked creator cards with circular match-score rings,
 * expandable reason lists, filter controls, and loading skeletons.
 */
const MatchResults = ({ results, loading, onRefresh, title = "AI Recommended Creator Matches" }) => {
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [minScore, setMinScore] = useState(0);

  const toggleExpand = (idx) => {
    setExpandedIndex(expandedIndex === idx ? null : idx);
  };

  const filteredResults = (results || []).filter(r => {
    const creator = r.creator || r.profile || {};
    const username = creator.username || creator.user?.username || '';
    const firstName = creator.first_name || creator.user?.first_name || '';
    const lastName = creator.last_name || creator.user?.last_name || '';
    const fullName = `${firstName} ${lastName}`.trim();
    const email = creator.email || creator.user?.email || '';
    const category = creator.category || '';
    const bio = creator.bio || '';
    const location = creator.location || '';

    const term = searchTerm.toLowerCase().trim();
    const matchesText = !term ||
                        username.toLowerCase().includes(term) ||
                        fullName.toLowerCase().includes(term) ||
                        firstName.toLowerCase().includes(term) ||
                        lastName.toLowerCase().includes(term) ||
                        email.toLowerCase().includes(term) ||
                        category.toLowerCase().includes(term) ||
                        bio.toLowerCase().includes(term) ||
                        location.toLowerCase().includes(term);

    const scoreVal = r.match_score || 0;
    return matchesText && scoreVal >= minScore;
  });

  // Score Ring Color helper
  const getScoreColor = (score) => {
    if (score >= 80) return { stroke: '#10b981', text: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' };
    if (score >= 60) return { stroke: '#6366f1', text: 'text-indigo-400', bg: 'bg-indigo-500/10 border-indigo-500/30' };
    if (score >= 40) return { stroke: '#f59e0b', text: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30' };
    return { stroke: '#ef4444', text: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30' };
  };

  const formatFollowers = (count) => {
    if (!count) return '0';
    if (count >= 1000000) return (count / 1000000).toFixed(1) + 'M';
    if (count >= 1000) return (count / 1000).toFixed(1) + 'K';
    return count.toString();
  };

  if (loading) {
    return (
      <div className="p-8 rounded-3xl bg-gray-900/30 border border-gray-800/80 glassmorphism space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-6 w-48 bg-gray-800 rounded animate-pulse"></div>
          <div className="h-6 w-24 bg-gray-800 rounded animate-pulse"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="p-6 rounded-2xl bg-gray-950/40 border border-gray-800/60 space-y-4 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-gray-800"></div>
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-32 bg-gray-800 rounded"></div>
                  <div className="h-3 w-20 bg-gray-800 rounded"></div>
                </div>
                <div className="w-12 h-12 rounded-full bg-gray-800"></div>
              </div>
              <div className="h-10 bg-gray-900 rounded-xl"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Component Header & Filter Controls */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-purple-900/20 via-indigo-900/20 to-gray-900/40 border border-purple-500/20 glassmorphism space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-100 flex items-center gap-2">
              <FiZap className="text-amber-400 animate-bounce" /> {title}
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Scored in real-time by Random Forest ML classifier evaluating category, budget, engagement, and demographics.
            </p>
          </div>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="px-4 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
            >
              <FiZap className="w-3.5 h-3.5" /> Re-run ML Match
            </button>
          )}
        </div>

        {/* Search & Min Score Filter controls */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-gray-800/60">
          <div className="flex-1 relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter matches by creator name or category..."
              className="w-full px-4 py-2 bg-gray-950/40 border border-gray-800 rounded-xl text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-gray-400 font-semibold">Min Score:</span>
            <select
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="px-3 py-2 bg-gray-950/50 border border-gray-800 rounded-xl text-xs text-gray-300 focus:outline-none"
            >
              <option value={0}>All Scores (0%+)</option>
              <option value={50}>Good Match (50%+)</option>
              <option value={75}>High Match (75%+)</option>
              <option value={90}>Top Tier (90%+)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Cards Grid */}
      {filteredResults.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-gray-900/30 border border-gray-800/80 glassmorphism space-y-3">
          <FiInfo className="w-10 h-10 text-gray-500 mx-auto" />
          <h4 className="font-bold text-gray-300">No Creator Matches Found</h4>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            Try adjusting your score filter or search terms to display more candidates.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredResults.map((item, idx) => {
            const creator = item.creator || item.profile || {};
            const creatorId = creator.id || creator.user_id || creator.user?.id;
            const username = creator.username || creator.user?.username || 'Creator';
            const firstName = creator.first_name || creator.user?.first_name || '';
            const lastName = creator.last_name || creator.user?.last_name || '';
            const fullName = `${firstName} ${lastName}`.trim();
            const displayName = fullName || username;
            const score = item.match_score || 0;
            const reasons = item.reasons || [];
            const isExpanded = expandedIndex === idx;
            const color = getScoreColor(score);

            return (
              <div 
                key={idx}
                className="rounded-3xl bg-gray-900/40 border border-gray-800/90 hover:border-indigo-500/40 p-6 flex flex-col justify-between space-y-4 transition-all duration-300 hover:shadow-xl glassmorphism relative overflow-hidden"
              >
                {item.is_ml_fallback && (
                  <span className="absolute top-3 right-3 text-[9px] font-bold text-amber-300 px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 rounded-full">
                    Rule Fallback Mode
                  </span>
                )}

                {/* Header: Avatar, Info & Circular Score Ring */}
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center font-bold text-white text-lg overflow-hidden shrink-0 shadow-md">
                      {creator.avatar ? (
                        <img src={creator.avatar} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        displayName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="overflow-hidden">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-gray-200 text-sm truncate">{displayName}</h3>
                        {creator.is_verified && (
                          <FiCheckCircle className="w-4 h-4 text-indigo-400 shrink-0" title="Verified Creator" />
                        )}
                      </div>
                      {fullName && username && username !== displayName && (
                        <span className="text-[11px] text-gray-400 block truncate">@{username}</span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-purple-300 px-2 py-0.5 bg-purple-500/10 border border-purple-500/20 rounded-full mt-1">
                        <FiTag className="w-2.5 h-2.5" /> {creator.category || 'Lifestyle'}
                      </span>
                    </div>
                  </div>

                  {/* Circular Score Ring (SVG) */}
                  <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-gray-800"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        strokeWidth="3.5"
                        strokeDasharray={`${score}, 100`}
                        stroke={color.stroke}
                        strokeLinecap="round"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        className="transition-all duration-1000 ease-out"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className={`text-xs font-black ${color.text}`}>{score}%</span>
                      <span className="text-[7px] text-gray-400 uppercase font-bold tracking-tighter">Match</span>
                    </div>
                  </div>
                </div>

                {/* Key Metrics Strip */}
                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-2xl bg-gray-950/40 border border-gray-850 text-center">
                  <div>
                    <p className="text-[9px] font-bold text-gray-500 uppercase">Followers</p>
                    <p className="text-xs font-extrabold text-gray-200 mt-0.5">{formatFollowers(creator.followers)}</p>
                  </div>
                  <div className="border-x border-gray-850">
                    <p className="text-[9px] font-bold text-gray-500 uppercase">Base Rate</p>
                    <p className="text-xs font-extrabold text-emerald-400 mt-0.5">₹{parseFloat(creator.pricing || 0).toFixed(0)}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-gray-500 uppercase">Engagement</p>
                    <p className="text-xs font-extrabold text-indigo-400 mt-0.5">{creator.engagement_rate || 0}%</p>
                  </div>
                </div>

                {/* Reasons Accordion Trigger */}
                <div className="space-y-2">
                  <button
                    onClick={() => toggleExpand(idx)}
                    className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl bg-gray-850/40 hover:bg-gray-800/50 text-gray-400 hover:text-gray-200 text-xs transition-colors"
                  >
                    <span className="font-semibold text-[11px] flex items-center gap-1.5">
                      <FiZap className="text-indigo-400" /> Match Reasons ({reasons.length})
                    </span>
                    {isExpanded ? <FiChevronUp /> : <FiChevronDown />}
                  </button>

                  {/* Expandable Reasons List */}
                  {isExpanded && (
                    <div className="p-3 rounded-xl bg-gray-950/60 border border-gray-850 space-y-1.5 text-xs text-gray-300 animate-fade-in">
                      {reasons.length > 0 ? (
                        reasons.map((r, rIdx) => (
                          <div key={rIdx} className="flex items-center gap-2 text-[11px] text-gray-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
                            <span>{r}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-[10px] text-gray-500 italic">No specific highlight reasons provided.</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-850">
                  <Link
                    to={`/business/chat?user=${creatorId}`}
                    className="p-2.5 bg-gray-800 hover:bg-gray-750 text-indigo-400 rounded-xl border border-gray-700 transition-colors"
                    title="Message Creator"
                  >
                    <FiMessageSquare className="w-4 h-4" />
                  </Link>
                  <Link
                    to={`/business/send-request/${creatorId}`}
                    className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/10 transition-all active:scale-[0.98]"
                  >
                    <FiSend className="w-3.5 h-3.5" /> Send Request
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MatchResults;
