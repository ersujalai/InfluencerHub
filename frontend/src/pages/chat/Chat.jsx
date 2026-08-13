import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  FiSend, FiMessageSquare, FiUser, FiBriefcase, 
  FiSearch, FiX, FiPlus, FiCheckCircle, FiClock, FiAlertCircle 
} from 'react-icons/fi';
import WritingAssistant from '../../components/WritingAssistant';

const Chat = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Fetch active contacts list
  const fetchContacts = async (autoSelectId = null) => {
    try {
      setLoadingContacts(true);
      const url = autoSelectId ? `/chats/contacts/?user_id=${autoSelectId}` : '/chats/contacts/';
      const response = await api.get(url);
      setContacts(response.data);

      if (autoSelectId) {
        const found = response.data.find(c => String(c.id) === String(autoSelectId));
        if (found) {
          handleSelectContact(found);
        }
      }
    } catch (err) {
      console.error('Error fetching chat contacts:', err);
    } finally {
      setLoadingContacts(false);
    }
  };

  useEffect(() => {
    const targetUserId = searchParams.get('user') || location.state?.userId || location.state?.contact?.id;
    if (location.state?.contact) {
      setSelectedContact(location.state.contact);
    }
    fetchContacts(targetUserId);

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [searchParams, location.state]);

  // Handle Search Input Change
  const handleSearchChange = async (query) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    try {
      const response = await api.get(`/chats/search/?q=${encodeURIComponent(query)}`);
      setSearchResults(response.data);
    } catch (err) {
      console.error('Error searching users for chat:', err);
    } finally {
      setIsSearching(false);
    }
  };

  // Scroll to message window bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load message history & connect WebSockets for a contact
  const handleSelectContact = async (contact) => {
    if (!contact) return;
    
    // Clean up old socket connection
    if (socketRef.current) {
      socketRef.current.close();
      setSocketConnected(false);
    }

    // Ensure contact exists in contacts list
    setContacts(prev => {
      if (!prev.some(c => c.id === contact.id)) {
        return [contact, ...prev];
      }
      return prev;
    });

    setSelectedContact(contact);
    setLoadingMessages(true);
    setMessages([]);
    setSearchQuery('');
    setSearchResults([]);

    try {
      // 1. Fetch message history via REST API
      const response = await api.get(`/chats/messages/?recipient=${contact.id}`);
      setMessages(response.data.results || response.data);
      setLoadingMessages(false);

      // 2. Establish WebSocket connection
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.hostname || 'localhost';
      const token = localStorage.getItem('access_token');
      const wsUrl = `${wsProtocol}//${host}:8000/ws/chat/${contact.id}/?token=${token}`;

      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        console.log(`WebSocket connected to user ${contact.id}`);
        setSocketConnected(true);
      };

      ws.onmessage = (event) => {
        const data = jsonParse(event.data);
        if (data && (data.sender_id === contact.id || data.sender_id === user.id)) {
          setMessages(prev => (prev.some(m => m.id === data.id) ? prev : [...prev, data]));
        }
      };

      ws.onclose = () => {
        console.log('WebSocket connection closed');
        setSocketConnected(false);
      };

      ws.onerror = (err) => {
        console.error('WebSocket connection error:', err);
        setSocketConnected(false);
      };

    } catch (err) {
      console.error('Error opening conversation:', err);
      setLoadingMessages(false);
    }
  };

  // Background polling backup when WS is disconnected
  useEffect(() => {
    if (!selectedContact) return;

    const interval = setInterval(async () => {
      if (!socketConnected) {
        try {
          const res = await api.get(`/chats/messages/?recipient=${selectedContact.id}`);
          const fetchedMsgs = res.data.results || res.data;
          setMessages(fetchedMsgs);
        } catch (e) {
          // ignore background poll errors
        }
      }
    }, 3500);

    return () => clearInterval(interval);
  }, [selectedContact, socketConnected]);

  const jsonParse = (str) => {
    try {
      return JSON.parse(str);
    } catch (e) {
      return null;
    }
  };

  // Send message handler (WS + REST API Fallback)
  const handleSendMessage = async (e) => {
    e.preventDefault();
    const text = newMessage.trim();
    if (!text || !selectedContact) return;

    setNewMessage('');

    // Attempt 1: WebSocket send if socket is connected
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      try {
        socketRef.current.send(JSON.stringify({ message: text }));
        return;
      } catch (err) {
        console.warn('WS send failed, using HTTP fallback', err);
      }
    }

    // Attempt 2: HTTP REST API Fallback
    try {
      const response = await api.post('/chats/messages/', {
        recipient: selectedContact.id,
        message: text
      });
      setMessages(prev => (prev.some(m => m.id === response.data.id) ? prev : [...prev, response.data]));
    } catch (err) {
      console.error('Failed to send message via HTTP fallback:', err);
    }
  };

  return (
    <div className="h-[calc(100vh-100px)] min-h-[500px] flex rounded-2xl bg-gray-900/35 border border-gray-800/80 overflow-hidden glassmorphism w-full">
      
      {/* Contacts List Pane (Left) */}
      <aside className="w-80 border-r border-gray-800/85 flex flex-col shrink-0 bg-gray-950/20">
        
        {/* Header & Search Bar */}
        <div className="p-4 border-b border-gray-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FiMessageSquare className="text-indigo-400" />
              <h3 className="font-bold text-gray-200 text-sm">Conversations</h3>
            </div>
            <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full font-semibold">
              {contacts.length} {contacts.length === 1 ? 'chat' : 'chats'}
            </span>
          </div>

          {/* Search Creators & Users Input */}
          <div className="relative flex items-center">
            <FiSearch className="absolute left-3 w-3.5 h-3.5 text-gray-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search creators & brands to chat..."
              className="w-full pl-9 pr-8 py-2 bg-gray-900/70 border border-gray-800 rounded-xl text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
            />
            {searchQuery && (
              <button 
                onClick={() => { setSearchQuery(''); setSearchResults([]); }}
                className="absolute right-2.5 text-gray-500 hover:text-gray-300"
              >
                <FiX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Contacts or Search Results Stream */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {searchQuery ? (
            /* Search Results Mode */
            <div>
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider px-2 py-1 mb-1">
                Search Results ({searchResults.length})
              </p>
              {isSearching ? (
                <div className="flex h-20 items-center justify-center">
                  <div className="h-5 w-5 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="text-center py-6 px-3">
                  <p className="text-xs text-gray-500">No matching creators found.</p>
                </div>
              ) : (
                searchResults.map(contact => (
                  <button
                    key={contact.id}
                    onClick={() => handleSelectContact(contact)}
                    className="w-full text-left p-3 rounded-xl hover:bg-indigo-500/10 border border-transparent hover:border-indigo-500/20 transition-all flex items-center gap-3 group"
                  >
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center font-bold text-white text-xs overflow-hidden shrink-0">
                      {contact.avatar ? (
                        <img src={contact.avatar} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        contact.username?.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="overflow-hidden flex-1">
                      <p className="font-semibold text-xs text-gray-200 truncate group-hover:text-indigo-300">
                        {contact.company_name || contact.username}
                      </p>
                      <span className="text-[9px] text-gray-500 block truncate capitalize">
                        {contact.role?.toLowerCase()} {contact.category ? `• ${contact.category}` : ''}
                      </span>
                    </div>
                    <FiPlus className="w-4 h-4 text-indigo-400 shrink-0 opacity-70 group-hover:opacity-100" />
                  </button>
                ))
              )}
            </div>
          ) : (
            /* Normal Active Contacts List */
            <>
              {loadingContacts ? (
                <div className="flex h-20 items-center justify-center">
                  <div className="h-6 w-6 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
                </div>
              ) : (
                contacts.map(contact => {
                  const isSelected = selectedContact?.id === contact.id;
                  return (
                    <button
                      key={contact.id}
                      onClick={() => handleSelectContact(contact)}
                      className={`w-full text-left p-3.5 rounded-xl transition-all flex items-center gap-3 group ${
                        isSelected 
                          ? 'bg-gradient-to-r from-indigo-500/15 to-purple-500/10 border-l-4 border-indigo-500 text-indigo-300' 
                          : 'hover:bg-gray-800/40 text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      {/* Contact Avatar */}
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center font-bold text-white text-sm overflow-hidden shrink-0">
                        {contact.avatar ? (
                          <img src={contact.avatar} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                          contact.username?.charAt(0).toUpperCase()
                        )}
                      </div>

                      {/* Contact Info */}
                      <div className="overflow-hidden">
                        <p className="font-semibold text-xs truncate group-hover:text-indigo-300 transition-colors">
                          {contact.company_name || contact.username}
                        </p>
                        <span className="text-[9px] text-gray-500 block mt-0.5 capitalize">
                          {contact.role?.toLowerCase()} {contact.category ? `• ${contact.category}` : ''}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}

              {contacts.length === 0 && !loadingContacts && (
                <div className="text-center py-8 px-4 text-gray-650">
                  <FiUser className="w-8 h-8 mx-auto mb-2 text-gray-700" />
                  <p className="text-[11px] font-medium text-gray-500">No active threads yet.</p>
                  <p className="text-[9px] text-gray-600 mt-1">Use the search bar above to search for creators and start chatting!</p>
                </div>
              )}
            </>
          )}
        </div>
      </aside>

      {/* Message Chat Pane (Right) */}
      <div className="flex-1 flex flex-col bg-gray-950/10">
        {selectedContact ? (
          <>
            {/* Header info */}
            <div className="p-4 border-b border-gray-800 bg-gray-900/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center font-bold text-white text-xs overflow-hidden shrink-0">
                  {selectedContact.avatar ? (
                    <img src={selectedContact.avatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    selectedContact.username?.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-gray-200 text-xs">{selectedContact.company_name || selectedContact.username}</h4>
                  <span className="text-[9px] text-indigo-400 capitalize">{selectedContact.role?.toLowerCase()} mode</span>
                </div>
              </div>

              {/* Status Indicator */}
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-emerald-500 animate-pulse' : 'bg-emerald-400'}`}></span>
                <span className="text-[10px] text-gray-400">{socketConnected ? 'Live WS' : 'Active'}</span>
              </div>
            </div>

            {/* Message bubble streams */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {loadingMessages ? (
                <div className="flex h-full items-center justify-center">
                  <div className="h-8 w-8 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6">
                  <div className="p-3 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 mb-3">
                    <FiMessageSquare className="w-6 h-6 text-indigo-400" />
                  </div>
                  <h4 className="text-xs font-semibold text-gray-300">Start the conversation</h4>
                  <p className="text-[11px] text-gray-500 mt-1 max-w-xs">
                    Send a message to {selectedContact.company_name || selectedContact.username} to discuss collaborations or campaign opportunities.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.sender_id === user.id || msg.sender === user.id;
                  return (
                    <div 
                      key={msg.id || Math.random()} 
                      className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-fade-in`}
                    >
                      <div className={`max-w-[70%] rounded-2xl p-4 text-xs leading-relaxed space-y-1 ${
                        isMe 
                          ? 'bg-indigo-600 text-white rounded-br-none shadow-md shadow-indigo-600/10' 
                          : 'bg-gray-800 text-gray-200 rounded-bl-none border border-gray-700/50'
                      }`}>
                        <p>{msg.message}</p>
                        <span className={`text-[8px] block text-right ${isMe ? 'text-indigo-200' : 'text-gray-500'}`}>
                          {msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* AI assistant toolbar */}
            {selectedContact && (
              <div className="px-4 py-1.5 bg-gray-900/10 border-t border-gray-850 flex justify-end gap-2 shrink-0">
                <WritingAssistant
                  mode="message"
                  contextData={{ 
                    senderName: user.username, 
                    recipientName: selectedContact.username, 
                    campaignTitle: 'Campaign Partnership' 
                  }}
                  onInsert={(text) => setNewMessage(text)}
                />
                {(() => {
                  const incoming = messages.filter(m => m.sender_id !== user.id && m.sender !== user.id);
                  const lastMsg = incoming.length > 0 ? incoming[incoming.length - 1].message : '';
                  return lastMsg ? (
                    <WritingAssistant
                      mode="reply"
                      contextData={{ 
                        incomingMessage: lastMsg, 
                        senderRole: user.role?.name || 'CREATOR' 
                      }}
                      onInsert={(text) => setNewMessage(text)}
                    />
                  ) : null;
                })()}
              </div>
            )}

            {/* Input message form */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-800 bg-gray-900/15 flex gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={`Type a message to ${selectedContact.company_name || selectedContact.username}...`}
                className="flex-1 px-4 py-3 bg-gray-950/40 border border-gray-800 rounded-xl text-gray-250 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 text-xs"
              />
              <button
                type="submit"
                disabled={!newMessage.trim()}
                className="px-4 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-800 disabled:text-gray-500 text-white rounded-xl font-semibold transition-colors flex items-center justify-center shrink-0 disabled:opacity-50"
              >
                <FiSend className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <FiMessageSquare className="w-12 h-12 text-gray-700 mb-4" />
            <h3 className="text-sm font-bold text-gray-300">Your Inbox</h3>
            <p className="text-xs text-gray-500 mt-2 max-w-sm">
              Search for creators or brands in the left sidebar to start chatting in real-time.
            </p>
          </div>
        )}
      </div>

    </div>
  );
};

export default Chat;
