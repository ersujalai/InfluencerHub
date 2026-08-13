import { FaRupeeSign } from 'react-icons/fa';
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 

  FiBell, FiCheck, FiBriefcase, FiMessageSquare, 
  FiVideo, FiAward, FiInfo, FiLayers 
} from 'react-icons/fi';

const NotificationBell = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const socketRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications/');
      setNotifications(response.data);
      setUnreadCount(response.data.filter(n => !n.is_read).length);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  const connectWebSocket = () => {
    const token = localStorage.getItem('access_token');
    if (!token) return;

    // Connect to Notifications WebSocket
    const wsUrl = `ws://localhost:8000/ws/notifications/?token=${token}`;
    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onmessage = (event) => {
      const newNotif = JSON.parse(event.data);
      setNotifications(prev => [newNotif, ...prev.slice(0, 49)]);
      setUnreadCount(prev => prev + 1);

      // Play subtle notification chime sound if available
      try {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-200.wav');
        audio.volume = 0.3;
        audio.play();
      } catch (e) {
        // Audio play blocked
      }
    };

    ws.onclose = () => {
      // Reconnect after 3 seconds
      setTimeout(connectWebSocket, 3000);
    };

    ws.onerror = (err) => {
      console.error('Notifications WebSocket error:', err);
    };
  };

  useEffect(() => {
    fetchNotifications();
    connectWebSocket();

    // Close socket on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkRead = async (notif) => {
    if (!notif.is_read) {
      try {
        await api.post(`/notifications/${notif.id}/read/`);
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      } catch (err) {
        console.error('Error marking notification as read:', err);
      }
    }

    setDropdownOpen(false);
    
    // Redirect based on notification type
    const isBiz = user?.role?.toUpperCase() === 'BUSINESS';
    const type = notif.notification_type;

    if (type === 'NEW_OFFER') {
      navigate(isBiz ? '/business/campaigns' : '/creator/offers');
    } else if (type === 'OFFER_RESPONSE') {
      if (notif.message && notif.message.toLowerCase().includes('accepted')) {
        navigate(isBiz ? `/business/contract/${notif.related_id}` : `/creator/contract/${notif.related_id}`);
      } else {
        navigate(isBiz ? '/business/campaigns' : '/creator/offers');
      }
    } else if (type === 'MEETING') {
      navigate(isBiz ? '/business/meetings' : '/creator/meetings');
    } else if (type === 'CAMPAIGN_COMPLETE') {
      navigate(isBiz ? `/business/contract/${notif.related_id}` : `/creator/contract/${notif.related_id}`);
    } else if (type === 'PAYMENT') {
      navigate(isBiz ? '/business/wallet' : '/creator/wallet');
    } else if (type === 'NEW_MESSAGE') {
      navigate(isBiz ? '/business/chat' : '/creator/chat');
    } else {
      navigate(isBiz ? '/business/dashboard' : '/creator/dashboard');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.post('/notifications/read-all/');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const getIcon = (type) => {
    const iconClass = "w-4 h-4";
    if (type === 'NEW_OFFER') return <FiBriefcase className={`${iconClass} text-sky-400`} />;
    if (type === 'OFFER_RESPONSE') return <FiLayers className={`${iconClass} text-purple-400`} />;
    if (type === 'MEETING') return <FiVideo className={`${iconClass} text-amber-400`} />;
    if (type === 'PAYMENT') return <FaRupeeSign className={`${iconClass} text-emerald-400`} />;
    if (type === 'NEW_MESSAGE') return <FiMessageSquare className={`${iconClass} text-indigo-400`} />;
    if (type === 'CAMPAIGN_COMPLETE') return <FiAward className={`${iconClass} text-pink-400`} />;
    return <FiInfo className={`${iconClass} text-gray-400`} />;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button 
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="p-2.5 bg-gray-900/50 hover:bg-gray-800 text-gray-400 hover:text-white rounded-xl border border-gray-800/80 transition-colors relative"
      >
        <FiBell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-[9px] flex items-center justify-center border border-gray-950 animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Popover */}
      {dropdownOpen && (
        <div className="absolute right-0 mt-3 w-80 bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden z-50 animate-scale-up">
          <div className="p-4 border-b border-gray-850 flex items-center justify-between">
            <h4 className="text-xs font-bold text-gray-250 uppercase tracking-wider">Notifications</h4>
            {unreadCount > 0 && (
              <button 
                onClick={handleMarkAllRead}
                className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 transition-colors"
              >
                <FiCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-gray-850/50">
            {notifications.map((notif) => (
              <div 
                key={notif.id}
                onClick={() => handleMarkRead(notif)}
                className={`p-4 flex gap-3 hover:bg-gray-950/20 transition-colors cursor-pointer text-left relative ${!notif.is_read ? 'bg-indigo-600/[0.02]' : ''}`}
              >
                <div className="mt-0.5 w-7 h-7 rounded-lg bg-gray-950/65 flex items-center justify-center shrink-0 border border-gray-850/40">
                  {getIcon(notif.notification_type)}
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between items-start gap-2">
                    <p className={`text-xs font-semibold ${!notif.is_read ? 'text-gray-150' : 'text-gray-400'}`}>{notif.title}</p>
                    {!notif.is_read && (
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-1.5"></span>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-500 leading-normal">{notif.message}</p>
                  <p className="text-[8px] text-gray-600">{new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              </div>
            ))}

            {notifications.length === 0 && (
              <div className="p-8 text-center text-gray-500 italic text-xs">
                No notifications received yet.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
