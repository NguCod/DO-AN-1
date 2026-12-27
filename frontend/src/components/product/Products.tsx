import { useState, useEffect } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { ProductList } from './ProductList';
import { Filter, X } from 'lucide-react';
import { fetchProducts, fetchBrands, formatPrice } from '../../services/api';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { pageContainer, sectionSpacing } from '../../lib/design';

interface FilterState {
  category: string;
  brand: string;
  minPrice: number;
  maxPrice: number;
  search: string;
  color: string;
  minRating: number;
  sortBy: string;
}

export function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [products, setProducts] = useState<any[]>([]);
  const [brands, setBrands] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  // Read filters from URL params or pathname directly
  const pathnameCategory = location.pathname === '/vot' ? 'vot' : location.pathname === '/qua' ? 'cau' : '';
  const filters: FilterState = {
    category: pathnameCategory || searchParams.get('category') || '',
    brand: searchParams.get('brand') || 'all',
    search: searchParams.get('search') || '',
    minPrice: Number(searchParams.get('minPrice')) || 0,
    maxPrice: Number(searchParams.get('maxPrice')) || 5_000_000,
    color: searchParams.get('color') || 'all',
    minRating: Number(searchParams.get('minRating')) || 0,
    sortBy: searchParams.get('sortBy') || 'default',
  };

  useEffect(() => {
    fetchBrands().then((b) => setBrands(b.map((x: any) => ({ id: x.id, name: x.name }))));
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchProducts({
      category: filters.category || undefined,
      brand: filters.brand !== 'all' ? filters.brand : undefined,
      search: filters.search || undefined,
    }).then((data) => {
      let filtered = data;

      // Price filter
      if (filters.minPrice > 0) {
        filtered = filtered.filter((p) => {
          const productMax = p.maxPriceVnd ?? formatPrice(p.price);
          return productMax >= filters.minPrice;
        });
      }

      if (searchParams.has('maxPrice')) {
        filtered = filtered.filter((p) => {
          const productMin = p.minPriceVnd ?? formatPrice(p.price);
          return productMin <= filters.maxPrice;
        });
      }

      // Color filter
      if (filters.color && filters.color !== 'all') {
        const cLower = filters.color.toLowerCase();
        filtered = filtered.filter((p) => (p.color || '').toLowerCase().includes(cLower));
      }

      // Rating filter
      if (filters.minRating > 0) {
        filtered = filtered.filter((p) => (p.rating || 0) >= filters.minRating);
      }

      // Sort by price
      if (filters.sortBy === 'price_asc') {
        filtered = [...filtered].sort((a, b) => (a.priceVnd || formatPrice(a.price)) - (b.priceVnd || formatPrice(b.price)));
      } else if (filters.sortBy === 'price_desc') {
        filtered = [...filtered].sort((a, b) => (b.priceVnd || formatPrice(b.price)) - (a.priceVnd || formatPrice(a.price)));
      }

      setProducts(filtered);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [filters.category, filters.brand, filters.search, filters.minPrice, filters.maxPrice, filters.color, filters.minRating, filters.sortBy]);

  const availableBrands = ['all', ...brands.map(b => b.name)];

  const handleReset = () => {
    setSearchParams({});
  };

  const hasActiveFilters = filters.category || filters.brand !== 'all' || filters.search || filters.minPrice > 0 || filters.maxPrice < 5_000_000 || filters.color !== 'all' || filters.minRating > 0 || filters.sortBy !== 'default';
  const activeFilterCount =
    (filters.category ? 1 : 0) +
    (filters.brand !== 'all' ? 1 : 0) +
    (filters.search ? 1 : 0) +
    (filters.minPrice > 0 ? 1 : 0) +
    (filters.maxPrice < 5_000_000 ? 1 : 0) +
    (filters.color !== 'all' ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.sortBy !== 'default' ? 1 : 0);

  const updateParam = (key: string, value: string | null) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) newParams.set(key, value);
    else newParams.delete(key);
    setSearchParams(newParams);
  };

  return (
    <div className={pageContainer}>
      {/* Page Header */}
      <header className={sectionSpacing} style={{ paddingTop: '4rem' }}>
        {/* Category Cover Image Banner */}
        {filters.category === 'vot' && (
          <div className="relative w-full h-48 sm:h-64 md:h-72 rounded-2xl overflow-hidden mb-8 shadow-2xl border border-zinc-800">
            <img 
              src="https://res.cloudinary.com/kuxjgbe4/image/upload/v1798184113/ace_badminton_categories/ace_badminton_category_vot.jpg" 
              alt="Danh mục Vợt cầu lông" 
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-zinc-950/30 to-transparent flex items-end p-6 sm:p-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-clay-400 bg-clay-500/20 px-3 py-1 rounded-full border border-clay-500/30">Danh mục chính hãng</span>
                <h2 className="font-display text-2xl sm:text-4xl font-bold text-white mt-2">Vợt Cầu Lông Cao Cấp</h2>
                <p className="text-zinc-300 text-sm sm:text-base mt-1 max-w-2xl">Khám phá các dòng vợt chính hãng Yonex, Lining, Victor với độ bền vượt trội và uy lực tối đa.</p>
              </div>
            </div>
          </div>
        )}
        {filters.category === 'cau' && (
          <div className="relative w-full h-48 sm:h-64 md:h-72 rounded-2xl overflow-hidden mb-8 shadow-2xl border border-zinc-800">
            <img 
              src="https://res.cloudinary.com/kuxjgbe4/image/upload/v1798184114/ace_badminton_categories/ace_badminton_category_cau.jpg" 
              alt="Danh mục Quả cầu lông" 
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-zinc-950/30 to-transparent flex items-end p-6 sm:p-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-clay-400 bg-clay-500/20 px-3 py-1 rounded-full border border-clay-500/30">Danh mục tiêu chuẩn</span>
                <h2 className="font-display text-2xl sm:text-4xl font-bold text-white mt-2">Quả Cầu Lông Thi Đấu</h2>
                <p className="text-zinc-300 text-sm sm:text-base mt-1 max-w-2xl">Quả cầu lông chất lượng cao, độ bay ổn định, chịu lực tốt cho mọi trận đấu.</p>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              {filters.category === 'vot' ? 'Vợt cầu lông' : filters.category === 'cau' ? 'Quả cầu lông' : 'Tất cả sản phẩm'}
            </h1>
            <p className="text-zinc-400 mt-1">
              {loading ? 'Đang tải...' : `${products.length} sản phẩm phù hợp`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Mobile filter toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="lg:hidden flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800/50 border border-zinc-700 text-zinc-300 hover:border-clay-500 hover:text-white transition-all duration-200"
              aria-expanded={showFilters}
              aria-controls="filter-sidebar"
            >
              <Filter className="w-5 h-5" />
              <span>Bộ lọc</span>
              {hasActiveFilters && (
                <span className="w-5 h-5 rounded-full bg-clay-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={handleReset} leftIcon={<X className="w-4 h-4" />}>
                Đặt lại
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="flex gap-8">
        {/* Sidebar Filters */}
        <aside
          id="filter-sidebar"
          className={`lg:block ${showFilters ? 'block' : 'hidden'} w-72 flex-shrink-0`}
          aria-label="Bộ lọc sản phẩm"
        >
          <Card variant="default" className="sticky top-24 p-6 h-fit">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-clay-400" />
                <span className="font-display text-base font-bold text-white">Bộ lọc</span>
              </div>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={handleReset}>
                  Đặt lại
                </Button>
              )}
            </div>

            {/* Search */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-zinc-300 mb-2">Tìm kiếm</label>
              <Input
                type="text"
                value={filters.search}
                onChange={(e) => updateParam('search', e.target.value || null)}
                placeholder="Tìm sản phẩm..."
                leftIcon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>}
              />
            </div>

            {/* Brand filter */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-zinc-300 mb-2">Thương hiệu</label>
              <select
                value={filters.brand}
                onChange={(e) => updateParam('brand', e.target.value !== 'all' ? e.target.value : null)}
                className="w-full px-4 py-3 bg-zinc-900/80 border border-zinc-700 rounded-xl text-white focus:border-clay-400 focus:ring-2 focus:ring-clay-400/20 focus:outline-none transition-all duration-200 text-base appearance-none bg-[url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 fill=%22none%22 viewBox=%220 0 24 24%22 stroke=%22%23a1a1aa%22%3E%3Cpath stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%222%22 d=%22M19 9l-7 7-7-7%22%3E%3C/path%3E%3C/svg%3E')] bg-[right_0.75rem_center] bg-no-repeat pr-10"
              >
                {availableBrands.map((b) => <option key={b} value={b}>{b === 'all' ? 'Tất cả' : b}</option>)}
              </select>
            </div>

            {/* Price range */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-zinc-300 mb-2">Khoảng giá</label>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder="Min"
                    value={filters.minPrice || ''}
                    onChange={(e) => updateParam('minPrice', e.target.value || null)}
                    className="py-2 text-sm"
                  />
                  <Input
                    type="number"
                    placeholder="Max"
                    value={searchParams.has('maxPrice') ? filters.maxPrice : ''}
                    onChange={(e) => updateParam('maxPrice', e.target.value && Number(e.target.value) < 5_000_000 ? e.target.value : null)}
                    className="py-2 text-sm"
                  />
                </div>
                <p className="text-xs text-zinc-500">Đơn vị: VNĐ (Ví dụ: 2000000 = 2 triệu)</p>
              </div>
            </div>

            {/* Quick price presets */}
            <div className="space-y-2 mb-6">
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Mức giá nhanh</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Dưới 2tr', min: 0, max: 2_000_000 },
                  { label: '2tr - 5tr', min: 2_000_000, max: 5_000_000 },
                  { label: '5tr - 10tr', min: 5_000_000, max: 10_000_000 },
                  { label: 'Trên 10tr', min: 10_000_000, max: 50_000_000 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => {
                      const next = new URLSearchParams(searchParams);
                      next.set('minPrice', String(preset.min));
                      next.set('maxPrice', String(preset.max));
                      setSearchParams(next);
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                      filters.minPrice === preset.min && filters.maxPrice === preset.max
                        ? 'bg-clay-500/20 border border-clay-500/50 text-clay-400'
                        : 'bg-zinc-800/50 border border-zinc-700 text-zinc-300 hover:border-clay-500/50 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sắp xếp theo giá */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-zinc-300 mb-2">Sắp xếp theo giá</label>
              <select
                value={filters.sortBy}
                onChange={(e) => updateParam('sortBy', e.target.value !== 'default' ? e.target.value : null)}
                className="w-full px-4 py-3 bg-zinc-900/80 border border-zinc-700 rounded-xl text-white focus:border-clay-400 focus:ring-2 focus:ring-clay-400/20 focus:outline-none transition-all duration-200 text-base appearance-none bg-[url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 fill=%22none%22 viewBox=%220 0 24 24%22 stroke=%22%23a1a1aa%22%3E%3Cpath stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%222%22 d=%22M19 9l-7 7-7-7%22%3E%3C/path%3E%3C/svg%3E')] bg-[right_0.75rem_center] bg-no-repeat pr-10"
              >
                <option value="default">Mặc định</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
              </select>
            </div>

            {/* Lọc theo màu sắc */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-zinc-300 mb-2">Màu sắc</label>
              <select
                value={filters.color}
                onChange={(e) => updateParam('color', e.target.value !== 'all' ? e.target.value : null)}
                className="w-full px-4 py-3 bg-zinc-900/80 border border-zinc-700 rounded-xl text-white focus:border-clay-400 focus:ring-2 focus:ring-clay-400/20 focus:outline-none transition-all duration-200 text-base appearance-none bg-[url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 fill=%22none%22 viewBox=%220 0 24 24%22 stroke=%22%23a1a1aa%22%3E%3Cpath stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%222%22 d=%22M19 9l-7 7-7-7%22%3E%3C/path%3E%3C/svg%3E')] bg-[right_0.75rem_center] bg-no-repeat pr-10"
              >
                <option value="all">Tất cả màu</option>
                <option value="Trắng">Trắng</option>
                <option value="Đen">Đen</option>
                <option value="Đỏ">Đỏ</option>
                <option value="Xanh">Xanh</option>
                <option value="Vàng">Vàng</option>
                <option value="Bạc">Bạc</option>
                <option value="Cam">Cam</option>
                <option value="Hồng">Hồng</option>
              </select>
            </div>

            {/* Lọc theo số sao đánh giá */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-zinc-300 mb-2">Đánh giá tối thiểu</label>
              <div className="flex gap-2">
                {[0, 3, 4, 4.5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => updateParam('minRating', star > 0 ? String(star) : null)}
                    className={`flex-1 py-2 text-xs font-medium rounded-lg border transition-all ${
                      filters.minRating === star
                        ? 'bg-clay-500/20 border-clay-500/50 text-clay-400'
                        : 'bg-zinc-800/50 border-zinc-700 text-zinc-300 hover:border-clay-500/50'
                    }`}
                  >
                    {star === 0 ? 'Tất cả' : `${star}★+`}
                  </button>
                ))}
              </div>
            </div>

            {/* Results count */}
            <div className="mt-6 pt-6 border-t border-zinc-800 text-center">
              <p className="text-sm text-zinc-400">
                {loading ? 'Đang tải...' : <><strong className="text-white">{products.length}</strong> sản phẩm phù hợp</>}
              </p>
            </div>
          </Card>
        </aside>

        {/* Product List */}
        <div className="flex-1 min-w-0">
          <ProductList
            isLoading={loading}
            products={products.map((p: any) => ({
              id: String(p.id),
              name: p.name,
              brand: p.brand?.name || '',
              price: formatPrice(p.price),
minPriceVnd: p.minPriceVnd ?? null,
maxPriceVnd: p.maxPriceVnd ?? null,
description: p.playstyle || '',
              category: p.series,
              imageUrl: p.imageUrl || '/placeholder.svg',
              stock: 99,
              attributes: { weight: p.weight, balance: p.balance, stiffness: p.stiffness },
            }))}
          />
        </div>
      </div>
    </div>
  );
}