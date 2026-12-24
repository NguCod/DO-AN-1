import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ProductList } from './ProductList';
import { SkeletonStat, SkeletonStats, SkeletonGrid } from '../ui/Skeleton';
import { formatVND, parsePrice, animations, pageContainer, sectionSpacing } from '../../lib/design';
import { ArrowRight, Package, RefreshCw, BadgeCheck, MessageCircle, TrendingUp, Sparkles, Shield, Truck, RotateCcw, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { fetchProducts, fetchPublicStats } from '../../services/api';
import { TOTAL_CUSTOMER_REVIEWS } from '../common/CustomerReviews';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

const TRUST_BADGES = [
  { icon: Shield, title: 'Chính hãng 100%', desc: 'Yonex, Victor, Lining' },
  { icon: Truck, title: 'Giao hàng 24h', desc: 'Toàn quốc' },
  { icon: RotateCcw, title: 'Đổi trả 30 ngày', desc: 'Dễ dàng, nhanh chóng' },
  { icon: MessageCircle, title: 'Tư vấn AI miễn phí', desc: 'Chuyên gia 24/7' },
];

export function Home() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Hero carousel state
  const [activeSlide, setActiveSlide] = useState(0);
  const isHoveringRef = useRef(false);
  const lastHoverEnd = useRef(0);
  const lastManualInteraction = useRef<number>(0);
  const touchStartX = useRef<number>(0);

  // Autoplay the hero carousel. A single interval (cleaned up on unmount).
  // Hover, manual controls and a hidden tab only PAUSE the timer for a bounded
  // delay — they can no longer permanently stop the slider (previous version
  // early-returned from the effect on each, so resting the pointer on the
  // carousel or enabling OS reduced-motion froze it forever).
  // prefers-reduced-motion is respected in CSS (motion-reduce:transition-none
  // on the slides): slides still advance, just without animation.
  useEffect(() => {
    if (loading || error || products.length < 2) return;
    const RESUME_DELAY_MS = 4000;
    const t = setInterval(() => {
      if (document.hidden) return; // background tab — no point advancing
      if (isHoveringRef.current) return; // paused while user is on the carousel
      const lastPause = Math.max(lastManualInteraction.current, lastHoverEnd.current);
      if (Date.now() - lastPause < RESUME_DELAY_MS) return; // brief resume delay after interaction
      setActiveSlide(s => (s + 1) % Math.min(products.length, 3));
    }, 5000);
    return () => clearInterval(t);
  }, [loading, error, products.length]);

  useEffect(() => {
    Promise.all([fetchProducts(), fetchPublicStats()])
      .then(([prods, st]) => {
        setProducts(prods);
        setStats(st);
        setLoading(false);
      })
      .catch(() => {
        setError('Không thể tải dữ liệu sản phẩm từ máy chủ');
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className={pageContainer}>
        <section className={sectionSpacing} aria-labelledby="hero-heading">
          <div className="max-w-7xl mx-auto">
            <SkeletonStat />
          </div>
        </section>
        <section className={sectionSpacing} aria-labelledby="stats-heading">
          <div className="max-w-7xl mx-auto">
            <SkeletonStats count={4} />
          </div>
        </section>
        <section className={sectionSpacing} aria-labelledby="products-heading">
          <div className="max-w-7xl mx-auto">
            <SkeletonGrid count={8} />
          </div>
        </section>
      </div>
    );
  }

  if (error) {
    return (
      <div className={pageContainer} style={{ paddingTop: '4rem' }}>
        <div className="max-w-2xl mx-auto text-center py-16">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="font-display text-2xl font-bold text-white mb-4">Không thể tải dữ liệu</h2>
          <p className="text-zinc-400 mb-6">{error}</p>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Thử lại
          </Button>
        </div>
      </div>
    );
  }

  const featuredProducts = products.slice(0, 8);
  const newArrivals = products.slice(-4);
  const slideCount = Math.min(featuredProducts.length, 3);

  return (
    <div className="overflow-hidden">
      {/* Hero Section - Editorial, typographic, asymmetric */}
      <section
        id="hero"
        className="relative min-h-[600px] sm:min-h-[700px] flex items-center overflow-hidden"
        aria-labelledby="hero-heading"
      >
        {/* Background layers - subtle atmospheric */}
        <div className="absolute inset-0 bg-gradient-to-br from-clay-500/5 via-midnight-900 to-midnight-950" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_20%,var(--tw-gradient-stops))] from-clay-500/10 via-transparent to-transparent" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] sm:w-[800px] sm:h-[800px] -translate-x-1/2 translate-y-1/2 bg-gradient-to-br from-clay-500/5 to-transparent rounded-full blur-3xl" />

        {/* Subtle geometric accents */}
        <div className="absolute top-20 left-10 w-32 h-32 border border-clay-500/10 rounded-full" aria-hidden="true" />
        <div className="absolute bottom-20 right-10 w-24 h-24 border-2 border-clay-500/15 rotate-45" aria-hidden="true" />
        <div className="absolute top-1/2 left-20 w-16 h-16 border border-clay-500/5 rounded-lg" aria-hidden="true" />

        <div className={pageContainer} style={{ zIndex: 10 }}>
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              {/* Left: Content - Bold editorial typography */}
              <div className="space-y-8">
                <div style={animations.slideUp(0)} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-clay-500/10 border border-clay-500/20">
                  <Sparkles className="w-4 h-4 text-clay-400" aria-hidden="true" />
                  <span className="font-display text-xs text-clay-400 uppercase tracking-wider">
                    MỚI: Tư vấn AI miễn phí · Giao 24h · Đổi trả 30 ngày
                  </span>
                </div>

                <h1
                  id="hero-heading"
                  className="font-display text-[clamp(2.6rem,6vw,4.5rem)] font-black uppercase leading-[1.22] tracking-tight text-white"
                  style={animations.slideUp(100)}
                >
                  Vợt cầu lông{' '}
                  <span className="text-clay-400">chính hãng</span>{' '}
                  <br />
                  tư vấn AI{' '}
                  <span className="text-clay-400">miễn phí</span>
                </h1>

                <p className="text-lg sm:text-xl text-zinc-300 max-w-xl leading-relaxed" style={animations.slideUp(200)}>
                  Hơn <span className="font-bold text-white">{products.length}+</span> sản phẩm Yonex · Victor · Lining.
                  Giao toàn quốc 24h. Đổi trả trong 30 ngày. Tư vấn AI tìm vợt phù hợp cho bạn.
                </p>

                <div className="flex flex-col sm:flex-row gap-4" style={animations.slideUp(300)}>
                  <Button size="lg" onClick={() => navigate('/products')} rightIcon={<ArrowRight className="w-5 h-5" />}>
                    Mua ngay
                  </Button>
                  <Button variant="outline" size="lg" onClick={() => navigate('/products?category=Vợt cầu lông')}>
                    Xem vợt
                  </Button>
                </div>
              </div>

              {/* Right: Visual showcase - Real product carousel */}
              <div className="relative" style={animations.slideUp(200)}>
                <div
                  className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-zinc-900/50 border border-zinc-800/50"
                  onMouseEnter={() => { isHoveringRef.current = true; }}
                  onMouseLeave={() => { isHoveringRef.current = false; lastHoverEnd.current = Date.now(); }}
                >
                  {/* Featured product carousel slides */}
                  <div
                    className="absolute inset-0"
                    onPointerDown={(e) => { touchStartX.current = e.clientX; }}
                    onPointerUp={(e) => {
                      const dx = e.clientX - touchStartX.current;
                      if (Math.abs(dx) < 24) return; // tap/click, not swipe
                      const count = Math.min(featuredProducts.length, 3);
                      lastManualInteraction.current = Date.now();
                      setActiveSlide(s => (dx < 0 ? (s + 1) % count : (s - 1 + count) % count));
                    }}
                  >
                    {featuredProducts.slice(0, 3).map((p, i) => (
                      <Link
                        key={p.id}
                        to={`/product/${p.id}`}
                        aria-hidden={i !== activeSlide}
                        tabIndex={i === activeSlide ? 0 : -1}
                        className={`absolute inset-0 transition-all duration-500 motion-reduce:transition-none ${
                          i === activeSlide ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                        }`}
                        style={{
                          transform: i === activeSlide ? 'scale(1)' : 'scale(0.95) translateY(20px)',
                        }}
                      >
                        <img
                          src={p.imageUrl || '/placeholder.svg'}
                          alt={p.name}
                          className="w-full h-full object-cover"
                          loading={i === 0 ? 'eager' : 'lazy'}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-midnight-950/90 via-transparent to-transparent" />
                        <div className="absolute bottom-12 left-6 right-6">
                          <p className="font-display text-xs text-clay-400 uppercase tracking-wider mb-1">
                            {p.brand?.name || ''}
                          </p>
                          <h3 className="font-display text-lg font-bold text-white truncate">{p.name}</h3>
                          <p className="font-display text-xl font-bold text-clay-400 mt-1">
                            {p.minPriceVnd != null &&
 p.maxPriceVnd != null &&
 p.minPriceVnd !== p.maxPriceVnd
  ? `${formatVND(p.minPriceVnd)} – ${formatVND(p.maxPriceVnd)}`
  : formatVND(typeof p.price === 'string' ? parsePrice(p.price) : p.priceVnd || p.price)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>

                  {/* Prev / Next controls */}
                  {featuredProducts.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => { lastManualInteraction.current = Date.now(); setActiveSlide(s => (s - 1 + slideCount) % slideCount); }}
                        aria-label="Sản phẩm trước"
                        className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-xl bg-midnight-950/70 border border-zinc-700/60 backdrop-blur-sm text-white flex items-center justify-center hover:bg-midnight-950/90 hover:border-clay-500/50 transition-all"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => { lastManualInteraction.current = Date.now(); setActiveSlide(s => (s + 1) % slideCount); }}
                        aria-label="Sản phẩm tiếp theo"
                        className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-xl bg-midnight-950/70 border border-zinc-700/60 backdrop-blur-sm text-white flex items-center justify-center hover:bg-midnight-950/90 hover:border-clay-500/50 transition-all"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}

                  {/* Carousel indicators (clickable) */}
                  <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2 z-20">
                    {featuredProducts.slice(0, 3).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => { lastManualInteraction.current = Date.now(); setActiveSlide(i); }}
                        aria-label={`Xem slide ${i + 1}`}
                        aria-current={i === activeSlide ? 'true' : undefined}
                        className={`h-2 rounded-full transition-all duration-300 ${
                          i === activeSlide ? 'bg-clay-400 w-6' : 'bg-zinc-500/60 w-2 hover:bg-zinc-300/60'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section - Interactive Bento Grid */}
      <section id="stats" className={sectionSpacing} aria-labelledby="stats-heading">
        <div className={pageContainer}>
          <div className="text-center mb-12">
            <h2 id="stats-heading" className="font-display text-3xl sm:text-4xl font-bold text-white mb-3">
              Số liệu nổi bật
            </h2>
            <p className="text-zinc-400 max-w-2xl mx-auto">
              Những con số khẳng định vị thế của Ace Badminton trong cộng đồng cầu lông Việt Nam
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Package}
              value={`${(stats?.totalProducts || 0).toLocaleString()}+`}
              label="Sản phẩm"
              color="clay"
              delay={0}
            />
            <StatCard
              icon={BadgeCheck}
              value={`${stats?.totalBrands || 0}`}
              label="Thương hiệu"
              color="sky"
              delay={100}
            />
            <StatCard
              icon={RefreshCw}
              value={`${stats?.totalSeries || 0}`}
              label="Dòng sản phẩm"
              color="amber"
              delay={200}
            />
            <StatCard
              icon={Users}
              value={`${TOTAL_CUSTOMER_REVIEWS}`}
              label="Khách hàng tin tưởng"
              color="purple"
              delay={300}
            />
          </div>
        </div>
      </section>

      {/* Trust badges row */}
      <section className="py-8 bg-zinc-900/20 border-y border-zinc-800/30" aria-label="Cam kết">
        <div className={pageContainer}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {TRUST_BADGES.map((item, i) => (
              <div
                key={item.title}
                className="group flex items-start gap-4 p-4 rounded-2xl bg-zinc-900/30 border border-zinc-800/50 hover:border-clay-500/50 hover:bg-zinc-900/50 transition-all duration-300"
                style={animations.slideUp(i * 100)}
              >
                <div className="w-12 h-12 rounded-xl bg-clay-500/10 flex items-center justify-center flex-shrink-0 group-hover:bg-clay-500/20 transition-all duration-300">
                  <item.icon className="w-6 h-6 text-clay-400" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className={sectionSpacing} aria-labelledby="categories-heading">
        <div className={pageContainer}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10">
            <div>
              <h2 id="categories-heading" className="font-display text-3xl font-bold text-white">
                Danh mục nổi bật
              </h2>
              <p className="text-zinc-400 mt-1">Khám phá bộ sưu tập đa dạng cho mọi lối chơi</p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 font-display text-sm font-bold text-clay-400 hover:text-clay-300 transition-colors"
            >
              Xem tất cả <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              { id: 'vot', name: 'Vợt cầu lông', imageUrl: '/category-vot.svg' },
              { id: 'qua', name: 'Quả cầu lông', imageUrl: '/placeholder.svg' },
            ].map((cat, i) => (
              <Link
                key={cat.id}
                to={`/${cat.id}`}
                className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-zinc-900/50 border border-zinc-800/50 hover:border-clay-500/50 transition-all duration-300"
                style={animations.slideUp(i * 150 + 600)}
              >
                <img
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  loading="lazy"
                  onError={e => ((e.target as HTMLImageElement).src = '/placeholder.svg')}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-midnight-950/90 via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <h3 className="font-display text-2xl font-bold text-white">{cat.name}</h3>
                  <p className="text-zinc-400 text-sm mt-1">Xem sản phẩm <ArrowRight className="w-4 h-4 inline-block ml-1 transition-transform group-hover:translate-x-1" /></p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products - Real products from DB */}
      <section className={sectionSpacing} aria-labelledby="featured-heading">
        <div className={pageContainer}>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
            <div>
              <h2 id="featured-heading" className="font-display text-3xl font-bold text-white">
                Sản phẩm nổi bật
              </h2>
              <p className="text-zinc-400 mt-1">Các sản phẩm được yêu thích nhất hiện nay</p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800/50 border border-zinc-700 text-zinc-300 hover:border-clay-500 hover:text-white hover:bg-zinc-800 transition-all duration-300 font-medium text-sm"
            >
              Xem tất cả <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <ProductList
            products={featuredProducts.map((p: any) => ({
              id: String(p.id),
              name: p.name,
              brand: p.brand?.name || '',
              price: typeof p.price === 'string' ? parsePrice(p.price) : (p.priceVnd || p.price),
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
      </section>

      {/* New Arrivals - Real products from DB */}
      <section className={sectionSpacing} aria-labelledby="new-heading">
        <div className={pageContainer}>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-clay-500/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-clay-400" />
              </div>
              <div>
                <h2 id="new-heading" className="font-display text-3xl font-bold text-white">
                  Sản phẩm mới về
                </h2>
                <p className="text-zinc-400">Các mẫu vợt mới nhất vừa cập nhật</p>
              </div>
            </div>
          </div>

          <ProductList
            products={newArrivals.map((p: any) => ({
              id: String(p.id),
              name: p.name,
              brand: p.brand?.name || '',
              price: typeof p.price === 'string' ? parsePrice(p.price) : (p.priceVnd || p.price),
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
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-br from-clay-500/5 to-transparent border-t border-zinc-800/50 py-20" aria-labelledby="cta-heading">
        <div className={pageContainer}>
          <div className="max-w-3xl mx-auto text-center">
            <h2 id="cta-heading" className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6">
              Sẵn sàng nâng tầm trải nghiệm của bạn?
            </h2>
            <p className="text-lg text-zinc-300 mb-10 max-w-2xl mx-auto">
              Khám phá bộ sưu tập đầy đủ với hơn {products.length} sản phẩm chất lượng cao và tận hưởng tư vấn AI miễn phí.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" onClick={() => navigate('/products')} rightIcon={<ArrowRight className="w-5 h-5" />}>
                Mua ngay
              </Button>
              <Button variant="outline" size="lg" onClick={() => navigate('/products?category=Vợt cầu lông')}>
                Xem vợt
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function StatCard({ icon: Icon, value, label, color, delay }: { icon: React.ComponentType<{ className?: string }>; value: string; label: string; color: 'clay' | 'sky' | 'amber' | 'purple'; delay: number }) {
  const colorMap = {
    clay: 'bg-clay-500/20 text-clay-400',
    sky: 'bg-sky-500/20 text-sky-400',
    amber: 'bg-amber-500/20 text-amber-400',
    purple: 'bg-purple-500/20 text-purple-400',
  };

  return (
    <Card variant="interactive" className="p-6 text-center group" style={animations.slideUp(delay + 500)}>
      <div className={`w-14 h-14 mx-auto mb-4 rounded-xl flex items-center justify-center ${colorMap[color]}`}>
        <Icon className="w-7 h-7" aria-hidden="true" />
      </div>
      <p className="font-display text-3xl sm:text-4xl font-bold text-white mb-1">{value}</p>
      <p className="text-sm text-zinc-400">{label}</p>
    </Card>
  );
}