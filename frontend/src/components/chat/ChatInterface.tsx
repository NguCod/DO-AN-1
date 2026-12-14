import { useState, useRef, useEffect } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { sendChatMessage, type ChatProductCard } from '../../services/api';
import { Link } from 'react-router-dom';
import { X, Send, Loader2 } from 'lucide-react';
import { AceBadmintonSymbol } from '../common/Logo';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  products?: ChatProductCard[];
}

interface ChatInterfaceProps {
  onClose?: () => void;
  isOpen?: boolean;
}

const SUGGESTED_QUESTIONS = [
  'Tìm vợt cầu lông dưới 2 triệu',
  'Tôi thích chơi phòng thủ, đề xuất vợt nào?',
  'So sánh Victor Thruster F và Lining Tectonic',
  'Có vợt nào phù hợp cho người mới không?',
];

// Minimal markdown for LLM replies: **bold** plus bullet/numbered lines.
// No dependency — Gemini emits these markers but the chat bubble shows them raw.
function renderInline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  if (parts.length <= 1) return text;
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-1">
      {text.split('\n').map((raw, i) => {
        const line = raw;
        if (line.trim() === '') return null;
        const bullet = line.match(/^\s*[-*]\s+(.*)$/);
        if (bullet) {
          return (
            <div key={i} className="flex gap-1.5 pl-2">
              <span className="text-clay-400 shrink-0">•</span>
              <span>{renderInline(bullet[1])}</span>
            </div>
          );
        }
        const num = line.match(/^\s*(\d+)\.\s+(.*)$/);
        if (num) {
          return (
            <div key={i} className="flex gap-1.5 pl-2">
              <span className="text-clay-400 shrink-0">{num[1]}.</span>
              <span>{renderInline(num[2])}</span>
            </div>
          );
        }
        return <div key={i}>{renderInline(line)}</div>;
      })}
    </div>
  );
}

// Compact product card for AI recommendations — always a real shop product
// (image, name, brand, actual price, link to the product detail page).
function ChatProductCard({ product }: { product: ChatProductCard }) {
  return (
    <Link
      to={`/product/${product.id}`}
      className="flex gap-3 p-2 rounded-xl bg-zinc-800/60 border border-zinc-700 hover:border-clay-500/60 hover:bg-zinc-800 transition-all group"
    >
      <div className="w-14 h-14 shrink-0 rounded-lg overflow-hidden bg-zinc-700/50 flex items-center justify-center">
        {product.imageUrl && (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        )}
      </div>
      <div className="flex-1 min-w-0">
        {product.brand && (
          <p className="text-[10px] uppercase tracking-wide text-clay-400">{product.brand}</p>
        )}
        <p className="text-xs font-semibold text-white truncate group-hover:text-clay-400 transition-colors">
          {product.name}
        </p>
        <p className="text-xs text-zinc-300 font-medium mt-0.5">{product.price}</p>
        <span className="text-[10px] text-zinc-500">Xem chi tiết →</span>
      </div>
    </Link>
  );
}

export function ChatInterface({ onClose, isOpen = true }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevMsgCount = useRef(0);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll when messages change
  // Auto-scroll on new message
  useEffect(() => {
    if (messages.length !== prevMsgCount.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      prevMsgCount.current = messages.length;
    }
  }, [messages.length]);

  const buildHistory = () =>
    messages.map((m) => ({ role: m.role, content: m.content }));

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
    } catch {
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
      className="fixed bottom-6 right-6 z-50 w-full max-w-sm md:max-w-md lg:max-w-lg h-[600px] max-h-[80vh] flex flex-col bg-midnight-900 border border-zinc-800 rounded-2xl shadow-2xl shadow-clay-500/5 overflow-hidden animate-slide-up"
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
            className={`flex flex-col ${message.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                message.role === 'user'
                  ? 'bg-clay-500 text-white rounded-br-md'
                  : 'bg-zinc-800/80 text-white border border-zinc-700 rounded-bl-md'
              }`}
            >
              {message.role === 'assistant' ? (
                <div className="text-sm leading-relaxed break-words">
                  <Markdown text={message.content} />
                </div>
              ) : (
                <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>
              )}
              <p className={`text-[10px] mt-1.5 ${message.role === 'user' ? 'text-clay-100/70' : 'text-zinc-500'}`}>
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            {message.role === 'assistant' && message.products && message.products.length > 0 && (
              <div className="w-full mt-2">
                <p className="text-[11px] font-medium text-zinc-400 mb-1.5">🏸 Sản phẩm gợi ý từ cửa hàng:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {message.products.map((p) => (
                    <ChatProductCard key={p.id} product={p} />
                  ))}
                </div>
              </div>
            )}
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