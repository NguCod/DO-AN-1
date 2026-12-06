import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useUser } from '../../context/UserContext';
import { placeOrder } from '../../services/api';
import { formatVND, pageContainer } from '../../lib/design';
import { ArrowRight, CheckCircle, MapPin, CreditCard, Truck, Shield, RotateCcw } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';

export function Checkout() {
  const { cartItems, totalAmount, clearCart, loading: cartLoading } = useCart();
  const { isAuthenticated } = useUser();
  const navigate = useNavigate();
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    } else if (!cartLoading && cartItems.length === 0) {
      navigate('/cart');
    }
  }, [isAuthenticated, cartLoading, cartItems.length, navigate]);

  const handlePlaceOrder = async () => {
    if (!isAuthenticated || cartItems.length === 0) return;

    if (shippingAddress.trim().length === 0) {
      setError('Vui lòng nhập địa chỉ giao hàng.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Chưa đăng nhập. Vui lòng đăng nhập lại.');
        setLoading(false);
        return;
      }
      await placeOrder(token, shippingAddress.trim());
      clearCart();
      navigate('/orders');
    } catch (err: any) {
      setError(err.message || 'Đặt hàng thất bại');
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated || cartLoading) {
    return (
      <div className={pageContainer} style={{ paddingTop: '4rem' }}>
        <div className="max-w-xl mx-auto text-center py-12">
          <div className="animate-spin w-12 h-12 border-4 border-clay-500/20 border-t-clay-500 rounded-full mx-auto mb-4" />
          <p className="text-zinc-400">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return null;
  }

  return (
    <div className={pageContainer} style={{ paddingTop: '4rem' }}>
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <header className="mb-8">
          <h1 className="font-display text-3xl font-bold text-white mb-2">Thanh toán</h1>
          <p className="text-zinc-400">Kiểm tra đơn hàng và hoàn tất thanh toán</p>
        </header>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Order Summary */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Items */}
            <Card variant="elevated" className="p-6">
              <h2 className="font-display text-xl font-bold text-white mb-6 flex items-center gap-2">
                <svg className="w-6 h-6 text-clay-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4m0 0l-3 3m3-3l3 3m9-9V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4m0 0l3 3m-3-3l-3-3m15.732 7.732L12 18.896l-3.732-3.732M18 12a6 6 0 11-12 0 6 6 0 0112 0z" /></svg>
                Thông tin đơn hàng ({cartItems.length} sản phẩm)
              </h2>

              <div className="space-y-4">
                {cartItems.map((item) => (
                  <div key={item.productId} className="flex gap-4">
                    <div className="w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-zinc-900/50 border border-zinc-800">
                      <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white truncate">{item.product.name}</p>
                      <p className="text-sm text-zinc-400">Số lượng: {item.quantity}</p>
                    </div>
                    <span className="font-display font-bold text-white whitespace-nowrap">
                      {formatVND(item.product.price * item.quantity)}
                    </span>
                  </div>
                ))}

                <div className="border-t border-zinc-800 pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-400">Tạm tính</span>
                    <span className="font-medium text-white">{formatVND(totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-400 flex items-center gap-2">
                      <Truck className="w-4 h-4" />
                      Phí vận chuyển
                    </span>
                    <span className="font-medium text-clay-400 flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" />
                      Miễn phí
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Shipping Address */}
            <Card variant="elevated" className="p-6">
              <h2 className="font-display text-xl font-bold text-white mb-6 flex items-center gap-2">
                <MapPin className="w-6 h-6 text-clay-400" />
                Địa chỉ giao hàng
              </h2>

              <Input
                type="text"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Nhập địa chỉ giao hàng của bạn (số nhà, đường, phường, quận, thành phố)"
                label="Địa chỉ giao hàng *"
                error={error && !loading ? '' : undefined}
              />
            </Card>

            {/* Payment Method */}
            <Card variant="elevated" className="p-6">
              <h2 className="font-display text-xl font-bold text-white mb-6 flex items-center gap-2">
                <CreditCard className="w-6 h-6 text-clay-400" />
                Phương thức thanh toán
              </h2>

              <div className="space-y-3">
                <label className="flex items-center gap-4 p-4 rounded-xl bg-zinc-900/50 border border-zinc-800 hover:border-clay-500/50 cursor-pointer transition-all">
                  <input
                    type="radio"
                    name="payment"
                    value="COD"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="w-5 h-5 accent-clay-500"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-white">Thanh toán khi nhận hàng (COD)</p>
                    <p className="text-sm text-zinc-400">Thanh toán tiền mặt khi nhận hàng</p>
                  </div>
                </label>

                {/* Placeholder for future payment methods */}
                <label className="flex items-center gap-4 p-4 rounded-xl bg-zinc-900/50 border border-zinc-800/50 cursor-not-allowed opacity-50">
                  <input
                    type="radio"
                    name="payment"
                    value="CreditCard"
                    disabled
                    className="w-5 h-5 accent-clay-500"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-white">Thẻ tín dụng / ghi nợ</p>
                    <p className="text-sm text-zinc-400">Sắp ra mắt</p>
                  </div>
                </label>
              </div>
            </Card>
          </div>

          {/* Order Total & Submit */}
          <div>
            <Card variant="elevated" className="p-6 sticky top-24">
              <h2 className="font-display text-xl font-bold text-white mb-6">Tổng thanh toán</h2>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-400">Tổng sản phẩm</span>
                  <span className="font-medium text-white">{formatVND(totalAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-400">Vận chuyển</span>
                  <span className="font-medium text-clay-400">Miễn phí</span>
                </div>
              </div>

              <div className="border-t border-zinc-800 pt-4 mb-6">
                <div className="flex justify-between text-xl font-display font-bold">
                  <span>Tổng cộng</span>
                  <span className="text-clay-400">{formatVND(totalAmount)}</span>
                </div>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm" role="alert">
                  {error}
                </div>
              )}

              <Button
                size="lg"
                fullWidth
                onClick={handlePlaceOrder}
                disabled={loading || !shippingAddress.trim()}
                isLoading={loading}
                rightIcon={!loading ? <ArrowRight className="w-5 h-5" /> : undefined}
              >
                {loading ? 'Đang đặt hàng...' : 'Xác nhận đặt hàng'}
              </Button>

              <p className="text-center text-xs text-zinc-500 mt-4">
                Bấm nút đồng ý với <a href="#" className="text-clay-400 hover:underline">Điều khoản</a> và <a href="#" className="text-clay-400 hover:underline">Chính sách bảo mật</a>
              </p>
            </Card>

            {/* Security badges */}
            <div className="mt-6 grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-zinc-900/50 border border-zinc-800">
                <Shield className="w-5 h-5 mx-auto text-clay-400 mb-1" />
                <p className="text-xs text-zinc-400">Bảo mật SSL</p>
              </div>
              <div className="p-3 rounded-xl bg-zinc-900/50 border border-zinc-800">
                <CheckCircle className="w-5 h-5 mx-auto text-blue-400 mb-1" />
                <p className="text-xs text-zinc-400">Đảm bảo chất lượng</p>
              </div>
              <div className="p-3 rounded-xl bg-zinc-900/50 border border-zinc-800">
                <RotateCcw className="w-5 h-5 mx-auto text-purple-400 mb-1" />
                <p className="text-xs text-zinc-400">Đổi trả 30 ngày</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}