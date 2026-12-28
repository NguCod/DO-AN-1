import { useState, useRef, useEffect } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { sendChatMessage } from '../../services/api';
import type { ChatProduct } from '../../services/api';
import { X, Send, Loader2, Maximize2, Minimize2 } from 'lucide-react';
import { AceBadmintonSymbol } from '../common/Logo';
import { formatVND } from '../../lib/design';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  products?: ChatProduct[];
}

interface ChatInterfaceProps {
  onClose?: () => void;
  isOpen?: boolean;
}

type ChatMode = 'normal' | 'expanded' | 'fullscreen';

const SUGGESTED_QUESTIONS = [
  'Tìm vợt cầu lông màu bạc rẻ nhất',
  'Tư vấn vợt Lining cho người mới bắt đầu',
  'So sánh Yonex Astrox 99 và Victor Thruster F',
  'Có vợt nào phù hợp với lối đánh tấn công không?',
];

const MODE_CLASSES: Record<ChatMode, string> = {
  normal: 'fixed bottom-6 right-6 z-50 w-full max-w-sm md:max-w-md lg:max-w-lg h-[600px] max-h-[80vh] rounded-2xl shadow-2xl shadow-clay-500/5',
  expanded: 'fixed bottom-6 right-6 z-50 w-[95vw] md:w-[50vw] h-[85vh] md:h-[70vh] rounded-2xl shadow-2xl shadow-clay-500/5',
  fullscreen: 'fixed inset-0 z-50 w-full h-full rounded-none',
};

const MODE_TOOLTIPS: Record<ChatMode, string> = {
  normal: 'Mở rộng khung chat',
  expanded: 'Toàn màn hình',
  fullscreen: 'Thu nhỏ về chế độ trước',
};

export function ChatInterface({ onClose, isOpen = true }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [chatMode, setChatMode] = useState<ChatMode>('normal');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevMsgCount = useRef(0);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll when messages change (also on mode change so the latest message stays visible)
  useEffect(() => {
    if (messages.length !== prevMsgCount.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      prevMsgCount.current = messages.length;
    }
  }, [messages.length, chatMode]);

  const buildHistory = () =>
    messages.map((m) => ({ role: m.role, content: m.content }));

  // Cycle: normal → expanded → fullscreen → normal. State (messages) is component-level,
  // so switching modes never loses history or already-rendered product cards.
  const cycleChatMode = () =>
    setChatMode((m) => (m === 'normal' ? 'expanded' : m === 'expanded' ? 'fullscreen' : 'normal'));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: inputValue, timestamp: new Date() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputValue('');
    setShowSuggestions(false);
    setIsLoading(true);

    try {
      const reply = await sendChatMessage(userMessage.content, buildHistory());
      const botMessage: Message = {
        role: 'assistant',
        content: reply.message,
        products: reply.products,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      const errMsg: Message = {
        role: 'assistant',
        content: 'Xin lỗi, không thể kết nối tới máy chủ AI. Vui lòng thử lại sau.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestionClick = (q: string) => {
    setInputValue(q);
  };

  if (!isOpen) return null;

  return (
    <div
      ref={chatContainerRef}
      className={`flex flex-col bg-midnight-900 border border-zinc-800 overflow-hidden transition-all duration-300 ${MODE_CLASSES[chatMode]}`}
      role="dialog"
      aria-label="Trò chuyện AI tư vấn cầu lông"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-midnight-950/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <AceBadmintonSymbol className="w-9 h-9" />
          <div>
            <h3 className="font-display text-sm font-bold text-white">Trợ lý AI Ace Badminton</h3>
            <p className="text-[11px] text-zinc-400">Chuyên gia tư vấn vợt cầu lông</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={cycleChatMode}
            className="w-9 h-9 rounded-xl bg-zinc-800/50 border border-zinc-700 text-zinc-400 hover:text-white hover:border-clay-500/50 hover:bg-zinc-800 transition-all duration-200 flex items-center justify-center"
            title={MODE_TOOLTIPS[chatMode]}
            aria-label={MODE_TOOLTIPS[chatMode]}
          >
            {chatMode === 'fullscreen' ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-zinc-800/50 border border-zinc-700 text-zinc-400 hover:text-white hover:border-clay-500/50 hover:bg-zinc-800 transition-all duration-200 flex items-center justify-center"
              aria-label="Đóng trò chuyện"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ scrollBehavior: 'smooth' }}>
        {messages.length === 0 && !isLoading && showSuggestions && (
          <div className="text-center text-zinc-400 py-8">
            <p className="text-sm mb-4">Xin chào! Tôi là trợ lý tư vấn cầu lông của Ace Badminton.</p>
            <p className="text-xs text-zinc-500 mb-6">Cho tôi biết trình độ, lối chơi và ngân sách để tìm vợt phù hợp nhất nhé!</p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => handleSuggestionClick(q)}
                  className="px-3 py-1.5 rounded-full bg-zinc-800/50 border border-zinc-700 text-zinc-300 hover:border-clay-500 hover:text-white hover:bg-zinc-800 transition-all duration-200 text-xs whitespace-nowrap"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((message, idx) => (
          <div
            key={`${message.timestamp.getTime()}-${idx}`}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`w-full max-w-[85%] rounded-2xl px-4 py-3 ${
                message.role === 'user'
                  ? 'bg-clay-500 text-white rounded-br-md'
                  : 'bg-zinc-800/80 text-white border border-zinc-700 rounded-bl-md'
              }`}
            >
              <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>

              {/* Product cards — only when the backend returned validated products */}
              {message.role === 'assistant' && message.products && message.products.length > 0 && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {message.products.map((p: ChatProduct) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}`}
                      className="flex items-center gap-3 p-2 rounded-xl bg-zinc-900/70 border border-zinc-700 hover:border-clay-500/60 transition-all duration-200"
                      aria-label={`Xem chi tiết ${p.name}`}
                    >
                      <img
                        src={p.imageUrl || '/placeholder.svg'}
                        onError={(e) => ((e.target as HTMLImageElement).src = '/placeholder.svg')}
                        alt={p.name}
                        className="w-12 h-12 rounded-lg object-cover bg-zinc-800 flex-shrink-0"
                        loading="lazy"
                      />
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-clay-400 truncate">{p.brand}</p>
                        <p className="text-xs text-zinc-200 leading-snug line-clamp-2">{p.name}</p>
                        <p className="text-xs font-semibold text-clay-400">
                          {p.minPriceVnd != null &&
p.maxPriceVnd != null &&
p.minPriceVnd !== p.maxPriceVnd
  ? `${formatVND(p.minPriceVnd)} – ${formatVND(p.maxPriceVnd)}`
  : p.priceVnd != null
    ? formatVND(p.priceVnd)
    : p.price}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              <p className={`text-[10px] mt-1.5 ${message.role === 'user' ? 'text-clay-100/70' : 'text-zinc-500'}`}>
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-zinc-800/80 border border-zinc-700 rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex items-center gap-2 text-zinc-400">
                <div className="flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-clay-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-clay-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-clay-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-sm italic">AI đang tư vấn...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-zinc-800 bg-midnight-950/80 backdrop-blur-sm">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Nhập câu hỏi của bạn..."
            className="flex-1 px-4 py-3 bg-zinc-900/80 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:border-clay-500 focus:ring-2 focus:ring-clay-500/20 focus:outline-none transition-all duration-200 text-sm"
            aria-label="Tin nhắn của bạn"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !inputValue.trim()}
            className="w-11 h-11 rounded-xl bg-clay-500 text-white flex items-center justify-center hover:bg-clay-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            aria-label="Gửi tin nhắn"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
