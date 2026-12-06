import { useEffect, useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { fetchAdminStats } from '../../services/api';
import { Package, Tag, TrendingUp, Users, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { pageContainer, sectionSpacing } from '../../lib/design';

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  value: string | number;
  label: string;
  color: 'clay' | 'blue' | 'amber' | 'purple' | 'red';
  trend?: { value: number; label: string };
}

function StatCard({ icon: Icon, value, label, color, trend }: StatCardProps) {
  const colorMap = {
    clay: 'bg-clay-500/20 text-clay-400',
    blue: 'bg-blue-400/20 text-blue-400',
    amber: 'bg-amber-400/20 text-amber-400',
    purple: 'bg-purple-400/20 text-purple-400',
    red: 'bg-red-400/20 text-red-400',
  };

  return (
    <Card variant="interactive" className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-zinc-400 uppercase tracking-wider mb-2">{label}</p>
          <p className="font-display text-3xl font-bold text-white">{value}</p>
          {trend && (
            <div className="flex items-center gap-1 mt-2">
              {trend.value >= 0 ? (
                <ArrowUpRight className="w-4 h-4 text-clay-400" />
              ) : (
                <ArrowDownRight className="w-4 h-4 text-red-400" />
              )}
              <span className="text-sm font-medium" style={{ color: trend.value >= 0 ? '#10b981' : '#ef4444' }}>
                {trend.value >= 0 ? '+' : ''}{trend.value}% {trend.label}
              </span>
            </div>
          )}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorMap[color]}`}>
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
      </div>
    </Card>
  );
}

export function AdminDashboard() {
  const { token } = useAdmin();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    fetchAdminStats(token).then(setStats).finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className={pageContainer}>
        <header className="mb-8">
          <h1 className="font-display text-3xl font-bold text-white">Tổng quan</h1>
          <p className="text-zinc-400">Đang tải dữ liệu...</p>
        </header>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} variant="default" className="p-6 animate-pulse">
              <div className="h-4 w-1/4 bg-zinc-800/50 rounded mb-4" />
              <div className="h-8 w-1/2 bg-zinc-800/50 rounded" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={pageContainer}>
      {/* Header */}
      <header className="mb-8">
        <h1 className="font-display text-3xl font-bold text-white">Tổng quan</h1>
        <p className="text-zinc-400 mt-1">Tóm tắt hiệu suất cửa hàng</p>
      </header>

      {/* Stats Grid */}
      <section className="mb-10" aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">Thống kê chính</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={Package}
            value={`${(stats?.totalProducts || 0).toLocaleString()}`}
            label="Tổng sản phẩm"
            color="clay"
            trend={{ value: 12, label: 'so với tháng trước' }}
          />
          <StatCard
            icon={Tag}
            value={`${stats?.totalBrands || 0}`}
            label="Thương hiệu"
            color="blue"
            trend={{ value: 0, label: 'không thay đổi' }}
          />
          <StatCard
            icon={TrendingUp}
            value={`${stats?.totalSeries || 0}`}
            label="Dòng sản phẩm"
            color="amber"
            trend={{ value: 5, label: 'so với quý trước' }}
          />
          <StatCard
            icon={Users}
            value={`${stats?.totalUsers || 0}`}
            label="Khách hàng"
            color="purple"
            trend={{ value: 8, label: 'so với tháng trước' }}
          />
        </div>
      </section>

      {/* Top Brands */}
      {stats?.topBrands?.length > 0 && (
        <section aria-labelledby="brands-heading">
          <h2 id="brands-heading" className="font-display text-xl font-bold text-white mb-6">Thương hiệu hàng đầu</h2>
          <Card variant="default" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full" role="table">
                <thead>
                  <tr className="border-b border-zinc-800/50">
                    <th className="text-left p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Thương hiệu</th>
                    <th className="text-right p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Sản phẩm</th>
                    <th className="text-right p-4 font-medium text-zinc-400 text-sm uppercase tracking-wider">Tỷ lệ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/30">
                  {stats.topBrands.map((brand: any, i: number) => (
                    <tr key={brand.id || i} className="hover:bg-zinc-800/30 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-clay-500/10 flex items-center justify-center">
                            <Tag className="w-5 h-5 text-clay-400" />
                          </div>
                          <span className="font-medium text-white">{brand.name}</span>
                        </div>
                      </td>
                      <td className="p-4 text-right font-medium text-white">{brand.productCount}</td>
                      <td className="p-4 text-right text-zinc-400">
                        {stats.totalProducts ? ((brand.productCount / stats.totalProducts) * 100).toFixed(1) : '0'}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>
      )}

      {/* Quick Actions */}
      <section className={sectionSpacing} aria-labelledby="actions-heading">
        <h2 id="actions-heading" className="font-display text-xl font-bold text-white mb-6">Thao tác nhanh</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <QuickAction
            icon={Package}
            label="Thêm sản phẩm"
            description="Tạo sản phẩm mới"
            href="/admin/products"
            color="clay"
          />
          <QuickAction
            icon={Tag}
            label="Quản lý thương hiệu"
            description="Thêm/sửa thương hiệu"
            href="/admin/brands"
            color="blue"
          />
          <QuickAction
            icon={Users}
            label="Khách hàng"
            description="Xem danh sách user"
            href="/admin/users"
            color="purple"
          />
          <QuickAction
            icon={TrendingUp}
            label="Báo cáo"
            description="Xem báo cáo bán hàng"
            href="#"
            color="amber"
          />
        </div>
      </section>
    </div>
  );
}

function QuickAction({ icon: Icon, label, description, href, color }: { icon: React.ComponentType<{ className?: string }>; label: string; description: string; href: string; color: 'clay' | 'blue' | 'purple' | 'amber' }) {
  const colorMap = {
    clay: 'bg-clay-500/10 border-clay-500/20 text-clay-400 hover:bg-clay-500/20',
    blue: 'bg-blue-400/10 border-blue-400/20 text-blue-400 hover:bg-blue-400/20',
    purple: 'bg-purple-400/10 border-purple-400/20 text-purple-400 hover:bg-purple-400/20',
    amber: 'bg-amber-400/10 border-amber-400/20 text-amber-400 hover:bg-amber-400/20',
  };

  return (
    <a
      href={href}
      className={`group flex items-center gap-4 p-5 rounded-2xl border transition-all duration-300 ${colorMap[color]}`}
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorMap[color].replace('hover:bg-clay-500/20', '').replace('hover:bg-blue-400/20', '').replace('hover:bg-purple-400/20', '').replace('hover:bg-amber-400/20', '')}`}>
        <Icon className="w-6 h-6" aria-hidden="true" />
      </div>
      <div>
        <p className="font-medium text-white group-hover:text-clay-400 transition-colors">{label}</p>
        <p className="text-sm text-zinc-400">{description}</p>
      </div>
    </a>
  );
}