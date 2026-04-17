'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/orders/order-status-badge'
import type { Order } from '@/types/order'

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionMsg, setActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [acting, setActing] = useState(false)

  const load = () =>
    fetch(`/api/orders/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setOrder(j?.data ?? null))
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [id])

  const doAction = async (action: 'cancel' | 'return') => {
    setActing(true)
    setActionMsg(null)
    const res = await fetch(`/api/orders/${id}/${action}`, { method: 'POST' })
    const json = await res.json()
    if (res.ok) {
      setOrder(json.data)
      setActionMsg({ type: 'success', text: action === 'cancel' ? 'Order canceled successfully.' : 'Return initiated successfully.' })
    } else {
      setActionMsg({ type: 'error', text: json.error?.message ?? 'Action failed.' })
    }
    setActing(false)
  }

  if (loading) return <div className="animate-pulse h-64 bg-gray-100 rounded-xl" />
  if (!order) return <p className="text-center py-24 text-gray-400">Order not found.</p>

  const canCancel = ['placed', 'paid', 'processing'].includes(order.orderStatus)
  const canReturn = order.orderStatus === 'shipped'

  return (
    <div className="max-w-2xl mx-auto">
      <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-gray-500 hover:text-brand-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Orders
      </button>

      <div className="card p-6 mb-4">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <p className="text-xs text-gray-400 font-mono">{order.id}</p>
            <p className="text-sm text-gray-400">{new Date(order.createdAt).toLocaleString()}</p>
          </div>
          <div className="flex gap-2">
            <OrderStatusBadge status={order.orderStatus} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {order.items.map((item, i) => (
            <div key={i} className="py-3 flex justify-between text-sm">
              <div>
                <p className="font-medium text-gray-900">{item.productName}</p>
                <p className="text-gray-400">Size {item.size} × {item.quantity}</p>
              </div>
              <p className="font-semibold">${(item.unitPrice * item.quantity).toFixed(2)}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-100 pt-4 mt-2 flex justify-between font-bold text-gray-900">
          <span>Total</span>
          <span>${order.totalAmount.toFixed(2)}</span>
        </div>

        <div className="mt-2 text-sm text-gray-400 capitalize">
          Payment: {order.paymentMethod.replace('_', ' ')}
        </div>
      </div>

      {actionMsg && (
        <div className={`flex items-start gap-2 rounded-lg p-4 mb-4 text-sm border ${actionMsg.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
          {actionMsg.type === 'success' ? <CheckCircle className="w-4 h-4 mt-0.5 shrink-0" /> : <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />}
          {actionMsg.text}
        </div>
      )}

      <div className="flex gap-3">
        {canCancel && (
          <button onClick={() => doAction('cancel')} disabled={acting} className="btn-danger">
            {acting ? 'Canceling…' : 'Cancel Order'}
          </button>
        )}
        {canReturn && (
          <button onClick={() => doAction('return')} disabled={acting} className="btn-secondary">
            {acting ? 'Processing…' : 'Request Return'}
          </button>
        )}
      </div>
    </div>
  )
}
