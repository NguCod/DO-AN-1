import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { ArrowRight, Plus, Minus, Trash2, CheckCircle } from 'lucide-react'
import { fetchCart, deleteCartItem, updateCartItemQuantity } from '../../services/api'
import { useUser } from '../../context/UserContext'
import { formatVND, parsePrice, pageContainer } from '../../lib/design'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'

export function CartView() {
  const { isAuthenticated } = useUser()
  const [cartItems, setCartItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  const loadCart = async () => {
    if (!token) return
    setLoading(true)
    try {
      const cart = await fetchCart(token)
      const items = (cart.items || []).map((item: any) => ({
        ...item,
        product: {
          ...item.product,
          price: parsePrice(item.priceAtTime)
        }
      }))
      setCartItems(items)
    } catch (e) {
      console.error('Failed to load cart', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCart()
  }, [isAuthenticated])

  const updateQuantity = async (itemId: number, newQty: number) => {
    if (!token) return
    if (newQty <= 0) {
      await deleteCartItem(token, itemId)
      setCartItems(prev => prev.filter(i => i.id !== itemId))
      return
    }
    try {
      const updated = await updateCartItemQuantity(token, itemId, newQty)
      const items = (updated.items || []).map((item: any) => ({
        ...item,
        product: { ...item.product, price: parsePrice(item.priceAtTime) }
      }))
      setCartItems(items)
    } catch (e) {
      console.error('Update quantity failed', e)
    }
  }

  const removeFromCart = async (itemId: number) => {
    if (!token) return
    await deleteCartItem(token, itemId)
    setCartItems(prev => prev.filter(i => i.id !== itemId))
  }

  const handleCheckout = () => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    navigate('/checkout')
  }

  const totalAmount = cartItems.reduce((sum, item) => sum + (item.product?.price || 0) * item.quantity, 0)
  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0)

  if (loading) {
    return (
      <div className={pageContainer} style={{ paddingTop: '4rem' }}>
        <div className="max-w-4xl mx-auto">
          <div className="space-y-6">
            <div className="h-8 w-48 bg-zinc-800/50 rounded animate-pulse" />
            <div className="h-32 bg-zinc-800/50 rounded animate-pulse" />
            <div className="h-12 bg-zinc-800/50 rounded animate-pulse" />
          </div>
        </div>
      </div>
    )
  }

  if (cartItems.length === 0) {
    return (
      <div className={pageContainer} style={{ paddingTop: '4rem' }}>
        <div className="max-w-md mx-auto text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 flex items-center justify-center">
            <svg className="w-12 h-12 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4m0 0l-3 3m3-3l3 3m9-9V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4m0 0l3 3m-3-3l-3-3m15.732 7.732L12 18.896l-3.732-3.732M18 12a6 6 0 11-12 0 6 6 0 0112 0z" />
            </svg>
          </div>
          <h1 className="font-display text-3xl font-bold text-white mb-3">Giỏ hàng trống</h1>
          <p className="text-zinc-400 text-lg mb-8 max-w-sm mx-auto">Chưa có sản phẩm nào trong giỏ hàng của bạn. Hãy khám phá bộ sưu tập vợt cầu lông chính hãng ngay hôm nay!</p>
          <Button size="lg" onClick={() => navigate('/products')} rightIcon={<ArrowRight className="w-5 h-5" />}>
            Tiếp tục mua sắm
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className={pageContainer} style={{ paddingTop: '4rem' }}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="mb-8">
          <h1 className="font-display text-3xl font-bold text-white mb-2">Giỏ hàng</h1>
          <p className="text-zinc-400">{totalItems} sản phẩm</p>
        </header>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <Card variant="default" className="p-0 overflow-hidden">
              <div className="divide-y divide-zinc-800/50">
                {cartItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 p-6 hover:bg-zinc-900/30 transition-colors"
                  >
                    <Link
                      to={`/product/${item.product?.id}`}
                      className="relative w-24 h-24 flex-shrink-0 rounded-xl overflow-hidden bg-zinc-900/50 border border-zinc-800/50"
                    >
                      <img
                        src={item.product?.imageUrl}
                        alt={item.product?.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product/${item.product?.id}`}
                        className="block"
                      >
                        <h3 className="font-medium text-white mb-1 truncate">{item.product?.name}</h3>
                        <p className="text-sm text-zinc-400">{item.product?.brand?.name}</p>
                      </Link>

                      <div className="flex items-center gap-4 mt-4">
                        <div className="flex items-center border border-zinc-700 rounded-xl overflow-hidden bg-zinc-900/50">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="w-10 h-10 flex items-center justify-center hover:bg-zinc-700/50 text-white transition-colors"
                            aria-label="Giảm số lượng"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-12 text-center font-display text-base font-bold text-white border-x border-zinc-700">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="w-10 h-10 flex items-center justify-center hover:bg-zinc-700/50 text-white transition-colors"
                            aria-label="Tăng số lượng"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        <span className="ml-auto font-display text-lg font-bold text-clay-400 whitespace-nowrap">
                          {formatVND(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="flex-shrink-0 w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 hover:bg-red-500/20 hover:border-red-500/50 transition-all"
                      aria-label="Xóa sản phẩm"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>

            {/* Continue Shopping */}
            <div className="mt-6 text-center">
              <Button variant="ghost" onClick={() => navigate('/products')} leftIcon={<ArrowRight className="w-4 h-4" />}>
                Tiếp tục mua sắm
              </Button>
            </div>
          </div>

          {/* Order Summary */}
          <div>
            <Card variant="elevated" className="p-6 sticky top-24">
              <h2 className="font-display text-xl font-bold text-white mb-6">Tổng đơn hàng</h2>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-400">Tạm tính ({totalItems} sản phẩm)</span>
                  <span className="font-medium text-white">{formatVND(totalAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-400">Phí vận chuyển</span>
                  <span className="font-medium text-clay-400 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" />
                    Miễn phí
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-400">Giảm giá</span>
                  <span className="font-medium text-zinc-400">0 VNĐ</span>
                </div>
              </div>

              <div className="border-t border-zinc-800 pt-4 mb-6">
                <div className="flex justify-between text-lg font-display font-bold">
                  <span>Tổng cộng</span>
                  <span className="text-clay-400">{formatVND(totalAmount)}</span>
                </div>
              </div>

              <Button
                size="lg"
                fullWidth
                onClick={handleCheckout}
                rightIcon={<ArrowRight className="w-5 h-5" />}
              >
                Tiến hành thanh toán
              </Button>

              <p className="text-center text-xs text-zinc-500 mt-4">
                Hoặc{' '}
                <button onClick={() => navigate('/products')} className="text-clay-500 hover:text-clay-400 underline">
                  tiếp tục mua sắm
                </button>
              </p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}