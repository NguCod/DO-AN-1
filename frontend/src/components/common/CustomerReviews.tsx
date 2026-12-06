import { useEffect, useRef, useState } from 'react';
import { Star, Quote, ChevronRight } from 'lucide-react';
import { animations, pageContainer, sectionSpacing } from '../../lib/design';
import { Card } from '../ui/Card';

interface ShopReview {
  id: number;
  customerName: string;
  content: string;
  rating: number;
  date: string;
  avatar?: string;
  location?: string;
}

interface ProductReview {
  id: number;
  productId: number;
  customerName: string;
  content: string;
  rating: number;
  date: string;
  verifiedPurchase?: boolean;
  avatar?: string;
}

interface ProductReviewResponse {
  reviews: ProductReview[];
  averageRating: number;
  totalReviews: number;
  ratingDistribution: Record<number, number>;
}

const DEV_SHOP_REVIEWS: ShopReview[] = [
  {
    id: 1,
    customerName: 'Nguyễn Văn An',
    content: 'Mua vợt Yonex Astrox 100ZZ tại AceBadminton, tư vấn rất nhiệt tình. Nhân viên hiểu rõ từng dòng sản phẩm, giúp mình chọn được vợt phù hợp với lối chơi tấn công. Giao hàng nhanh, đẹp bao bì.',
    rating: 5,
    date: '2025-11-15',
    location: 'Hà Nội',
  },
  {
    id: 2,
    customerName: 'Trần Minh Tuấn',
    content: 'Đây là lần thứ 3 mình mua vợt ở đây. Chính hãng 100%, giá hợp lý so với thị trường. Đổi trả 30 ngày rất an tâm. Tư vấn AI trên web cũng khá chính xác, gợi ý đúng dòng Nanoflare phù hợp lối chơi phòng thủ.',
    rating: 5,
    date: '2025-10-28',
    location: 'TP. Hồ Chí Minh',
  },
  {
    id: 3,
    customerName: 'Lê Thị Hương',
    content: 'Mua quà cho chồng, nhân viên tư vấn rất kỹ về cân bằng, độ cứng, trọng lượng. Chồng mình rất thích vợt Victor Thruster K9900. Sẽ quay lại ủng hộ shop!',
    rating: 5,
    date: '2025-10-10',
    location: 'Đà Nẵng',
  },
  {
    id: 4,
    customerName: 'Phạm Đức Long',
    content: 'Shop uy tín, vợt chính hãng có tem chống hàng giả. Mua online ship COD, kiểm tra hàng trước khi thanh toán. Nhân viên hỗ trợ đổi grip miễn phí. Rất hài lòng!',
    rating: 4,
    date: '2025-09-22',
    location: 'Cần Thơ',
  },
  {
    id: 5,
    customerName: 'Vũ Thành Công',
    content: 'Tư vấn AI miễn phí trên website rất hay, nhập cân nặng, lối chơi, ngân sách thì gợi ý ngay 3 mẫu vợt phù hợp. Mình chọn Astrox 88D Pro, dùng 2 tháng rất ổn. Giao hàng 24h đúng hẹn.',
    rating: 5,
    date: '2025-09-05',
    location: 'Hải Phòng',
  },
  {
    id: 6,
    customerName: 'Ngô Thị Mai',
    content: 'Mua quả cầu lông Victor Master Ace cho câu lạc bộ. Số lượng lớn vẫn được giá ưu đãi, giao hàng tận nơi. Chất lượng quả rất bền, bay ổn định. Hợp tác lâu dài.',
    rating: 4,
    date: '2025-08-20',
    location: 'Bình Dương',
  },
];

const DEV_PRODUCT_REVIEWS: Record<number, ProductReview[]> = {
  1: [
    { id: 1, productId: 1, customerName: 'Nguyễn Văn A', content: 'Vợt rất nhẹ, swing nhanh, phù hợp lối chơi tấn công tất tần tật. Cảm giác cầm nắm chắc chắn.', rating: 5, date: '2025-11-10', verifiedPurchase: true },
    { id: 2, productId: 1, customerName: 'Trần Văn B', content: 'Độ cứng Extra Stiff như mô tả, lực đập rất mạnh. Cần kỹ thuật tốt để kiểm soát. Đóng gói cẩn thận.', rating: 4, date: '2025-10-15', verifiedPurchase: true },
    { id: 3, productId: 1, customerName: 'Lê Văn C', content: 'Màu sắc đẹp, chính hãng tem chống hàng giả. Giao hàng nhanh 1 ngày. Sẽ mua lại.', rating: 5, date: '2025-09-20', verifiedPurchase: true },
  ],
  2: [
    { id: 4, productId: 2, customerName: 'Phạm Thị D', content: 'Vợt cân bằng đầu, điều khiển tốt. Phù hợp người chơi all-round. Giá hợp lý.', rating: 4, date: '2025-11-05', verifiedPurchase: true },
    { id: 5, productId: 2, customerName: 'Hoàng Văn E', content: 'Đã dùng 3 tháng, độ bền tốt. Không bị cong cán. Tư vấn AI gợi ý đúng dòng này.', rating: 5, date: '2025-10-01', verifiedPurchase: true },
  ],
};

