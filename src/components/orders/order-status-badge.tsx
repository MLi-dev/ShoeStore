import { clsx } from 'clsx'
import type { OrderStatus, PaymentStatus } from '@/types/order'

const ORDER_COLORS: Record<OrderStatus, string> = {
  placed: 'bg-yellow-100 text-yellow-700',
  paid: 'bg-blue-100 text-blue-700',
  processing: 'bg-indigo-100 text-indigo-700',
  shipped: 'bg-green-100 text-green-700',
  canceled: 'bg-red-100 text-red-600',
  returned: 'bg-gray-100 text-gray-600',
}

const PAYMENT_COLORS: Record<PaymentStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  paid: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-600',
  refunded: 'bg-gray-100 text-gray-600',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={clsx('badge font-medium capitalize', ORDER_COLORS[status])}>
      {status}
    </span>
  )
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={clsx('badge font-medium capitalize', PAYMENT_COLORS[status])}>
      {status}
    </span>
  )
}
