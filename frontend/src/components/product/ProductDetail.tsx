import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { formatVND, pageContainer, sectionSpacing } from '../../lib/design';
import { fetchProductById, fetchProducts, formatPrice } from '../../services/api';
import { ArrowLeft, ChevronRight, Minus, Plus, ShoppingBag, Truck, RotateCcw, Shield } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Link } from 'react-router-dom';
import { ProductReviewsSection } from '../common/CustomerReviews';

interface ApiProduct {
  id: number;
  name: string;
  brand: any;
  series: string;
  price: string;
  priceVnd: number | null;
  minPriceVnd: number | null;
  maxPriceVnd: number | null;
  weight: string;
  stiffness: string;
  balance: string;
  playstyle: string;
  imageUrl: string;
  color?: string | null;
  evaluate?: string | null;
  rating?: number | null;
  reviewCount?: number | null;
  salesCount?: number | null;
}

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [related, setRelated] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [images, setImages] = useState<string[]>([]);

  useEffect(() => {
    if (!id) return;
    const numId = parseInt(id, 10);
    Promise.all([fetchProductById(numId), fetchProducts({ brand: undefined, search: undefined })]).then(([p, all]) => {
      setProduct(p);
      setRelated(all.filter((x) => x.series === p?.series && x.id !== p.id).slice(0, 4));
      setLoading(false);
    });
  }, [id]);

  useEffect(() => {
    if (product?.imageUrl) {
      setImages([product.imageUrl]);
    }
  }, [product]);

  if (loading) {
    return (
      <div className={pageContainer} style={{ paddingTop: '4rem' }}>
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="aspect-[3/4] rounded-2xl bg-zinc-900/50 border border-zinc-800/50 animate-pulse" />
            <div className="space-y-6">
              <div className="h-6 w-1/4 bg-zinc-800/50 rounded animate-pulse" />
              <div className="h-8 w-3/4 bg-zinc-800/50 rounded animate-pulse" />
              <div className="h-10 w-1/2 bg-zinc-800/50 rounded animate-pulse" />
              <div className="h-4 w-full bg-zinc-800/50 rounded animate-pulse" />
              <div className="h-12 w-full bg-zinc-800/50 rounded animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className={pageContainer} style={{ paddingTop: '4rem' }}>
        <div className="max-w-2xl mx-auto text-center py-16">
          <div className="text-6xl mb-4">🏸</div>
          <h2 className="font-display text-2xl font-bold text-white mb-4">Không tìm thấy sản phẩm</h2>
          <Button onClick={() => navigate('/products')} rightIcon={<ArrowLeft className="w-4 h-4" />}>
            Quay lại danh sách
          </Button>
        </div>
      </div>
    );
  }

  const priceNum = formatPrice(product.price);
  const attrMap: Record<string, string> = {
    color: 'Màu sắc',
    weight: 'Trọng lượng',
    balance: 'Cân bằng',
    stiffness: 'Độ cứng',
  };
  const attrEntries: [string, string][] = [];
  Object.entries(attrMap).forEach(([key, vietnamese]) => {
    const val = product[key as keyof typeof product];
    if (val) {
      attrEntries.push([vietnamese, String(val)]);
    }
  });

  const handleBuy = () => {
    const cartProduct = {
      ...product,
      id: String(product.id),
      name: product.name,
      brand: product.brand?.name || '',
      price: formatPrice(product.price),
      description: product.playstyle || '',
      category: product.series || '',
      imageUrl: product.imageUrl || '/placeholder.svg',
      stock: 99,
      rating: product.rating ?? undefined,
      attributes: {
        weight: product.weight,
        balance: product.balance,
        stiffness: product.stiffness,
      },
    };
    for (let i = 0; i < quantity; i++) {
      addToCart(cartProduct);
    }
    navigate('/cart');
  };

  const getBadge = () => {
    const stiffness = product.stiffness || '';
    if (stiffness === 'Extra Stiff') return 'bestSeller';
    if (product.balance === 'Head Heavy') return 'topRated';
    if (priceNum < 2_000_000) return 'popular';
    return 'new';
  };

  return (
    <div className={pageContainer} style={{ paddingTop: '4rem' }}>
      {/* Breadcrumb */}
      <nav className="mb-6" aria-label="Đường dẫn">
        <ol className="flex items-center gap-2 text-sm text-zinc-400">
          <li><Link to="/" className="hover:text-white transition-colors">Trang chủ</Link></li>
          <li className="text-clay-400" aria-hidden="true">/</li>
          <li><Link to="/products" className="hover:text-white transition-colors">Sản phẩm</Link></li>
          <li className="text-clay-400" aria-hidden="true">/</li>
          <li className="text-white truncate max-w-[200px]" aria-current="page">{product.name}</li>
        </ol>
      </nav>

      <div className="max-w-6xl mx-auto">
        {/* Main Product Area */}
        <div className="grid lg:grid-cols-2 gap-12 mb-16">
          {/* Image Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-900/50 border border-zinc-800/50">
              <img
                src={product.imageUrl || '/placeholder.svg'}
                alt={product.name}
                className="w-full h-full object-cover"
                onError={e => ((e.target as HTMLImageElement).src = '/placeholder.svg')}
              />
              <div className="absolute top-4 left-4 z-10">
                <Badge type={getBadge()}>
                  {getBadge() === 'bestSeller' && 'Bán chạy'}
                  {getBadge() === 'new' && 'Mới'}
                  {getBadge() === 'topRated' && 'Top rated'}
                  {getBadge() === 'popular' && 'Phổ biến'}
                </Badge>
              </div>
            </div>

            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                      activeImage === i ? 'border-clay-400' : 'border-zinc-800 hover:border-zinc-600'
                    }`}
                    aria-label={`Ảnh ${i + 1}`}
                    aria-current={activeImage === i ? 'true' : 'false'}
                  >
                    <img src={img} alt={`${product.name} - Ảnh ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div className="flex items-center gap-4 flex-wrap">
              <Link
                to={`/products?brand=${encodeURIComponent(product.brand?.name || '')}`}
                className="font-display text-sm font-bold text-clay-400 hover:text-clay-300 transition-colors"
              >
                {product.brand?.name || ''}
              </Link>
              <Badge type={getBadge()}>
                {getBadge() === 'bestSeller' && 'Bán chạy'}
                {getBadge() === 'new' && 'Mới'}
                {getBadge() === 'topRated' && 'Top rated'}
                {getBadge() === 'popular' && 'Phổ biến'}
              </Badge>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-4">
              <span className="font-display text-4xl font-bold text-clay-400">
                {formatVND(priceNum)}
              </span>
              <span className="text-zinc-400">VNĐ</span>
            </div>

            <p className="text-zinc-300 text-base leading-relaxed border-t border-zinc-800/50 pt-4">
              {product.playstyle}
            </p>

            {attrEntries.length > 0 && (
              <Card variant="default" className="p-4">
                <h3 className="font-display text-xs font-bold text-zinc-400 uppercase tracking-wider mb-4">Thuộc tính kỹ thuật</h3>
                <dl className="grid grid-cols-2 gap-3">
                  {attrEntries.map(([key, value]) => (
                    <div key={key} className="flex flex-col gap-1">
                      <dt className="text-xs text-zinc-500 uppercase tracking-wider">{key}</dt>
                      <dd className="font-medium text-white">{String(value)}</dd>
                    </div>
                  ))}
                  {product.salesCount != null && (
                    <div className="flex flex-col gap-1">
                      <dt className="text-xs text-zinc-500 uppercase tracking-wider">Đã bán</dt>
                      <dd className="font-medium text-white">
                        {(() => {
                          const n = product.salesCount;
                          if (n >= 1_000_000) {
                            return (n / 1_000_000).toFixed(1).replace('.', ',') + 'M';
                          } else if (n >= 1_000) {
                            return (n / 1_000).toFixed(1).replace('.', ',') + 'K';
                          }
                          return n.toLocaleString('vi-VN');
                        })()}
                      </dd>
                    </div>
                  )}
                </dl>
              </Card>
            )}

            <div className="flex items-center gap-2 text-sm text-clay-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <span>Còn hàng - Giao trong 24h</span>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-zinc-400 font-medium whitespace-nowrap">Số lượng:</span>
              <div className="flex items-center border border-zinc-700 rounded-xl overflow-hidden bg-zinc-900/50">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-12 h-12 flex items-center justify-center bg-zinc-800/50 hover:bg-zinc-700/50 text-white transition-colors"
                  aria-label="Giảm số lượng"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <span className="w-16 text-center font-display text-lg font-bold text-white border-x border-zinc-700">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-12 h-12 flex items-center justify-center bg-zinc-800/50 hover:bg-zinc-700/50 text-white transition-colors"
                  aria-label="Tăng số lượng"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex gap-4 pt-2">
              <Button
                variant="outline"
                size="lg"
                onClick={handleBuy}
                className="flex-1"
                leftIcon={<ShoppingBag className="w-5 h-5" />}
              >
                Thêm vào giỏ
              </Button>
              <Button
                variant="primary"
                size="lg"
                onClick={handleBuy}
                className="flex-1"
              >
                Mua ngay
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-zinc-800/50">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/50">
                <div className="w-10 h-10 rounded-lg bg-clay-500/10 flex items-center justify-center">
                  <Truck className="w-5 h-5 text-clay-400" />
                </div>
                <div>
                  <p className="font-medium text-white text-sm">Giao hàng 24h</p>
                  <p className="text-xs text-zinc-400">Toàn quốc</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/50">
                <div className="w-10 h-10 rounded-lg bg-sky-500/10 flex items-center justify-center">
                  <RotateCcw className="w-5 h-5 text-sky-400" />
                </div>
                <div>
                  <p className="font-medium text-white text-sm">Đổi trả 30 ngày</p>
                  <p className="text-xs text-zinc-400">Dễ dàng, nhanh chóng</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/50">
                <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="font-medium text-white text-sm">Chính hãng 100%</p>
                  <p className="text-xs text-zinc-400">Bảo hành chính hãng</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Product Reviews Section */}
        <ProductReviewsSection product={{ id: product.id, evaluate: product.evaluate, rating: product.rating, reviewCount: product.reviewCount }} />

        {/* Related Products */}
        {related.length > 0 && (
          <section className={sectionSpacing} aria-labelledby="related-heading">
            <div className="flex items-center justify-between mb-8">
              <h2 id="related-heading" className="font-display text-2xl font-bold text-white">
                Sản phẩm cùng dòng {product.series}
              </h2>
              <Link
                to={`/products?brand=${encodeURIComponent(product.brand?.name || '')}`}
                className="text-sm font-medium text-clay-400 hover:text-clay-300 flex items-center gap-1"
              >
                Xem tất cả <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((p, i) => (
                <Link
                  key={p.id}
                  to={`/product/${p.id}`}
                  className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-900/50 border border-zinc-800/50 hover:border-clay-500/50 transition-all duration-300"
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  <img
                    src={p.imageUrl || '/placeholder.svg'}
                    alt={p.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-midnight-950/90 via-transparent to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <p className="font-display text-xs text-clay-400 uppercase tracking-wider mb-1">
                      {p.brand?.name || ''}
                    </p>
                    <h3 className="font-display text-base font-bold text-white truncate">{p.name}</h3>
                    <p className="font-display text-lg font-bold text-clay-400 mt-1">
                      {formatVND(formatPrice(p.price))}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}