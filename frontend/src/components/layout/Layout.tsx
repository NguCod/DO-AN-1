import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { ChatInterface } from '../chat/ChatInterface';
import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Logo } from '../common/Logo';
import { ShopReviewsSection } from '../common/CustomerReviews';
import { ScrollToTop } from '../common/ScrollToTop';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const [chatOpen, setChatOpen] = useState(false);
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isHomepage = location.pathname === '/';

  return (
    <div className="min-h-screen bg-midnight-900 text-white font-body flex flex-col">
      {!isAdminRoute && <Header onChatToggle={() => setChatOpen(!chatOpen)} />}

      <main className="flex-1">
        {!isAdminRoute && <ScrollToTop />}
        {children}
      </main>

      {!isAdminRoute && (
        <>
          {/* Shop Reviews Section - Only on Homepage */}
          {isHomepage && <ShopReviewsSection />}

          {/* Footer */}
          <footer className="bg-midnight-950/80 border-t border-zinc-800/50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
                {/* Brand */}
                <div className="lg:col-span-1">
                  <Link to="/" className="mb-4" aria-label="Ace Badminton - Trang chủ">
                    <Logo variant="full" size="md" />
                  </Link>
                  <p className="text-zinc-400 text-sm leading-relaxed mt-4">
                    Chuyên cung cấp vợt cầu lông chính hãng Yonex, Victor, Lining. Tư vấn AI miễn phí, giao hàng 24h toàn quốc.
                  </p>
                </div>

                {/* Quick Links */}
                <nav aria-label="Liên kết nhanh">
                  <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-4">Liên kết nhanh</h4>
                  <ul className="space-y-2">
                    <li><Link to="/products" className="text-zinc-400 hover:text-clay-400 transition-colors text-sm">Tất cả sản phẩm</Link></li>
                    <li><Link to="/vot" className="text-zinc-400 hover:text-clay-400 transition-colors text-sm">Vợt cầu lông</Link></li>
                    <li><Link to="/qua" className="text-zinc-400 hover:text-clay-400 transition-colors text-sm">Quả cầu lông</Link></li>
                    <li><Link to="/cart" className="text-zinc-400 hover:text-clay-400 transition-colors text-sm">Giỏ hàng</Link></li>
                  </ul>
                </nav>

                {/* Support */}
                <nav aria-label="Hỗ trợ">
                  <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-4">Hỗ trợ</h4>
                  <ul className="space-y-2">
                    <li><a href="#faq" className="text-zinc-400 hover:text-clay-400 transition-colors text-sm">Câu hỏi thường gặp</a></li>
                    <li><a href="#shipping" className="text-zinc-400 hover:text-clay-400 transition-colors text-sm">Chính sách giao hàng</a></li>
                    <li><a href="#returns" className="text-zinc-400 hover:text-clay-400 transition-colors text-sm">Đổi trả & Bảo hành</a></li>
                    <li><a href="#contact" className="text-zinc-400 hover:text-clay-400 transition-colors text-sm">Liên hệ</a></li>
                  </ul>
                </nav>

                {/* Contact */}
                <div>
                  <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-4">Liên hệ</h4>
                  <ul className="space-y-2 text-sm text-zinc-400">
                    <li className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-clay-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span>Hà Nội, Việt Nam</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-clay-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <span>support@acebadminton.vn</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-clay-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      <span>1900-123-456</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Bottom bar */}
              <div className="pt-8 border-t border-zinc-800/50 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-zinc-500 text-sm">
                  © 2025 Ace Badminton. Mọi quyền được bảo lưu.
                </p>
                <div className="flex items-center gap-6">
                  <a href="#" className="text-zinc-500 hover:text-clay-400 transition-colors" aria-label="Facebook">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  </a>
                  <a href="#" className="text-zinc-500 hover:text-clay-400 transition-colors" aria-label="Instagram">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-.127-1.283-.14-1.692-.14-4.948 0-3.259.013-3.667.072-4.947C15.668.014 15.26 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                    </svg>
                  </a>
                  <a href="#" className="text-zinc-500 hover:text-clay-400 transition-colors" aria-label="YouTube">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505a3.017 3.017 0 0 0-2.122 2.136C.505 9.362.505 12 .505 12s0 2.638.505 3.448a3.015 3.015 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C23.495 14.638 23.495 12 23.495 12s0-2.637-.505-3.448zm-9.87 5.079v-4.82l4.154 2.41-4.154 2.41z" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </footer>

          {/* Chat FAB & Interface */}
          <div className="fixed bottom-6 right-6 z-50">
            <button
              onClick={() => setChatOpen(!chatOpen)}
              className="w-14 h-14 rounded-2xl bg-gradient-to-br from-clay-500 to-clay-600 text-white flex items-center justify-center shadow-xl shadow-clay-500/30 hover:shadow-clay-500/50 hover:scale-105 transition-all duration-300"
              aria-label={chatOpen ? 'Đóng trò chuyện AI' : 'Mở trò chuyện AI'}
              aria-expanded={chatOpen}
            >
              <MessageCircle className="w-7 h-7" />
            </button>

            <ChatInterface isOpen={chatOpen} onClose={() => setChatOpen(false)} />
          </div>
        </>
      )}
    </div>
  );
}