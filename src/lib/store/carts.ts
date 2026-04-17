import type { Cart, CartItem } from '@/types/cart'
import { generateId } from '@/lib/utils/id'

declare global {
  // eslint-disable-next-line no-var
  var __cartStore: Map<string, Cart> | undefined
}

function getStore(): Map<string, Cart> {
  if (!globalThis.__cartStore) {
    globalThis.__cartStore = new Map()
  }
  return globalThis.__cartStore
}

export const CartStore = {
  get: (userId: string): Cart => {
    const store = getStore()
    if (!store.has(userId)) {
      store.set(userId, { userId, items: [], updatedAt: new Date().toISOString() })
    }
    return store.get(userId)!
  },
  addItem: (userId: string, item: Omit<CartItem, 'id'>): Cart => {
    const cart = CartStore.get(userId)
    const existing = cart.items.find(
      (i) => i.productId === item.productId && i.size === item.size,
    )
    if (existing) {
      existing.quantity += item.quantity
    } else {
      cart.items.push({ ...item, id: generateId('ci') })
    }
    cart.updatedAt = new Date().toISOString()
    return cart
  },
  updateItem: (userId: string, itemId: string, quantity: number): Cart | null => {
    const cart = CartStore.get(userId)
    const item = cart.items.find((i) => i.id === itemId)
    if (!item) return null
    if (quantity <= 0) {
      cart.items = cart.items.filter((i) => i.id !== itemId)
    } else {
      item.quantity = quantity
    }
    cart.updatedAt = new Date().toISOString()
    return cart
  },
  removeItem: (userId: string, itemId: string): Cart | null => {
    const cart = CartStore.get(userId)
    const before = cart.items.length
    cart.items = cart.items.filter((i) => i.id !== itemId)
    if (cart.items.length === before) return null
    cart.updatedAt = new Date().toISOString()
    return cart
  },
  clear: (userId: string): void => {
    const store = getStore()
    store.set(userId, { userId, items: [], updatedAt: new Date().toISOString() })
  },
}
