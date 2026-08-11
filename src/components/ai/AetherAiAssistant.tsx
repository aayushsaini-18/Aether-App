import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Send,
  X,
  Bot,
  User,
  Trash2,
  CloudSun,
  RefreshCw,
} from 'lucide-react';
import { useWeatherContext } from '../../context/WeatherContext';
import { queryAetherAiStream } from '../../services/aiService';
import { buildWeatherContextPayload } from '../../utils/aiContext';
import { AetherLogo } from '../common/AetherLogo';
import { WeatherData } from '../../types/weather';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
  isError?: boolean;
}

interface AetherAiAssistantProps {
  weatherData?: WeatherData | null;
  weatherLoading?: boolean;
}

const QUICK_PROMPTS = [
  'What should I wear today?',
  'Is it going to rain soon?',
  'Best time for outdoor activities?',
  'Summarize today\'s weather',
];

const renderFormattedText = (text: string) => {
  if (!text) return null;
  const lines = text.split('\n');
  return lines.map((line, i) => {
    // Process bold text **text**
    const parts = line.split(/(\*\*.*?\*\*)/g);
    const lineContent = parts.map((part, j) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={j} className="font-bold text-sky-200">{part.slice(2, -2)}</strong>;
      }
      return part;
    });

    if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      return (
        <li key={i} className="ml-3.5 list-disc my-0.5 text-slate-100">
          {lineContent}
        </li>
      );
    }

    if (!line.trim()) {
      return <div key={i} className="h-1" />;
    }

    return <p key={i} className="my-0.5">{lineContent}</p>;
  });
};

