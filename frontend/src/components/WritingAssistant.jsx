import React, { useState } from 'react';
import api from '../services/api';
import { FiZap, FiCheck, FiLoader, FiAlertCircle } from 'react-icons/fi';

const WritingAssistant = ({ mode, contextData, onInsert }) => {
  const [open, setOpen] = useState(false);
  const [tone, setTone] = useState('professional');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [generatedText, setGeneratedText] = useState('');

  const handleGenerate = async () => {
    setLoading(true);
    setErrorMsg('');
    setGeneratedText('');

    try {
      let endpoint = '';
      let payload = {};

      if (mode === 'brief') {
        endpoint = '/ai/brief/';
        payload = {
          title: contextData.title || 'New Campaign',
          category: contextData.category || 'Lifestyle',
          audience: contextData.audience || 'General public',
          tone
        };
      } else if (mode === 'message') {
        endpoint = '/ai/message/';
        payload = {
          sender_name: contextData.senderName || 'Brand Partner',
          recipient_name: contextData.recipientName || 'Creator',
          campaign_title: contextData.campaignTitle || 'Collaboration Opportunity',
          tone
        };
      } else if (mode === 'reply') {
        endpoint = '/ai/reply/';
        payload = {
          incoming_message: contextData.incomingMessage || '',
          sender_role: contextData.senderRole || 'CREATOR',
          tone
        };
      }

      const response = await api.post(endpoint, payload);
      
      const resultText = response.data.brief || response.data.message || response.data.reply;
      setGeneratedText(resultText);
    } catch (err) {
      console.error('AI assistant error:', err);
      setErrorMsg('Failed to generate suggestions.');
    } finally {
      setLoading(false);
    }
  };

  const handleInsert = () => {
    if (generatedText) {
      onInsert(generatedText);
      setOpen(false);
      setGeneratedText('');
    }
  };

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 text-[10px] font-semibold rounded-lg transition-colors focus:outline-none"
        title="AI Writing Assistant"
      >
        <FiZap className="w-3.5 h-3.5" /> AI Assist
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-4 overflow-hidden z-40 space-y-4 animate-scale-up">
          <div className="flex items-center justify-between border-b border-gray-850 pb-2">
            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <FiZap className="text-indigo-400" /> AI Writing Helper
            </h4>
            <button 
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs text-gray-500 hover:text-white"
            >
              Close
            </button>
          </div>

          {/* Tone Selector */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-gray-400 uppercase">Tone</span>
            <div className="flex gap-1">
              {['professional', 'casual', 'creative'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTone(t)}
                  className={`px-2 py-1 rounded text-[9px] font-semibold uppercase tracking-wider transition-colors ${
                    tone === t 
                      ? 'bg-indigo-600 text-white' 
                      : 'bg-gray-850 text-gray-400 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] flex items-center gap-1.5">
              <FiAlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Generated Text Area */}
          {generatedText && (
            <div className="space-y-2">
              <div className="p-3 bg-gray-950/40 border border-gray-850 rounded-xl max-h-32 overflow-y-auto text-[10px] text-gray-300 leading-relaxed whitespace-pre-line text-left">
                {generatedText}
              </div>
              <button
                type="button"
                onClick={handleInsert}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
              >
                <FiCheck className="w-3.5 h-3.5" /> Use Suggestion
              </button>
            </div>
          )}

          {/* Generate trigger */}
          {!generatedText && (
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="w-full py-2 bg-gray-800 hover:bg-gray-750 text-indigo-400 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors border border-gray-700 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <FiLoader className="w-3.5 h-3.5 animate-spin" /> Generating...
                </>
              ) : (
                <>
                  <FiZap /> Generate Draft
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default WritingAssistant;
