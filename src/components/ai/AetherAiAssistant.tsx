import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, X, Trash2, RefreshCw } from 'lucide-react';
import { useWeatherContext } from '../../context/WeatherContext';
import { queryAetherAiStream } from '../../services/aiService';
import { buildWeatherContextPayload } from '../../utils/aiContext';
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
  "Summarize today's weather",
];

const renderFormattedText = (text: string) => {
  if (!text) return null;
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    const lineContent = parts.map((part, j) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={j} className="font-semibold text-inherit">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });

    if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      return (
        <li key={i} className="ml-4 list-disc my-0.5">
          {lineContent}
        </li>
      );
    }

    if (!line.trim()) {
      return <div key={i} className="h-1.5" />;
    }

    return (
      <p key={i} className="my-0.5">
        {lineContent}
      </p>
    );
  });
};

export const AetherAiAssistant: React.FC<AetherAiAssistantProps> = ({
  weatherData,
  weatherLoading,
}) => {
  const { unit, selectedLocation } = useWeatherContext();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome-1',
      sender: 'ai',
      text: `Atmospheric intelligence ready for ${selectedLocation.name}. Ask about forecasts, clothing, or outdoor conditions.`,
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

  useEffect(() => {
    if (isOpen && !isUserScrolledUp) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen, isUserScrolledUp]);

  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 70;
    setIsUserScrolledUp(!isNearBottom);
  };

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-aether-ai', handleOpen);
    return () => window.removeEventListener('open-aether-ai', handleOpen);
  }, []);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome-1') {
        return [
          {
            ...prev[0],
            text: `Atmospheric intelligence ready for ${selectedLocation.name}. Ask about forecasts, clothing, or outdoor conditions.`,
          },
        ];
      }
      return prev;
    });
  }, [selectedLocation.name]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => inputRef.current?.focus(), 150);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        const controller = abortControllerRef.current;
        abortControllerRef.current = null;
        controller.abort();
      }
    };
  }, []);

  const handleSendMessage = async (textToSend?: string) => {
    const messageText = (textToSend || input).trim();
    if (!messageText || isLoading) return;

    if (abortControllerRef.current) {
      const prevController = abortControllerRef.current;
      abortControllerRef.current = null;
      prevController.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    let didTimeout = false;

    const timeoutId = setTimeout(() => {
      didTimeout = true;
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

    const historyPayload = messages
      .filter((m) => !m.isError && !m.id.startsWith('welcome-') && m.text.trim())
      .slice(-8)
      .map((m) => ({
        role: m.sender === 'user' ? ('user' as const) : ('model' as const),
        parts: [{ text: m.text }],
      }));

    setMessages((prev) => [...prev, userMsg, aiPlaceholderMsg]);
    if (!textToSend) setInput('');
    setIsLoading(true);
    setIsUserScrolledUp(false);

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
      const isAborted =
        err?.name === 'AbortError' ||
        err?.message === 'Request was cancelled.' ||
        controller.signal.aborted;

      if (isAborted && !didTimeout) {
        setMessages((prev) =>
          prev.filter((m) => !(m.id === aiMsgId && !m.text.trim()))
        );
      } else if (didTimeout) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  isError: true,
                  text: m.text || 'AETHER AI took too long to respond. Please try again.',
                }
              : m
          )
        );
      } else {
        console.error('AETHER AI Chat Error:', err);
        const serverMsg =
          typeof err?.message === 'string' &&
          err.message.trim().length > 0 &&
          !err.message.toLowerCase().includes('failed to fetch')
            ? err.message.trim()
            : "Sorry, AETHER AI couldn't respond right now. Please try again.";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  isError: true,
                  text: m.text || serverMsg,
                }
              : m
          )
        );
      }
    } finally {
      clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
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
      const controller = abortControllerRef.current;
      abortControllerRef.current = null;
      controller.abort();
    }
    setIsLoading(false);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'ai',
        text: `Conversation cleared. How can I assist you with ${selectedLocation.name}'s weather today?`,
        timestamp: new Date(),
      },
    ]);
  };

  const handleClose = () => {
    if (abortControllerRef.current) {
      const controller = abortControllerRef.current;
      abortControllerRef.current = null;
      controller.abort();
    }
    setIsLoading(false);
    setIsOpen(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="ai-chat-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={handleClose}
            className="fixed inset-0 z-[80] bg-[#1A1A1A]/45 backdrop-blur-xs cursor-pointer"
          />

          <motion.div
            id="aether-ai-chat-panel"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-3 bottom-4 sm:inset-auto sm:bottom-20 sm:right-8 z-[90] w-auto sm:w-[440px] h-[calc(100dvh-90px)] sm:h-[580px] max-h-[85dvh] bg-[#081529]/92 backdrop-blur-2xl border border-white/18 shadow-2xl rounded-2xl flex flex-col overflow-hidden text-white"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/12 flex items-center justify-between shrink-0">
              <div>
                <span className="weather-mono-label block">Atmospheric Assistant</span>
                <h3 className="font-display text-2xl font-semibold text-white leading-tight">
                  AETHER AI · {selectedLocation.name}
                </h3>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="p-2 text-white/55 hover:text-white transition-colors cursor-pointer"
                  title="Clear chat history"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="p-2 text-white/55 hover:text-white transition-colors cursor-pointer"
                  title="Close assistant"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Conversation */}
            <div
              ref={chatContainerRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto p-5 space-y-4"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/50 mb-1">
                    {msg.sender === 'user' ? 'You' : 'Aether AI'} ·{' '}
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>

                  <div
                    className={`p-3.5 text-sm leading-relaxed rounded-xl max-w-[88%] ${
                      msg.sender === 'user'
                        ? 'bg-[#F2B866] text-[#071120] font-medium'
                        : msg.isError
                        ? 'bg-rose-950/60 border border-rose-400/40 text-white'
                        : 'bg-white/10 border border-white/14 text-white/95'
                    }`}
                  >
                    {msg.sender === 'ai' && !msg.text && isLoading ? (
                      <div className="flex items-center gap-2 font-mono text-xs text-[#F2B866]">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Analyzing conditions...</span>
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap">{renderFormattedText(msg.text)}</div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompts */}
            {messages.length <= 2 && !isLoading && (
              <div className="px-5 py-2.5 border-t border-white/12 flex flex-wrap gap-2.5 shrink-0 bg-white/[0.04]">
                {QUICK_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(prompt)}
                    className="font-mono text-[10px] text-white/75 hover:text-[#F2B866] underline underline-offset-4 decoration-white/25 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="p-4 border-t border-white/12 bg-[#06101F]/70 shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2 border-b border-white/25 focus-within:border-[#F2B866] pb-1.5"
              >
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isLoading}
                  placeholder={`Ask about ${selectedLocation.name}...`}
                  rows={1}
                  className="flex-1 bg-transparent border-none outline-none text-sm text-white placeholder:text-white/45 resize-none max-h-20 py-1 scrollbar-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="px-3.5 py-2 bg-[#F2B866] hover:bg-[#F7CA86] disabled:opacity-35 text-[#071120] rounded-lg transition-colors cursor-pointer shrink-0"
                  title="Send message"
                >
                  {isLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                </button>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