// Total customer reviews across all data sources in this app — the only
// authoritative source for the homepage "khách hàng tin tưởng" stat.
export const TOTAL_CUSTOMER_REVIEWS =
  DEV_SHOP_REVIEWS.length +
  Object.values(DEV_PRODUCT_REVIEWS).reduce((sum, list) => sum + list.length, 0);

export function ShopReviewsSection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mql.matches);
    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mql.addEventListener('change', listener);
    return () => mql.removeEventListener('change', listener);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const track = trackRef.current;
    if (!track) return;
    const t = track; // narrow for closure

    let position = 0;
    let animationId: number;
    const speed = 0.3;

    function animate() {
      if (!isHovering) {
        position -= speed;
        if (Math.abs(position) >= t.scrollWidth / 2) {
          position = 0;
        }
        t.style.transform = `translateX(${position}px)`;
      }
      animationId = requestAnimationFrame(animate);
    }

    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, [isHovering, prefersReducedMotion]);

  const handleMouseEnter = () => setIsHovering(true);
  const handleMouseLeave = () => setIsHovering(false);

  const reviews = [...DEV_SHOP_REVIEWS, ...DEV_SHOP_REVIEWS];

  if (prefersReducedMotion) {
    return (
      <section className="py-20 bg-zinc-900/30 border-y border-zinc-800/30" aria-labelledby="shop-reviews-heading">
        <div className={pageContainer}>
          <div className="text-center mb-12">
            <h2 id="shop-reviews-heading" className="font-display text-3xl sm:text-4xl font-bold text-white mb-3">
              Khách hàng nói gì về AceBadminton?
            </h2>
            <p className="text-zinc-400 max-w-2xl mx-auto">
              Trải nghiệm thật từ những người chơi cầu lông tin tưởng chọn AceBadminton
            </p>
            <p className="text-xs text-zinc-500 mt-2">(Chế độ xem trước phát triển - Dữ liệu mẫu)</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
            {DEV_SHOP_REVIEWS.map((review) => (
              <ShopReviewCard key={review.id} review={review} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-20 bg-zinc-900/30 border-y border-zinc-800/30 overflow-hidden" aria-labelledby="shop-reviews-heading">
      <div className={pageContainer}>
        <div className="text-center mb-12">
          <h2 id="shop-reviews-heading" className="font-display text-3xl sm:text-4xl font-bold text-white mb-3">
            Khách hàng nói gì về AceBadminton?
          </h2>
          <p className="text-zinc-400 max-w-2xl mx-auto">
            Trải nghiệm thật từ những người chơi cầu lông tin tưởng chọn AceBadminton
          </p>
        </div>
        <div
          ref={trackRef}
          className="flex gap-6 will-change-transform"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          role="region"
          aria-label="Đánh giá khách hàng"
        >
          {reviews.map((review) => (
            <ShopReviewCard key={review.id} review={review} />
          ))}
        </div>
        <p className="text-xs text-zinc-500 text-center mt-8">(Chế độ xem trước phát triển - Dữ liệu mẫu)</p>
      </div>
    </section>
  );
}

function ShopReviewCard({ review }: { review: ShopReview }) {
  return (
    <article className="flex-shrink-0 w-[340px] sm:w-[360px] lg:w-[380px]" style={animations.slideUp(0)}>
      <Card variant="elevated" className="p-6 h-full flex flex-col">
        <div className="flex items-center gap-3 mb-4">
          <Quote className="w-6 h-6 text-clay-400/50" aria-hidden="true" />
          <div className="flex gap-1" aria-label={`Đánh giá ${review.rating} sao`}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Star key={star} className={`w-5 h-5 ${star <= review.rating ? 'fill-current text-amber-400' : 'text-zinc-600'}`} aria-hidden="true" />
            ))}
          </div>
        </div>
        <p className="text-zinc-300 text-base leading-relaxed flex-1 mb-6">"{review.content}"</p>
        <div className="flex items-center gap-3 pt-4 border-t border-zinc-800/50">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-clay-500 to-clay-600 flex items-center justify-center text-white font-display font-medium text-sm">
            {review.customerName.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-medium text-white truncate">{review.customerName}</p>
            <p className="text-xs text-zinc-500 flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              {review.location}
            </p>
          </div>
        </div>
      </Card>
    </article>
  );
}

export function ProductReviewsSection({ productId }: { productId: number }) {
  const [data, setData] = useState<ProductReviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formRating, setFormRating] = useState(5);
  const [formContent, setFormContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchReviews() {
      setLoading(true);
      try {
        const devReviews = DEV_PRODUCT_REVIEWS[productId] || [];
        const avgRating = devReviews.length > 0
          ? devReviews.reduce((sum, r) => sum + r.rating, 0) / devReviews.length
          : 0;
        const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        devReviews.forEach(r => distribution[r.rating] = (distribution[r.rating] || 0) + 1);

        setData({
          reviews: devReviews,
          averageRating: Math.round(avgRating * 10) / 10,
          totalReviews: devReviews.length,
          ratingDistribution: distribution,
        });
      } catch {
        setError('Không thể tải đánh giá');
      } finally {
        setLoading(false);
      }
    }
    fetchReviews();
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formContent.trim() || formRating === 0) return;
    setSubmitting(true);
    setSubmitError(null);

    await new Promise(resolve => setTimeout(resolve, 1000));

    setSubmitError('Tính năng gửi đánh giá chưa được hỗ trợ bởi backend. Cần triển khai API /api/reviews.');
    setSubmitting(false);
  };

  if (loading) {
    return (
      <section className={sectionSpacing} aria-labelledby="product-reviews-heading">
        <div className={pageContainer}>
          <div className="max-w-3xl mx-auto">
            <h2 id="product-reviews-heading" className="font-display text-2xl font-bold text-white mb-8">Đánh giá sản phẩm</h2>
            <div className="space-y-6" aria-busy="true">
              {[1, 2].map(i => (
                <div key={i} className="animate-pulse space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-zinc-800/50" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/4 bg-zinc-800/50 rounded" />
                      <div className="h-4 w-full bg-zinc-800/50 rounded" />
                    </div>
                  </div>
                  <div className="h-12 w-full bg-zinc-800/50 rounded" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className={sectionSpacing} aria-labelledby="product-reviews-heading">
        <div className={pageContainer}>
          <div className="max-w-3xl mx-auto text-center py-12">
            <h2 id="product-reviews-heading" className="font-display text-2xl font-bold text-white mb-4">Đánh giá sản phẩm</h2>
            <p className="text-zinc-400">{error}</p>
          </div>
        </div>
      </section>
    );
  }

  const reviews = data?.reviews || [];
  const avgRating = data?.averageRating || 0;
  const totalReviews = data?.totalReviews || 0;
  const distribution = data?.ratingDistribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  if (totalReviews === 0) {
    return (
      <section className={sectionSpacing} aria-labelledby="product-reviews-heading">
        <div className={pageContainer}>
          <div className="max-w-3xl mx-auto">
            <h2 id="product-reviews-heading" className="font-display text-2xl font-bold text-white mb-8">Đánh giá sản phẩm</h2>
            <Card variant="default" className="p-12 text-center">
              <Star className="w-16 h-16 mx-auto text-zinc-600 mb-4" aria-hidden="true" />
              <h3 className="font-display text-xl font-bold text-white mb-2">Chưa có đánh giá nào</h3>
              <p className="text-zinc-400 mb-6">Hãy trở thành người đầu tiên chia sẻ trải nghiệm với sản phẩm này!</p>
              <button
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-clay-500 hover:bg-clay-400 text-white font-medium transition-colors"
              >
                <Star className="w-4 h-4" aria-hidden="true" />
                Viết đánh giá đầu tiên
              </button>
            </Card>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={sectionSpacing} aria-labelledby="product-reviews-heading">
      <div className={pageContainer}>
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 id="product-reviews-heading" className="font-display text-2xl font-bold text-white">Đánh giá sản phẩm</h2>
            <button
              onClick={() => setShowForm(!showForm)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800/50 border border-zinc-700 text-zinc-300 hover:border-clay-500 hover:text-white hover:bg-zinc-800 transition-all duration-300 font-medium text-sm"
            >
              <Star className="w-4 h-4" aria-hidden="true" />
              {showForm ? 'Ẩn biểu mẫu' : 'Viết đánh giá'}
            </button>
          </div>

          <Card variant="default" className="p-6 mb-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="text-center lg:text-left">
                <p className="font-display text-6xl font-bold text-white">{avgRating.toFixed(1)}</p>
                <div className="flex items-center justify-center lg:justify-start gap-1 mt-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className={`w-7 h-7 ${star <= Math.round(avgRating) ? 'fill-current text-amber-400' : 'text-zinc-600'}`} aria-hidden="true" />
                  ))}
                </div>
                <p className="text-zinc-400 mt-2">{totalReviews} đánh giá</p>
              </div>
              <div className="space-y-2">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = distribution[star] || 0;
                  const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-3">
                      <span className="text-sm text-zinc-300 w-8 text-right">{star} sao</span>
                      <Star className="w-5 h-5 fill-current text-amber-400 flex-shrink-0" aria-hidden="true" />
                      <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-sm text-zinc-400 w-12 text-right">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>

          {showForm && (
            <Card variant="default" className="p-6 mb-8 animate-fade-in">
              <h3 className="font-display text-lg font-bold text-white mb-4">Viết đánh giá của bạn</h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Đánh giá của bạn</label>
                  <div className="flex gap-1" role="radiogroup" aria-label="Chọn số sao">
                    {[5, 4, 3, 2, 1].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFormRating(star)}
                        className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                          formRating >= star
                            ? 'bg-amber-400 text-white'
                            : 'bg-zinc-800/50 text-zinc-500 hover:bg-zinc-700/50 hover:text-zinc-300'
                        }`}
                        aria-label={`${star} sao${formRating === star ? ', đã chọn' : ''}`}
                        aria-pressed={formRating === star}
                      >
                        <Star className={`w-6 h-6 ${formRating >= star ? 'fill-current' : ''}`} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="review-content" className="block text-sm font-medium text-zinc-300 mb-2">Nội dung đánh giá</label>
                  <textarea
                    id="review-content"
                    value={formContent}
                    onChange={(e) => setFormContent(e.target.value)}
                    rows={4}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-900/50 border border-zinc-700 text-white placeholder-zinc-500 focus:border-clay-500 focus:outline-none focus:ring-1 focus:ring-clay-500 transition-all resize-none"
                    placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm này..."
                    required
                    minLength={10}
                    maxLength={1000}
                  />
                  <p className="text-xs text-zinc-500 mt-1 text-right">{formContent.length}/1000 ký tự</p>
                </div>
                {submitError && (
                  <p className="text-sm text-red-400 bg-red-400/10 p-3 rounded-lg">{submitError}</p>
                )}
                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={submitting || !formContent.trim() || formRating === 0}
                    className="flex-1 px-6 py-3 rounded-xl bg-clay-500 hover:bg-clay-400 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? 'Đang gửi...' : 'Gửi đánh giá'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); setFormContent(''); setFormRating(5); }}
                    className="px-6 py-3 rounded-xl bg-zinc-800/50 border border-zinc-700 text-zinc-300 hover:border-zinc-600 hover:text-white hover:bg-zinc-800 transition-all font-medium"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            </Card>
          )}

          <div className="space-y-6" role="list" aria-label="Danh sách đánh giá">
            {reviews.map((review) => (
              <article key={review.id} className="relative" role="listitem" style={animations.slideUp(0)}>
                <Card variant="default" className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-clay-500 to-clay-600 flex items-center justify-center text-white font-display font-medium text-lg flex-shrink-0">
                      {review.customerName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="flex gap-0.5" aria-label={`Đánh giá ${review.rating} sao`}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star key={star} className={`w-5 h-5 ${star <= review.rating ? 'fill-current text-amber-400' : 'text-zinc-600'}`} aria-hidden="true" />
                          ))}
                        </div>
                        {review.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-500/20 text-green-400 border border-green-500/30">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            Mua đã xác minh
                          </span>
                        )}
                        <time className="text-xs text-zinc-500" dateTime={review.date}>
                          {new Date(review.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                        </time>
                      </div>
                      <p className="text-zinc-300 leading-relaxed">{review.content}</p>
                    </div>
                  </div>
                </Card>
              </article>
            ))}
          </div>

          {totalReviews > 3 && (
            <div className="text-center mt-8">
              <button className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-zinc-800/50 border border-zinc-700 text-zinc-300 hover:border-clay-500 hover:text-white hover:bg-zinc-800 transition-all font-medium">
                Xem thêm đánh giá
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <p className="text-xs text-zinc-500 text-center mt-8">(Chế độ xem trước phát triển - Dữ liệu mẫu cho sản phẩm ID: {productId})</p>
        </div>
      </div>
      </section>
    );
}
