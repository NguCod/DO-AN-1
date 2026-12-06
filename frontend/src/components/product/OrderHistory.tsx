import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Package, ChevronDown } from 'lucide-react'
import { fetchOrders } from '../../services/api'
import { useUser } from '../../context/UserContext'
import { formatVND, parsePrice, pageContainer, statusStyles, statusLabels } from '../../lib/design'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Badge } from '../ui/Badge'

export function OrderHistory() {
  const { isAuthenticated } = useUser()
  const navigate = useNavigate()
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set())
  const token = localStorage.getItem('token')

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    loadOrders()
  }, [isAuthenticated])

  const loadOrders = async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await fetchOrders(token)
      setOrders(Array.isArray(data) ? data : [])
    } catch (e) {
      console.error('Failed to load orders', e)
      setOrders([])
    } finally {
      setLoading(false)
    }
  }

  const toggleOrder = (orderId: string) => {
    setExpandedOrders(prev => {
      const next = new Set(prev)
      if (next.has(orderId)) next.delete(orderId)
      else next.add(orderId)
      return next
    })
  }

  if (loading) {
    return (
      <div className={pageContainer} style={{ paddingTop: '4rem' }}>
        <div className="max-w-4xl mx-auto">
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="animate-spin w-10 h-10 border-4 border-clay-500/20 border-t-clay-500 rounded-full" />
              <div>
                <div className="h-8 w-48 bg-zinc-800/50 rounded animate-pulse" />
                <div className="h-4 w-64 bg-zinc-800/50 rounded animate-pulse mt-2" />
              </div>
            </div>
            <div className="h-32 bg-zinc-800/50 rounded animate-pulse" />
          </div>
        </div>
      </div>
    )
  }

  if (orders.length === 0) {
    return (
      <div className={pageContainer} style={{ paddingTop: '4rem' }}>
        <div className="max-w-md mx-auto text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 flex items-center justify-center">
            <Package className="w-12 h-12 text-zinc-500" />
          </div>
          <h1 className="font-display text-3xl font-bold text-white mb-3">Chưa có đơn hàng</h1>
          <p className="text-zinc-400 text-lg mb-8 max-w-sm mx-auto">Bạn chưa đặt đơn hàng nào. Hãy khám phá bộ sưu tập vợt cầu lông chính hãng ngay hôm nay!</p>
          <Button size="lg" onClick={() => navigate('/products')} rightIcon={<ArrowRight className="w-5 h-5" />}>
            Mua sắm ngay
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className={pageContainer} style={{ paddingTop: '4rem' }}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => navigate('/')} className="p-2 rounded-xl bg-zinc-900/50 border border-zinc-800 text-zinc-400 hover:text-white hover:border-clay-500/50 transition-all" aria-label="Quay lại">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-3xl font-bold text-white">Lịch sử đơn hàng</h1>
              <p className="text-zinc-400">{orders.length} đơn hàng</p>
            </div>
          </div>
        </header>

        {/* Orders List */}
        <div className="space-y-4" role="list" aria-label="Danh sách đơn hàng">
          {orders.map((order) => {
            const isExpanded = expandedOrders.has(String(order.id))
            return (
              <Card
                key={order.id}
                variant="interactive"
                className="overflow-hidden"
              >
                {/* Order Header - Always visible */}
                <button
                  onClick={() => toggleOrder(String(order.id))}
                  className="w-full p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-left"
                  aria-expanded={isExpanded}
                  aria-controls={`order-details-${order.id}`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-clay-500/10 flex items-center justify-center flex-shrink-0">
                      <Package className="w-6 h-6 text-clay-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-zinc-400">Đơn #</span>
                        <span className="font-display text-xl font-bold text-white">{order.id}</span>
                      </div>
                      <p className="text-sm text-zinc-400">
                        {new Date(order.createdAt).toLocaleString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Badge
                        type="default"
                        className={statusStyles[order.status] || statusStyles.pending}
                      >
                        {statusLabels[order.status] || order.status}
                      </Badge>
                    </div>
                    <div className="font-display text-xl font-bold text-clay-400 whitespace-nowrap">
                      {formatVND(parsePrice(order.totalAmount))}
                    </div>
                    <div className="flex-shrink-0 transition-transform duration-200" style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0)' }}>
                      <ChevronDown className="w-5 h-5 text-zinc-400" />
                    </div>
                  </div>
                </button>

                {/* Order Details - Expandable */}
                <div
                  id={`order-details-${order.id}`}
                  className={`overflow-hidden transition-all duration-300 ease-out ${isExpanded ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}
                  role="region"
                  aria-label={`Chi tiết đơn hàng ${order.id}`}
                >
                  <div className="px-6 pb-6 border-t border-zinc-800/50">
                    <div className="grid sm:grid-cols-3 gap-6 mb-6">
                      {order.shippingAddress && (
                        <div className="sm:col-span-2">
                          <h4 className="font-display text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Địa chỉ giao hàng</h4>
                          <p className="text-white">{order.shippingAddress}</p>
                        </div>
                      )}
                      <div>
                        <h4 className="font-display text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Trạng thái</h4>
                        <div className="flex items-center gap-2">
                          <Badge
                            type="default"
                            className={statusStyles[order.status] || statusStyles.pending}
                          >
                            {statusLabels[order.status] || order.status}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-zinc-800/50 pt-4">
                      <h4 className="font-display text-xs font-bold text-zinc-400 uppercase tracking-wider mb-4">Sản phẩm trong đơn</h4>
                      <div className="space-y-3">
                        {(order.items || []).map((item: any) => (
                          <div key={item.id} className="flex gap-4">
                            <div className="w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-zinc-900/50 border border-zinc-800">
                              <img src={item.product?.imageUrl} alt={item.product?.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-white truncate">{item.product?.name || 'Sản phẩm'}</p>
                              <p className="text-sm text-zinc-400">Số lượng: {item.quantity}</p>
                            </div>
                            <span className="font-display font-bold text-white whitespace-nowrap">
                              {formatVND(parsePrice(item.priceAtTime))}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-zinc-800/50 pt-4 mt-4 flex items-center justify-between">
                      <span className="font-display text-lg font-bold text-white">Tổng cộng</span>
                      <span className="font-display text-2xl font-bold text-clay-400">
                        {formatVND(parsePrice(order.totalAmount))}
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>

        {/* Back to shopping */}
        <div className="mt-8 text-center">
          <Button variant="outline" onClick={() => navigate('/products')} leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Tiếp tục mua sắm
          </Button>
        </div>
      </div>
    </div>
  )
}