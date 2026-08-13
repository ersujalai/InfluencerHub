import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  FiVideo, FiVideoOff, FiPlus, FiCalendar, FiUser, FiClock, 
  FiCheckCircle, FiAlertCircle, FiX, FiSearch 
} from 'react-icons/fi';

const MeetingsList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [meetings, setMeetings] = useState([]);
  const [creators, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [selectedCreatorId, setSelectedCreatorId] = useState('');
  const [creatorSearchQuery, setCreatorSearchQuery] = useState('');
  const [scheduling, setScheduling] = useState(false);

  const isBusiness = user?.role?.toUpperCase() === 'BUSINESS';

  const filteredCreators = creators.filter(c => {
    const q = creatorSearchQuery.toLowerCase().trim();
    if (!q) return true;
    const username = (c.username || c.user?.username || '').toLowerCase();
    const firstName = (c.first_name || c.user?.first_name || '').toLowerCase();
    const lastName = (c.last_name || c.user?.last_name || '').toLowerCase();
    const fullName = `${firstName} ${lastName}`.trim().toLowerCase();
    const category = (c.category || '').toLowerCase();
    return username.includes(q) || fullName.includes(q) || firstName.includes(q) || lastName.includes(q) || category.includes(q);
  });

  const fetchMeetings = async () => {
    try {
      const response = await api.get('/meetings/');
      setMeetings(response.data.results || response.data);
    } catch (err) {
      console.error('Error fetching meetings list:', err);
      setErrorMsg('Failed to load scheduled calls.');
    } finally {
      setLoading(false);
    }
  };

  const fetchCreators = async () => {
    if (!isBusiness) return;
    try {
      const response = await api.get('/creators/?page_size=1000');
      // Extract results from pagination wrapper
      setCreators(response.data.results || response.data);
    } catch (err) {
      console.error('Error fetching creators list:', err);
    }
  };

  useEffect(() => {
    fetchMeetings();
    fetchCreators();
  }, []);

  const handleScheduleMeeting = async (e) => {
    e.preventDefault();
    if (!meetingTitle.trim() || !selectedCreatorId) {
      setErrorMsg('Please specify a title and select a creator.');
      return;
    }

    setScheduling(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await api.post('/meetings/', {
        title: meetingTitle,
        guest: parseInt(selectedCreatorId) // Links to creator's User ID
      });
      setSuccessMsg('Video meeting scheduled successfully!');
      setModalOpen(false);
      setMeetingTitle('');
      setSelectedCreatorId('');
      fetchMeetings();
    } catch (err) {
      console.error('Error scheduling meeting:', err);
      setErrorMsg('Failed to schedule video meeting. Try again.');
    } finally {
      setScheduling(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
            <FiVideo className="text-indigo-400" /> Video Meetings
          </h1>
          <p className="text-sm text-gray-400 mt-1">Schedule and launch real-time WebRTC audio-video calls.</p>
        </div>

        {isBusiness && (
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-500/10 flex items-center gap-2 transition-all"
          >
            <FiPlus /> Schedule Meeting
          </button>
        )}
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm flex items-center gap-3 animate-fade-in">
          <FiCheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-sm flex items-center gap-3 animate-fade-in">
          <FiAlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Meetings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {meetings.map((meeting) => {
          const amHost = meeting.host === user.id;
          const partner = amHost ? meeting.guest_details : meeting.host_details;

          return (
            <div key={meeting.id} className="p-6 rounded-2xl bg-gray-900/35 border border-gray-800/80 glassmorphism flex flex-col justify-between hover:border-indigo-500/30 transition-all group overflow-hidden relative">
              <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-500/5 rounded-full blur-xl"></div>
              
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-gray-250 text-sm group-hover:text-indigo-400 transition-colors truncate max-w-[80%]">
                    {meeting.title}
                  </h3>
                  {meeting.is_active ? (
                    <span className="px-2 py-0.5 rounded-md text-[9px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Active
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md text-[9px] font-semibold bg-gray-800/80 text-gray-400 border border-gray-700/60">
                      Call Ended
                    </span>
                  )}
                </div>

                {/* Partner info block */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-950/45 border border-gray-850">
                  <div className="w-9 h-9 rounded-full bg-indigo-500/15 flex items-center justify-center font-bold text-indigo-300 text-xs overflow-hidden shrink-0">
                    {partner?.avatar || partner?.logo ? (
                      <img src={partner.avatar || partner.logo} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      partner?.username?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                      {amHost ? 'Invited Creator' : 'Meeting Host'}
                    </p>
                    <p className="text-xs text-gray-300 font-semibold truncate mt-0.5">
                      {partner?.company_name || `@${partner?.username}`}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action and Time */}
              <div className="mt-6 pt-4 border-t border-gray-850 flex items-center justify-between gap-4">
                <span className="flex items-center gap-1 text-[10px] text-gray-500 font-medium">
                  <FiClock /> Scheduled Call
                </span>
                {meeting.is_active ? (
                  <button
                    onClick={() => navigate(`/meeting/${meeting.room_name}`)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-all shadow-md active:scale-[0.98] flex items-center gap-1.5"
                  >
                    <FiVideo /> Join Call
                  </button>
                ) : (
                  <button
                    disabled
                    className="px-4 py-2 bg-gray-850 text-gray-500 text-xs font-semibold rounded-xl cursor-not-allowed flex items-center gap-1.5"
                  >
                    <FiVideoOff /> Call Ended
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {meetings.length === 0 && !loading && (
          <div className="p-12 text-center rounded-2xl bg-gray-900/15 border border-gray-800/80 glassmorphism col-span-2">
            <FiVideo className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h4 className="font-bold text-gray-300">No Scheduled Meetings</h4>
            <p className="text-xs text-gray-500 mt-2 max-w-sm mx-auto">
              {isBusiness 
                ? 'Create a video call room and invite influencers to discuss campaigns.' 
                : 'Waiting for businesses to invite you to discuss campaign briefs.'}
            </p>
          </div>
        )}
      </div>

      {/* Schedule Meeting Modal (Only for Business) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 max-w-md w-full space-y-6 shadow-2xl animate-scale-up relative">
            <button 
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div>
              <h3 className="text-lg font-bold text-gray-150">Schedule Video Meeting</h3>
              <p className="text-xs text-gray-500 mt-1">Set up a real-time room to coordinate campaign plans.</p>
            </div>

            <form onSubmit={handleScheduleMeeting} className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Meeting Title</label>
                <input
                  type="text"
                  required
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder="e.g. Campaign Creative Brief Discussion"
                  className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-250 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Select Creator */}
              <div className="space-y-2">
                <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Select Creator</label>
                
                {/* Search creator by name */}
                <div className="relative">
                  <FiSearch className="absolute left-3.5 top-3.5 text-gray-500 w-4 h-4" />
                  <input
                    type="text"
                    value={creatorSearchQuery}
                    onChange={(e) => setCreatorSearchQuery(e.target.value)}
                    placeholder="Search creators by name, username, or category..."
                    className="w-full pl-10 pr-12 py-2.5 bg-gray-950/60 border border-gray-800 rounded-xl text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/60"
                  />
                  {creatorSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setCreatorSearchQuery('')}
                      className="absolute right-3 top-2.5 text-[11px] font-medium text-indigo-400 hover:text-indigo-300"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <select
                  required
                  value={selectedCreatorId}
                  onChange={(e) => setSelectedCreatorId(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-xs text-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">
                    {filteredCreators.length > 0
                      ? `-- Choose Creator (${filteredCreators.length} available) --`
                      : '-- No creators match search --'}
                  </option>
                  {filteredCreators.map(c => {
                    const firstName = c.first_name || c.user?.first_name || '';
                    const lastName = c.last_name || c.user?.last_name || '';
                    const fullName = `${firstName} ${lastName}`.trim();
                    const username = c.username || c.user?.username || 'Creator';
                    const nameLabel = fullName ? `${fullName} (@${username})` : `@${username}`;
                    const catLabel = c.category ? ` • ${c.category}` : '';

                    return (
                      <option key={c.id} value={c.user_id} className="bg-gray-950">
                        {nameLabel}{catLabel}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scheduling}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl disabled:opacity-50"
                >
                  {scheduling ? 'Scheduling...' : 'Schedule Call'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MeetingsList;