export const AetherAiAssistant: React.FC<AetherAiAssistantProps> = ({ weatherData, weatherLoading }) => {
  const { unit, selectedLocation } = useWeatherContext();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome-1',
      sender: 'ai',
      text: "Hi! I'm AETHER AI, your atmospheric intelligence assistant. Ask me anything about the weather, forecasts, clothing recommendations, or current conditions for " + selectedLocation.name + ".",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUserScrolledUp, setIsUserScrolledUp] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Auto-scroll to bottom on new content if user hasn't manually scrolled up
  useEffect(() => {
    if (isOpen && !isUserScrolledUp) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen, isUserScrolledUp]);

  // Handle manual scrolling detection
  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 70;
    setIsUserScrolledUp(!isNearBottom);
  };

  // Listen for external open trigger (e.g. from mobile header menu)
  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-aether-ai', handleOpen);
    return () => window.removeEventListener('open-aether-ai', handleOpen);
  }, []);

  // Prevent body scrolling when AI chat modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
    }
  }, [isOpen]);

  // Cleanup active requests on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleSendMessage = async (textToSend?: string) => {
    const messageText = (textToSend || input).trim();
    if (!messageText || isLoading) return;

    // Cancel any previous in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Timeout safety after 25 seconds
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 25000);

    const userMsgId = `user-${Date.now()}`;
    const aiMsgId = `ai-${Date.now()}`;

    const userMsg: Message = {
      id: userMsgId,
      sender: 'user',
      text: messageText,
      timestamp: new Date(),
    };

    const aiPlaceholderMsg: Message = {
      id: aiMsgId,
      sender: 'ai',
      text: '',
      timestamp: new Date(),
    };

    // Prepare previous history for multi-turn context (last 8 messages)
    const historyPayload = messages
      .filter((m) => !m.isError && !m.id.startsWith('welcome-') && m.text.trim())
      .slice(-8)
      .map((m) => ({
        role: m.sender === 'user' ? ('user' as const) : ('model' as const),
        parts: [{ text: m.text }],
      }));

    // Render user message and AI placeholder immediately
    setMessages((prev) => [...prev, userMsg, aiPlaceholderMsg]);
    if (!textToSend) setInput('');
    setIsLoading(true);
    setIsUserScrolledUp(false); // Reset auto-scroll on new user action

    try {
      const contextPayload = buildWeatherContextPayload(
        weatherData,
        unit,
        selectedLocation.name,
        weatherLoading
      );

      await queryAetherAiStream(
        messageText,
        contextPayload,
        historyPayload,
        (chunkText) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === aiMsgId ? { ...m, text: m.text + chunkText } : m))
          );
        },
        controller.signal
      );
    } catch (err: any) {
      console.error('AETHER AI Chat Error:', err);
      if (err?.message !== 'Request was cancelled.') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  isError: true,
                  text: m.text || "Sorry, AETHER AI couldn't respond right now. Please try again.",
                }
              : m
          )
        );
      }
    } finally {
      clearTimeout(timeoutId);
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearHistory = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsLoading(false);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'ai',
        text: "Conversation cleared. How can I assist you with " + selectedLocation.name + "'s weather today?",
        timestamp: new Date(),
      },
    ]);
  };

  const handleClose = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsLoading(false);
    setIsOpen(false);
  };

  return (
    <>
      {/* 1. FLOATING AI TRIGGER BUTTON (BOTTOM-RIGHT) */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[95] group flex items-center gap-2">
        {/* Hover Tooltip (Desktop) */}
        <div className="hidden sm:group-hover:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#080e1e]/90 border border-sky-400/40 text-sky-200 text-xs font-semibold backdrop-blur-md shadow-lg shadow-black/50 transition-all duration-300 animate-fadeIn">
          <Sparkles className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
          <span>Ask AETHER AI</span>
        </div>

        {/* Trigger Button */}
        <button
          id="aether-ai-trigger-btn"
          onClick={() => (isOpen ? handleClose() : setIsOpen(true))}
          className={`relative p-3.5 sm:p-4 rounded-full border transition-all duration-300 cursor-pointer shadow-xl flex items-center justify-center ${
            isOpen
              ? 'bg-sky-500 text-white border-sky-300 shadow-sky-500/40 scale-105'
              : 'bg-gradient-to-tr from-[#0b152e] via-[#0e1d42] to-[#122b60] border-sky-400/40 text-sky-300 hover:text-white hover:border-sky-300 shadow-sky-500/25 hover:shadow-sky-500/40 hover:scale-105'
          }`}
          aria-label="Open AETHER AI Assistant"
          title="Open AETHER AI Assistant"
        >
          {/* Subtle Ambient Pulse Ring */}
          {!isOpen && (
            <span className="absolute -inset-1 rounded-full bg-sky-400/20 animate-ping pointer-events-none opacity-75" />
          )}

          {isOpen ? (
            <X className="w-6 h-6 text-white relative z-10" />
          ) : (
            <div className="relative z-10 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-sky-400 animate-pulse" />
            </div>
          )}
        </button>
      </div>

      {/* 2. CHAT MODAL & FULL-VIEWPORT BACKDROP OVERLAY */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Full-viewport backdrop overlay with dark dimming & heavy backdrop blur */}
            <motion.div
              key="ai-chat-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={handleClose}
              className="fixed inset-0 w-screen h-[100dvh] z-[80] bg-[#020712]/75 backdrop-blur-xl cursor-pointer"
              style={{
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: '100vw',
                height: '100dvh',
              }}
            />

            {/* Sharp Glass Chat Panel */}
            <motion.div
              id="aether-ai-chat-panel"
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-x-3 bottom-16 sm:inset-auto sm:bottom-24 sm:right-6 z-[90] w-auto sm:w-[420px] h-[calc(100dvh-90px)] sm:h-[580px] max-h-[85dvh] bg-[#070d1e]/98 border border-sky-400/35 backdrop-blur-3xl shadow-2xl shadow-black/90 rounded-2xl sm:rounded-3xl flex flex-col overflow-hidden text-white"
            >
              {/* Header */}
              <div className="px-4 py-3.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <AetherLogo size="sm" showText={false} showTagline={false} />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold tracking-wide text-white">AETHER AI</h3>
                      <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Live Context
                      </span>
                    </div>
                    <p className="text-[10px] text-sky-300/80 font-semibold tracking-wider uppercase">Weather • Time • Intelligence</p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={handleClearHistory}
                    className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    title="Clear chat history"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleClose}
                    className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    title="Close assistant"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Conversation Area */}
              <div
                ref={chatContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin scrollbar-thumb-white/10"
              >
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.sender === 'ai' && (
                      <div className="w-7 h-7 rounded-full bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-4 h-4 text-sky-400" />
                      </div>
                    )}

                    <div
                      className={`p-3 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                        msg.sender === 'user'
                          ? 'bg-gradient-to-r from-sky-600/90 to-blue-600/90 text-white rounded-br-xs shadow-md shadow-sky-950/40 max-w-[85%]'
                          : msg.isError
                          ? 'bg-rose-500/15 border border-rose-500/30 text-rose-200 rounded-bl-xs max-w-[88%]'
                          : 'bg-white/[0.06] border border-white/10 text-slate-100 rounded-bl-xs max-w-[88%] backdrop-blur-md'
                      }`}
                    >
                      {msg.sender === 'ai' && !msg.text && isLoading ? (
                        <div className="flex items-center gap-2 py-0.5 text-sky-300">
                          <span className="w-2 h-2 rounded-full bg-sky-400 animate-bounce [animation-delay:-0.3s]" />
                          <span className="w-2 h-2 rounded-full bg-sky-400 animate-bounce [animation-delay:-0.15s]" />
                          <span className="w-2 h-2 rounded-full bg-sky-400 animate-bounce" />
                          <span className="text-xs text-sky-300/80 ml-1 font-medium">Analyzing weather data...</span>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap">{renderFormattedText(msg.text)}</div>
                      )}

                      <span className="block mt-1 text-[10px] opacity-40 text-right">
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {msg.sender === 'user' && (
                      <div className="w-7 h-7 rounded-full bg-blue-500/20 border border-blue-400/40 flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-4 h-4 text-blue-300" />
                      </div>
                    )}
                  </div>
                ))}

                <div ref={messagesEndRef} />
              </div>

              {/* Quick Prompt Chips */}
              {messages.length <= 2 && !isLoading && (
                <div className="px-3 py-2 border-t border-white/5 bg-black/20 flex flex-wrap gap-1.5 shrink-0">
                  {QUICK_PROMPTS.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(prompt)}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/30 text-sky-300 hover:text-white transition-all cursor-pointer truncate max-w-full"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {/* Input Form */}
              <div className="p-3 pb-[calc(12px+env(safe-area-inset-bottom))] border-t border-white/10 bg-white/[0.02] shrink-0">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="flex items-center gap-2 bg-white/5 border border-white/10 focus-within:border-sky-400/60 rounded-xl px-3 py-1.5 transition-colors"
                >
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isLoading}
                    placeholder={`Ask about ${selectedLocation.name}'s weather...`}
                    rows={1}
                    className="flex-1 bg-transparent border-none outline-none text-xs sm:text-sm text-white placeholder-white/40 resize-none max-h-20 py-1 scrollbar-none disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    className="p-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 disabled:hover:bg-sky-500 text-white transition-all cursor-pointer shrink-0"
                    title="Send message"
                  >
                    {isLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>
                </form>
                <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-white/40">
                  <span>Press Enter to send, Shift+Enter for new line</span>
                  <span className="flex items-center gap-1">
                    <CloudSun className="w-3 h-3 text-sky-400" />
                    <span>{selectedLocation.name}</span>
                  </span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

