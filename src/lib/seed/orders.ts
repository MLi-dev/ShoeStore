import type { Order } from '@/types/order'

export const SEED_ORDERS: Order[] = [
  {
    id: 'order_001',
    userId: 'user_alice',
    items: [
      { productId: 'prod_002', productName: 'Ultraboost 22', size: '9', quantity: 1, unitPrice: 179.99 },
      { productId: 'prod_015', productName: 'Performance Running Socks 3-Pack', size: 'M', quantity: 2, unitPrice: 19.99 },
    ],
    totalAmount: 219.97,
    paymentMethod: 'credit_card',
    paymentStatus: 'paid',
    orderStatus: 'shipped',
    transactionId: 'txn_seed_001',
    createdAt: '2026-03-10T14:22:00Z',
    updatedAt: '2026-03-12T08:00:00Z',
  },
  {
    id: 'order_002',
    userId: 'user_alice',
    items: [
      { productId: 'prod_005', productName: 'Stan Smith', size: '8', quantity: 1, unitPrice: 89.99 },
    ],
    totalAmount: 89.99,
    paymentMethod: 'paypal',
    paymentStatus: 'paid',
    orderStatus: 'paid',
    transactionId: 'txn_seed_002',
    createdAt: '2026-04-01T11:00:00Z',
    updatedAt: '2026-04-01T11:05:00Z',
  },
  {
    id: 'order_003',
    userId: 'user_bob',
    items: [
      { productId: 'prod_009', productName: 'LeBron 21', size: '11', quantity: 1, unitPrice: 199.99 },
    ],
    totalAmount: 199.99,
    paymentMethod: 'apple_pay',
    paymentStatus: 'refunded',
    orderStatus: 'canceled',
    transactionId: 'txn_seed_003',
    cancellationReason: 'Customer requested cancellation',
    createdAt: '2026-03-20T16:45:00Z',
    updatedAt: '2026-03-21T09:00:00Z',
  },
]
