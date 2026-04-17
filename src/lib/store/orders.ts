import type { Order, OrderStatus } from '@/types/order'
import { SEED_ORDERS } from '@/lib/seed/orders'

declare global {
  // eslint-disable-next-line no-var
  var __orderStore: Map<string, Order> | undefined
}

function getStore(): Map<string, Order> {
  if (!globalThis.__orderStore) {
    globalThis.__orderStore = new Map(SEED_ORDERS.map((o) => [o.id, o]))
  }
  return globalThis.__orderStore
}

export const OrderStore = {
  findById: (id: string): Order | undefined => getStore().get(id),
  listByUser: (userId: string): Order[] =>
    [...getStore().values()]
      .filter((o) => o.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  create: (order: Order): Order => {
    getStore().set(order.id, order)
    return order
  },
  updateStatus: (id: string, orderStatus: OrderStatus): Order | null => {
    const store = getStore()
    const order = store.get(id)
    if (!order) return null
    const updated = { ...order, orderStatus, updatedAt: new Date().toISOString() }
    store.set(id, updated)
    return updated
  },
  update: (id: string, patch: Partial<Order>): Order | null => {
    const store = getStore()
    const order = store.get(id)
    if (!order) return null
    const updated = { ...order, ...patch, updatedAt: new Date().toISOString() }
    store.set(id, updated)
    return updated
  },
}
