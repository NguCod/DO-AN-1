import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, LogOut, Menu, X, ChevronDown, MessageCircle } from 'lucide-react';
import { useUser } from '../../context/UserContext';
import { useCart } from '../../context/CartContext';
import { Logo } from '../common/Logo';

interface HeaderProps {
  onChatToggle?: () => void;
}

export function Header({ onChatToggle }: HeaderProps) {
  const { user, isAuthenticated, logout } = useUser();
  const { cartItemCount } = useCart();
  const [searchQuery, setSearchQuery] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setShowMobileMenu(false);
    }
  };

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-midnight-900 border-b border-zinc-800/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-16 sm:h-18">
          {/* Logo */}
          <Link to="/" className="flex-shrink-0 flex items-center" aria-label="Ace Badminton - Trang chủ">
            <div className="hidden sm:block">
              <Logo variant="full" size="md" />
            </div>
            <div className="sm:hidden">
              <Logo variant="compact" size="md" showTagline={false} />
            </div>
          </Link>

          {/* Search - Desktop */}
          <div className="hidden lg:block flex-1 max-w-xl">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 w-5 h-5" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm vợt, cầu, thương hiệu..."
                className="w-full pl-12 pr-4 py-2.5 bg-zinc-900/80 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:border-clay-400 focus:ring-2 focus:ring-clay-400/20 focus:outline-none transition-all duration-200 text-sm"
                aria-label="Tìm kiếm sản phẩm"
              />
            </form>
          </div>

          {/* Actions */}
          <nav className="flex items-center gap-2 sm:gap-3" aria-label="Điều hướng chính">
            {/* Cart */}
            <Link
              to="/cart"
              className="relative p-2 sm:p-2.5 rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800/50 transition-all duration-200"
              aria-label={`Giỏ hàng${cartItemCount > 0 ? `, ${cartItemCount} sản phẩm` : ', trống'}`}
            >
              <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6" />
              {cartItemCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 bg-clay-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1.5">
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </span>
              )}
            </Link>

            {/* Chat Toggle Button */}
            {onChatToggle && (
              <button
                onClick={onChatToggle}
                className="lg:hidden p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800/50 transition-colors"
                aria-label="Mở trò chuyện AI"
              >
                <MessageCircle className="w-6 h-6" />
              </button>
            )}

            {/* User Menu / Auth */}
            <div className="relative" ref={userMenuRef}>
              {isAuthenticated ? (
                <>
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-900/80 border border-zinc-700 hover:border-clay-500/50 hover:bg-zinc-800 transition-all duration-200"
                    aria-expanded={showUserMenu}
                    aria-haspopup="true"
                    aria-label="Menu người dùng"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-clay-500 to-clay-600 flex items-center justify-center">
                      <span className="font-display text-sm text-white">
                        {user?.name?.charAt(0).toUpperCase() || 'U'}
                      </span>
                    </div>
                    <span className="hidden sm:block text-sm font-medium text-white truncate max-w-[120px]">
                      {user?.name}
                    </span>
                    <ChevronDown className="w-4 h-4 text-zinc-400 transition-transform" style={{ transform: showUserMenu ? 'rotate(180deg)' : 'rotate(0)' }} />
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-56 rounded-xl bg-zinc-900/95 backdrop-blur-xl border border-zinc-800 shadow-xl overflow-hidden animate-fade-in z-50">
                      <div className="px-4 py-3 border-b border-zinc-800">
                        <p className="font-medium text-white truncate">{user?.name}</p>
                        <p className="text-xs text-zinc-400 truncate">{user?.email}</p>
                      </div>
                      <Link
                        to="/orders"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-3 px-4 py-3 text-zinc-300 hover:text-white hover:bg-zinc-800/50 transition-colors"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4m0 0l-3 3m3-3l3 3m9-9V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4m0 0l3 3m-3-3l-3-3m15.732 7.732L12 18.896l-3.732-3.732M18 12a6 6 0 11-12 0 6 6 0 0112 0z" />
                        </svg>
                        Đơn hàng của tôi
                      </Link>
                      <button
                        onClick={() => { logout(); setShowUserMenu(false); navigate('/'); }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:text-red-300 hover:bg-zinc-800/50 transition-colors"
                      >
                        <LogOut className="w-5 h-5" />
                        Đăng xuất
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    to="/login"
                    className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-300 hover:text-white hover:bg-zinc-800/50 transition-all duration-200"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-bold uppercase tracking-wider text-white bg-clay-500 hover:bg-clay-400 shadow-lg shadow-clay-500/20 hover:shadow-clay-500/40 transition-all duration-300"
                  >
                    Đăng ký
                  </Link>
                </div>
              )}

              {/* Mobile menu button */}
              <button
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className="lg:hidden p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800/50 transition-colors"
                aria-expanded={showMobileMenu}
                aria-controls="mobile-menu"
                aria-label={showMobileMenu ? 'Đóng menu' : 'Mở menu'}
              >
                {showMobileMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </nav>
        </div>

        {/* Mobile Search & Menu */}
        <div
          id="mobile-menu"
          className={`lg:hidden overflow-hidden transition-all duration-300 ease-out ${showMobileMenu ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}
          role="navigation"
          aria-label="Menu di động"
        >
          <div className="py-4 space-y-3 border-t border-zinc-800/50">
            {/* Mobile Search */}
            <form onSubmit={handleSearchSubmit} className="px-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 w-5 h-5" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm sản phẩm..."
                  className="w-full pl-10 pr-4 py-3 bg-zinc-900/80 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:border-clay-400 focus:ring-2 focus:ring-clay-400/20 focus:outline-none"
                  aria-label="Tìm kiếm sản phẩm"
                />
              </div>
            </form>

            {/* Mobile Nav Links */}
            <div className="px-4 space-y-1">
              <Link
                to="/products"
                onClick={() => setShowMobileMenu(false)}
                className="flex items-center gap-3 px-3 py-3 rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800/50 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                Sản phẩm
              </Link>

              {isAuthenticated ? (
                <>
                  <div className="px-3 py-2 text-xs text-zinc-400 uppercase tracking-wider">Tài khoản</div>
                  <Link
                    to="/orders"
                    onClick={() => setShowMobileMenu(false)}
                    className="flex items-center gap-3 px-3 py-3 rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800/50 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4m0 0l-3 3m3-3l3 3m9-9V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4m0 0l3 3m-3-3l-3-3m15.732 7.732L12 18.896l-3.732-3.732M18 12a6 6 0 11-12 0 6 6 0 0112 0z" />
                    </svg>
                    Đơn hàng của tôi
                  </Link>
                  <button
                    onClick={() => { logout(); setShowMobileMenu(false); navigate('/'); }}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-red-400 hover:text-red-300 hover:bg-zinc-800/50 transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                    Đăng xuất
                  </button>
                </>
              ) : (
                <div className="px-4 pt-2 space-y-2">
                  <Link
                    to="/login"
                    onClick={() => setShowMobileMenu(false)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-zinc-300 hover:text-white hover:bg-zinc-800/50 border border-zinc-700 transition-all duration-200"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setShowMobileMenu(false)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold uppercase tracking-wider text-white bg-clay-500 hover:bg-clay-400 shadow-lg shadow-clay-500/20 hover:shadow-clay-500/40 transition-all duration-300"
                  >
                    Đăng ký
                  </Link>
                </div>
              )}

              {/* Mobile Chat Toggle */}
              {onChatToggle && (
                <button
                  onClick={onChatToggle}
                  className="w-full mt-4 flex items-center justify-center gap-3 px-4 py-3 rounded-xl text-sm font-bold uppercase tracking-wider text-white bg-clay-500 hover:bg-clay-400 shadow-lg shadow-clay-500/20 hover:shadow-clay-500/40 transition-all duration-300"
                >
                  <MessageCircle className="w-5 h-5" />
                  Trò chuyện AI
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}