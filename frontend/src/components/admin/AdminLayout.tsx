import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { LayoutDashboard, Boxes, Tags, Users, LogOut, Menu } from 'lucide-react';
import { Button } from '../ui/Button';
import { AceBadmintonSymbol } from '../common/Logo';
import { pageContainer } from '../../lib/design';

const NAV_ITEMS = [
  { path: '/admin', label: 'Tổng quan', icon: LayoutDashboard },
  { path: '/admin/products', label: 'Sản phẩm', icon: Boxes },
  { path: '/admin/brands', label: 'Thương hiệu', icon: Tags },
  { path: '/admin/users', label: 'Người dùng', icon: Users },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const { admin, logout, isAuthenticated } = useAdmin();
  const location = useLocation();
  const navigate = useNavigate();
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  if (!isAuthenticated) {
    navigate('/admin/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-midnight-900 text-white font-body flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-zinc-900/95 backdrop-blur-xl border-r border-zinc-800/50 transform transition-transform duration-300 lg:translate-x-0 ${showMobileMenu ? 'translate-x-0' : '-translate-x-full'}`}
        aria-label="Menu quản trị"
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-zinc-800/50">
            <Link to="/admin" className="flex items-center gap-3" aria-label="Ace Badminton Admin">
              <AceBadmintonSymbol className="w-10 h-10" />
              <span className="font-display text-xl font-bold text-white">ACE <span className="text-clay-400">ADMIN</span></span>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="Điều hướng admin">
            {NAV_ITEMS.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                    isActive
                      ? 'bg-clay-500/10 border border-clay-500/30 text-clay-400'
                      : 'text-zinc-300 hover:bg-zinc-800/50 hover:text-white hover:border-zinc-700'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User & Logout */}
          <div className="p-4 border-t border-zinc-800/50">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-clay-500 to-clay-600 flex items-center justify-center">
                <span className="font-display text-sm text-white">
                  {admin?.username?.charAt(0).toUpperCase() || 'A'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-white truncate">{admin?.username}</p>
                <p className="text-xs text-zinc-400 capitalize">{admin?.role}</p>
              </div>
            </div>
            <Button
              variant="danger"
              fullWidth
              onClick={() => { logout(); navigate('/admin/login'); }}
              leftIcon={<LogOut className="w-4 h-4" />}
            >
              Đăng xuất
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile sidebar overlay */}
      {showMobileMenu && (
        <div
          className="fixed inset-0 bg-midnight-900/80 z-40 lg:hidden"
          onClick={() => setShowMobileMenu(false)}
          aria-hidden="true"
        />
      )}

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-midnight-900/95 backdrop-blur-xl border-b border-zinc-800/50 lg:hidden">
          <div className="flex items-center justify-between h-16 px-4">
            <button
              onClick={() => setShowMobileMenu(true)}
              className="p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800/50 transition-colors"
              aria-label="Mở menu"
              aria-expanded={showMobileMenu}
              aria-controls="admin-sidebar"
            >
              <Menu className="w-6 h-6" />
            </button>
            <span className="font-display text-lg font-bold text-white">Quản trị</span>
            <div className="w-10" />
          </div>
        </header>

        {/* Page Content */}
        <div className={pageContainer} style={{ paddingTop: '2rem', paddingBottom: '3rem' }}>
          {children}
        </div>
      </main>
    </div>
  );
}