import React, { useState, useEffect, useRef } from 'react';
import { 
    FiMessageSquare, FiX, FiSend, FiZap, FiLoader, 
    FiSquare, FiCopy, FiCheck, FiRotateCw, FiAlertCircle 
} from 'react-icons/fi';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const AIChatbox = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        {
            id: 'welcome',
            sender: 'assistant',
            text: 'Hello! I am your official InfluencerHub AI Assistant. How can I help you with campaigns, Rupee (₹) payments, creator discovery, or escrow terms today?'
        }
    ]);
    const [inputVal, setInputVal] = useState('');
    const [loading, setLoading] = useState(false);
    const [isStreaming, setIsStreaming] = useState(false);
    const [copiedId, setCopiedId] = useState(null);

    const messagesEndRef = useRef(null);
    const abortControllerRef = useRef(null);

    const quickPrompts = [
        'How do I deposit money?',
        'Explain the escrow service',
        'How do I search for creators?',
        'Milestone releases in ₹'
    ];

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (isOpen) {
            scrollToBottom();
        }
    }, [messages, isOpen, isStreaming]);

    const handleSendMessage = async (textToSend, isRetry = false) => {
        const text = textToSend || inputVal.trim();
        if (!text || loading) return;

        let currentMessages = [...messages];
        if (!isRetry) {
            currentMessages.push({ id: `user_${Date.now()}`, sender: 'user', text });
            setMessages(currentMessages);
            setInputVal('');
        }

        setLoading(true);
        setIsStreaming(false);

        // Add assistant placeholder message
        const assistantMsgId = `assistant_${Date.now()}`;
        setMessages(prev => [
            ...prev,
            { id: assistantMsgId, sender: 'assistant', text: '', isStreaming: true }
        ]);

        const controller = new AbortController();
        abortControllerRef.current = controller;

        try {
            const token = localStorage.getItem('access_token');
            const formattedHistory = currentMessages.map(m => ({
                sender: m.sender,
                text: m.text
            }));

            const response = await fetch(`${API_BASE_URL}/ai/chat/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify({
                    history: formattedHistory.slice(0, -1),
                    message: text,
                    stream: true
                }),
                signal: controller.signal
            });

            if (!response.ok) {
                throw new Error(`HTTP Error ${response.status}`);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let accumulatedText = '';
            setIsStreaming(true);

            while (true) {
                const { value, done } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                accumulatedText += chunk;

                setMessages(prev => {
                    return prev.map(msg => {
                        if (msg.id === assistantMsgId) {
                            return { ...msg, text: accumulatedText, isStreaming: true };
                        }
                        return msg;
                    });
                });
            }

            // Finalize message streaming status
            setMessages(prev => {
                return prev.map(msg => {
                    if (msg.id === assistantMsgId) {
                        return { 
                            ...msg, 
                            text: accumulatedText || "Response received.", 
                            isStreaming: false 
                        };
                    }
                    return msg;
                });
            });
        } catch (error) {
            if (error.name === 'AbortError') {
                console.log('Generation cancelled by user.');
                setMessages(prev => {
                    return prev.map(msg => {
                        if (msg.id === assistantMsgId) {
                            return { 
                                ...msg, 
                                text: (msg.text ? msg.text + " " : "") + "*(Generation stopped by user)*", 
                                isStreaming: false 
                            };
                        }
                        return msg;
                    });
                });
            } else {
                console.error('AI chat error:', error);
                setMessages(prev => {
                    return prev.map(msg => {
                        if (msg.id === assistantMsgId) {
                            return { 
                                ...msg, 
                                text: "I am having trouble responding right now — please try again in a moment.", 
                                isStreaming: false, 
                                isError: true 
                            };
                        }
                        return msg;
                    });
                });
            }
        } finally {
            setLoading(false);
            setIsStreaming(false);
            abortControllerRef.current = null;
        }
    };

    const handleStopGeneration = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
    };

    const handleCopyResponse = (msgId, text) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopiedId(msgId);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const handleRegenerateLast = () => {
        // Find last user message
        const lastUserMsg = [...messages].reverse().find(m => m.sender === 'user');
        if (lastUserMsg && !loading) {
            // Remove last assistant response if it exists
            setMessages(prev => {
                if (prev.length > 0 && prev[prev.length - 1].sender === 'assistant') {
                    return prev.slice(0, -1);
                }
                return prev;
            });
            handleSendMessage(lastUserMsg.text, true);
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-50 font-sans select-none">
            {/* Floating Toggle Action Button */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="w-14 h-14 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-[0_8px_30px_rgb(99,102,241,0.4)] flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 group relative"
                    title="Open AI Assistant"
                >
                    <FiZap className="w-6 h-6 animate-pulse" />
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border border-gray-950 flex items-center justify-center">
                        <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping absolute"></span>
                        <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                    </span>
                </button>
            )}

            {/* Expanded Chatbox Window */}
            {isOpen && (
                <div className="w-[360px] h-[520px] rounded-3xl bg-gray-900/90 border border-gray-800/90 shadow-2xl backdrop-blur-xl flex flex-col overflow-hidden animate-scale-up">
                    {/* Window Header */}
                    <div className="p-4 bg-gradient-to-r from-indigo-950/40 via-purple-950/20 to-gray-905 flex items-center justify-between border-b border-gray-800/80">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-indigo-600/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400">
                                <FiZap className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="text-xs font-bold text-gray-200">InfluencerHub AI Chatbox</h4>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                    <span className="text-[10px] text-gray-500 font-semibold tracking-wide uppercase">AI Support Assistant</span>
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="p-1 px-1.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800/60 transition-colors"
                        >
                            <FiX className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Conversation History Pane */}
                    <div className="flex-1 p-4 overflow-y-auto space-y-3.5 custom-scrollbar bg-gray-950/20">
                        {messages.map((m) => {
                            const isAssistant = m.sender === 'assistant';
                            const isCopied = copiedId === m.id;
                            const isCurrentlyTyping = m.isStreaming && !m.text;

                            return (
                                <div key={m.id} className={`flex flex-col ${isAssistant ? 'items-start' : 'items-end'}`}>
                                    <div
                                        className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-[11px] leading-relaxed whitespace-pre-line relative group ${
                                            isAssistant
                                                ? m.isError
                                                    ? 'bg-red-500/10 border border-red-500/20 text-red-300 rounded-tl-none font-medium'
                                                    : 'bg-gray-800/70 border border-gray-700/40 text-gray-200 rounded-tl-none font-medium'
                                                : 'bg-indigo-600 text-white rounded-tr-none font-semibold shadow-md shadow-indigo-600/10'
                                        }`}
                                    >
                                        {/* Typing Animated Dots when waiting for first token */}
                                        {isCurrentlyTyping ? (
                                            <div className="flex items-center gap-1.5 py-1 text-indigo-400">
                                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce"></span>
                                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.2s]"></span>
                                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.4s]"></span>
                                                <span className="text-[10px] text-gray-400 ml-1 font-normal">AI is thinking...</span>
                                            </div>
                                        ) : (
                                            <>
                                                {m.text}
                                                {m.isStreaming && (
                                                    <span className="inline-block w-1.5 h-3 ml-1 bg-indigo-400 animate-pulse align-middle"></span>
                                                )}
                                            </>
                                        )}

                                        {/* Action Bar (Copy & Regenerate for Assistant Messages) */}
                                        {isAssistant && !m.isStreaming && m.text && (
                                            <div className="flex items-center gap-2 mt-1.5 pt-1 border-t border-gray-700/30 text-[9px] text-gray-400">
                                                <button
                                                    onClick={() => handleCopyResponse(m.id, m.text)}
                                                    className="flex items-center gap-1 hover:text-indigo-400 transition-colors"
                                                    title="Copy response"
                                                >
                                                    {isCopied ? <FiCheck className="text-emerald-400" /> : <FiCopy />}
                                                    <span>{isCopied ? 'Copied' : 'Copy'}</span>
                                                </button>

                                                <button
                                                    onClick={handleRegenerateLast}
                                                    disabled={loading}
                                                    className="flex items-center gap-1 hover:text-indigo-400 transition-colors disabled:opacity-50"
                                                    title="Regenerate response"
                                                >
                                                    <FiRotateCw />
                                                    <span>Regenerate</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Quick Suggestion Chips */}
                    {messages.length === 1 && (
                        <div className="px-3 py-2 border-t border-gray-850 bg-gray-950/30 flex flex-wrap gap-1.5">
                            {quickPrompts.map((prompt, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => handleSendMessage(prompt)}
                                    className="px-2.5 py-1 rounded-full bg-gray-850 hover:bg-indigo-950/20 border border-gray-800 hover:border-indigo-505/20 text-gray-400 hover:text-indigo-400 text-[9px] font-bold transition-all"
                                >
                                    {prompt}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Message Input & Action Bar */}
                    <div className="p-3 border-t border-gray-850 bg-gray-950/40">
                        {loading && (
                            <div className="flex items-center justify-between pb-2 px-1">
                                <span className="text-[10px] text-indigo-400 font-semibold flex items-center gap-1.5">
                                    <FiLoader className="w-3 h-3 animate-spin" />
                                    <span>Generating response token by token...</span>
                                </span>
                                <button
                                    onClick={handleStopGeneration}
                                    className="px-2 py-0.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-[9px] font-bold flex items-center gap-1 hover:bg-red-500/20 transition-colors"
                                >
                                    <FiSquare className="w-2.5 h-2.5" /> Stop Generating
                                </button>
                            </div>
                        )}

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                handleSendMessage();
                            }}
                            className="flex items-center gap-2"
                        >
                            <input
                                type="text"
                                value={inputVal}
                                onChange={(e) => setInputVal(e.target.value)}
                                placeholder={loading ? "Generating response..." : "Ask a query about campaigns, payments..."}
                                disabled={loading}
                                className="flex-1 px-4 py-2.5 bg-gray-900 border border-gray-800 rounded-xl text-gray-250 placeholder-gray-600 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500/50 disabled:opacity-50"
                            />
                            <button
                                type="submit"
                                disabled={!inputVal.trim() || loading}
                                className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center transition-colors disabled:opacity-40 disabled:bg-gray-800 shrink-0 shadow-lg shadow-indigo-600/15"
                            >
                                <FiSend className="w-4 h-4" />
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AIChatbox;
