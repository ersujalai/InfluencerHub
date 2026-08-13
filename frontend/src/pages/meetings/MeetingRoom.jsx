import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  FiVideo, FiVideoOff, FiMic, FiMicOff, FiPhoneCall, 
  FiAlertCircle, FiClock, FiX, FiCopy, FiCheck, FiArrowLeft
} from 'react-icons/fi';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const MeetingRoom = () => {
  const { roomName } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [callActive, setCallActive] = useState(false);
  const [meetingEnded, setMeetingEnded] = useState(false);
  const [loadingMeeting, setLoadingMeeting] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  
  // Media controls
  const [videoActive, setVideoActive] = useState(true);
  const [audioActive, setAudioActive] = useState(true);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const socketRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const pendingIceCandidatesRef = useRef([]);

  const token = localStorage.getItem('access_token');

  // ICE Servers STUN Configuration
  const rtcConfig = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' }
    ]
  };

  const stopLocalMedia = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
  };

  const getTargetDashboard = () => {
    const role = user?.role?.toUpperCase();
    if (role === 'BUSINESS') return '/business/meetings';
    if (role === 'CREATOR') return '/creator/meetings';
    return '/';
  };

  const navigateBack = (replace = true) => {
    const target = getTargetDashboard();
    navigate(target, { replace });
  };

  // Check meeting status from backend before launching WebRTC
  const checkMeetingStatus = async () => {
    // If meeting was previously ended in this session, immediately redirect to dashboard
    if (sessionStorage.getItem(`ended_meeting_${roomName}`) === 'true') {
      navigateBack(true);
      return false;
    }

    try {
      const res = await api.get(`/meetings/room/${roomName}/`);
      if (res.data && res.data.is_active === false) {
        sessionStorage.setItem(`ended_meeting_${roomName}`, 'true');
        setMeetingEnded(true);
        setLoadingMeeting(false);
        navigateBack(true);
        return false;
      }
    } catch (err) {
      console.warn('Could not verify meeting room status:', err);
    }
    setLoadingMeeting(false);
    return true;
  };

  // Bind local stream to video element when stream state or ref updates
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  // Bind remote stream to video element when stream state or ref updates
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // Listen to browser Back button (popstate) to prevent staying on meeting page after left/ended
  useEffect(() => {
    const handlePopState = () => {
      // If user navigates via back button, replace history entry and redirect to meetings list
      sessionStorage.setItem(`ended_meeting_${roomName}`, 'true');
      stopLocalMedia();
      navigateBack(true);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [roomName, user]);

  useEffect(() => {
    let active = true;

    const startRoom = async () => {
      const isAllowed = await checkMeetingStatus();
      if (!isAllowed || !active) return;

      try {
        let stream = null;
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        } catch (videoErr) {
          console.warn('Video access failed, trying audio-only:', videoErr);
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
            setVideoActive(false);
          } catch (audioErr) {
            throw new Error('Could not access microphone or camera. Please check browser permissions.');
          }
        }

        if (!active) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }

        setLocalStream(stream);
        localStreamRef.current = stream;
        initWebRTCAndSignaling(stream);
      } catch (err) {
        if (active) {
          console.error('Error accessing media devices:', err);
          setErrorMsg(err.message || 'Could not access webcam/microphone.');
        }
      }
    };

    startRoom();

    return () => {
      active = false;
      if (socketRef.current) socketRef.current.close();
      if (pcRef.current) pcRef.current.close();
      stopLocalMedia();
    };
  }, [roomName]);

  const processPendingIceCandidates = async (pc) => {
    while (pendingIceCandidatesRef.current.length > 0) {
      const cand = pendingIceCandidatesRef.current.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch (e) {
        console.warn('Error adding queued ICE candidate:', e);
      }
    }
  };

  const initWebRTCAndSignaling = (stream) => {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname || 'localhost';
    const wsUrl = `${wsProtocol}//${host}:8000/ws/meetings/${roomName}/?token=${token}`;
    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      console.log('Signaling server connected.');
      setWsConnected(true);
      ws.send(jsonStringify({ signal: { join: true } }));
    };

    ws.onclose = () => {
      console.log('Signaling server disconnected.');
      setWsConnected(false);
    };

    const pc = new RTCPeerConnection(rtcConfig);
    pcRef.current = pc;

    stream.getTracks().forEach(track => {
      pc.addTrack(track, stream);
    });

    pc.onicecandidate = (event) => {
      if (event.candidate && ws.readyState === WebSocket.OPEN) {
        ws.send(jsonStringify({
          signal: { ice_candidate: event.candidate }
        }));
      }
    };

    pc.ontrack = (event) => {
      console.log('Received remote media stream track:', event.streams[0]);
      if (event.streams && event.streams[0]) {
        setRemoteStream(event.streams[0]);
        setCallActive(true);
      }
    };

    ws.onmessage = async (event) => {
      const data = jsonParse(event.data);
      if (!data || !data.signal) return;

      const signal = data.signal;

      try {
        if (signal.join) {
          console.log('Peer joined room. Initiating WebRTC offer...');
          startWebRTCCall();
        }
        else if (signal.offer) {
          console.log('Received SDP offer. Creating answer...');
          await pc.setRemoteDescription(new RTCSessionDescription(signal.offer));
          await processPendingIceCandidates(pc);
          
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          
          ws.send(jsonStringify({ signal: { answer } }));
          setCallActive(true);
        } 
        else if (signal.answer) {
          console.log('Received SDP answer.');
          await pc.setRemoteDescription(new RTCSessionDescription(signal.answer));
          await processPendingIceCandidates(pc);
          setCallActive(true);
        } 
        else if (signal.ice_candidate) {
          if (pc.remoteDescription && pc.remoteDescription.type) {
            await pc.addIceCandidate(new RTCIceCandidate(signal.ice_candidate));
          } else {
            pendingIceCandidatesRef.current.push(signal.ice_candidate);
          }
        }
        else if (signal.hangup) {
          console.log('Remote peer hung up. Ending call...');
          sessionStorage.setItem(`ended_meeting_${roomName}`, 'true');
          setRemoteStream(null);
          setCallActive(false);
          setMeetingEnded(true);
          stopLocalMedia();
          // Automatically redirect away with replace: true after remote peer hangs up
          setTimeout(() => {
            navigateBack(true);
          }, 1000);
        }
      } catch (err) {
        console.error('Error handling signaling message:', err);
      }
    };
  };

  const jsonParse = (str) => {
    try { return JSON.parse(str); } catch (e) { return null; }
  };

  const jsonStringify = (obj) => {
    try { return JSON.stringify(obj); } catch (e) { return '{}'; }
  };

  const startWebRTCCall = async () => {
    const pc = pcRef.current;
    const ws = socketRef.current;
    
    if (!pc || !ws || ws.readyState !== WebSocket.OPEN) {
      setErrorMsg('Signaling connection is not ready.');
      return;
    }

    try {
      console.log('Initiating WebRTC offer...');
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      ws.send(jsonStringify({ signal: { offer } }));
    } catch (err) {
      console.error('Failed to initiate WebRTC call offer:', err);
    }
  };

  const toggleMuteAudio = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioActive;
        setAudioActive(!audioActive);
      }
    }
  };

  const toggleToggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoActive;
        setVideoActive(!videoActive);
      }
    }
  };

  const handleHangUp = async () => {
    // 0. Mark meeting as ended in sessionStorage to prevent revisiting via Back button
    sessionStorage.setItem(`ended_meeting_${roomName}`, 'true');

    // 1. Notify remote peer
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(jsonStringify({ signal: { hangup: true } }));
      socketRef.current.close();
    }
    
    // 2. Mark meeting as ended in DB so it cannot be reopened
    try {
      await api.post(`/meetings/end-by-room/${roomName}/`);
    } catch (err) {
      console.warn('Failed to deactivate meeting in DB:', err);
    }

    // 3. Close peer connection & local tracks
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    stopLocalMedia();

    // 4. Navigate back to meetings list using replace: true (REMOVES meeting room from history stack)
    navigateBack(true);
  };

  const copyRoomLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Screen shown if meeting is ended / deactivated
  if (meetingEnded) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center bg-gray-950 border border-gray-900 rounded-3xl p-8 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
          <FiPhoneCall className="w-8 h-8 rotate-[135deg]" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-100">Video Call Ended</h2>
          <p className="text-xs text-gray-400 mt-2 max-w-sm mx-auto">
            This meeting has been closed and can no longer be re-joined.
          </p>
        </div>
        <button
          onClick={navigateBack}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-lg transition-all"
        >
          <FiArrowLeft /> Back to Meetings
        </button>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-5rem)] flex flex-col justify-between bg-gray-950 border border-gray-900 rounded-3xl overflow-hidden relative">
      
      {errorMsg && (
        <div className="absolute top-20 left-4 right-4 z-30 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-center justify-between backdrop-blur-md">
          <div className="flex items-center gap-2">
            <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')} className="p-1 hover:bg-red-500/15 rounded-lg text-red-400 transition-colors cursor-pointer">
            <FiX className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Header details info */}
      <div className="absolute top-4 left-4 right-4 z-20 flex justify-between items-center bg-gray-900/60 p-4 rounded-2xl border border-gray-800/40 backdrop-blur-md">
        <div>
          <h2 className="text-sm font-bold text-gray-150 flex items-center gap-2">
            <FiVideo className="text-indigo-400" /> Video Room: {roomName}
          </h2>
          <span className="text-[9px] text-gray-400 flex items-center gap-1 mt-0.5">
            <FiClock /> P2P WebRTC Connection
          </span>
        </div>

        {/* Action Connect Button & Copy Link */}
        <div className="flex items-center gap-2">
          <button
            onClick={copyRoomLink}
            className="px-3 py-1.5 bg-gray-800/80 hover:bg-gray-700 text-gray-200 rounded-xl text-xs font-semibold border border-gray-700 transition-colors flex items-center gap-1.5"
          >
            {copied ? <FiCheck className="text-emerald-400" /> : <FiCopy />}
            {copied ? 'Link Copied' : 'Copy Room Link'}
          </button>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-950/80 border border-gray-800">
            <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></span>
            <span className="text-[10px] text-gray-400 font-medium">{wsConnected ? 'Signal Ready' : 'Connecting...'}</span>
          </div>
        </div>
      </div>

      {/* Video Streams Container */}
      <div className="flex-1 flex items-center justify-center p-4 relative overflow-hidden">
        {/* Remote Video (Main background view) */}
        <div className="w-full h-full rounded-2xl overflow-hidden bg-gray-900 border border-gray-850 flex items-center justify-center relative">
          {remoteStream ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-center p-8 space-y-3">
              <div className="h-10 w-10 rounded-full border-4 border-indigo-500/25 border-t-indigo-500 animate-spin mx-auto"></div>
              <h4 className="font-bold text-gray-300 text-xs">Waiting for participant to join...</h4>
              <p className="text-[10px] text-gray-500 max-w-xs mx-auto">
                Share the meeting room link with the participant. The video call will connect automatically once both peers join.
              </p>
            </div>
          )}
        </div>

        {/* Local Video (Overlay Thumbnail in bottom right corner) */}
        <div className="absolute bottom-20 right-8 w-44 h-32 rounded-2xl border border-indigo-500/50 bg-gray-950 overflow-hidden shadow-2xl z-20">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          {!videoActive && (
            <div className="absolute inset-0 bg-gray-950/90 flex flex-col items-center justify-center text-gray-400 gap-1">
              <FiVideoOff className="w-6 h-6 text-gray-500" />
              <span className="text-[10px]">Camera Off</span>
            </div>
          )}
        </div>
      </div>

      {/* Floating Toolbar Controls (Prominent & Always Visible at Bottom) */}
      <div className="sticky bottom-4 left-0 right-0 py-3 flex justify-center items-center z-30">
        <div className="bg-gray-900/90 border border-gray-800 p-3 rounded-2xl flex items-center gap-4 shadow-2xl backdrop-blur-xl">
          {/* Audio Mute toggler */}
          <button
            onClick={toggleMuteAudio}
            className={`p-3 rounded-xl border transition-all ${
              audioActive 
                ? 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700' 
                : 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20'
            }`}
            title={audioActive ? 'Mute Mic' : 'Unmute Mic'}
          >
            {audioActive ? <FiMic className="w-5 h-5" /> : <FiMicOff className="w-5 h-5" />}
          </button>

          {/* Video toggler */}
          <button
            onClick={toggleToggleVideo}
            className={`p-3 rounded-xl border transition-all ${
              videoActive 
                ? 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700' 
                : 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20'
            }`}
            title={videoActive ? 'Turn Camera Off' : 'Turn Camera On'}
          >
            {videoActive ? <FiVideo className="w-5 h-5" /> : <FiVideoOff className="w-5 h-5" />}
          </button>

          {/* Prominent Hang Up Button */}
          <button
            onClick={handleHangUp}
            className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-lg shadow-red-600/30 active:scale-[0.97] transition-all flex items-center gap-2 font-bold text-xs"
            title="Hang Up and End Meeting"
          >
            <FiPhoneCall className="w-4 h-4 rotate-[135deg]" /> Hang Up
          </button>
        </div>
      </div>

    </div>
  );
};

export default MeetingRoom;
