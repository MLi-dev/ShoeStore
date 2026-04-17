'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Package } from 'lucide-react'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/orders/order-status-badge'
import type { Order } from '@/types/order'

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/orders')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setOrders(j?.data ?? []))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="animate-pulse space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-24 bg-gray-100 rounded-xl" />)}</div>

  if (orders.length === 0) {
    return (
      <div className="text-center py-32">
        <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-700">No orders yet</h2>
        <Link href="/products" className="btn-primary mt-6 inline-flex">Start Shopping</Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Your Orders</h1>
      <div className="space-y-4">
        {orders.map((order) => (
          <Link key={order.id} href={`/orders/${order.id}`} className="card p-5 flex flex-wrap items-center gap-4 hover:shadow-md transition-shadow block">
            <div className="flex-1 min-w-0">
              <p className="font-mono text-xs text-gray-400">{order.id}</p>
              <p className="font-semibold text-gray-900 mt-0.5">
                {order.items.length} item{order.items.length !== 1 ? 's' : ''} — ${order.totalAmount.toFixed(2)}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{new Date(order.createdAt).toLocaleDateString()}</p>
            </div>
            <div className="flex items-center gap-2">
              <OrderStatusBadge status={order.orderStatus} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
