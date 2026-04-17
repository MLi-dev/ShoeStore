import type { Product } from '@/types/product'
import { SEED_PRODUCTS } from '@/lib/seed/products'

declare global {
  // eslint-disable-next-line no-var
  var __productStore: Map<string, Product> | undefined
}

function getStore(): Map<string, Product> {
  if (!globalThis.__productStore) {
    globalThis.__productStore = new Map(SEED_PRODUCTS.map((p) => [p.id, p]))
  }
  return globalThis.__productStore
}

export const ProductStore = {
  findById: (id: string): Product | undefined => getStore().get(id),
  list: (): Product[] => [...getStore().values()],
  search: (query: {
    q?: string
    category?: string
    brand?: string
    minPrice?: number
    maxPrice?: number
  }): Product[] => {
    let results = [...getStore().values()]
    if (query.q) {
      const lower = query.q.toLowerCase()
      results = results.filter(
        (p) =>
          p.name.toLowerCase().includes(lower) ||
          p.description.toLowerCase().includes(lower) ||
          p.tags.some((t: string) => t.toLowerCase().includes(lower)) ||
          p.brand.toLowerCase().includes(lower),
      )
    }
    if (query.category) {
      results = results.filter((p) => p.category === query.category)
    }
    if (query.brand) {
      results = results.filter((p) => p.brand.toLowerCase() === query.brand!.toLowerCase())
    }
    if (query.minPrice !== undefined) {
      results = results.filter((p) => p.unitPrice >= query.minPrice!)
    }
    if (query.maxPrice !== undefined) {
      results = results.filter((p) => p.unitPrice <= query.maxPrice!)
    }
    return results
  },
  decrementInventory: (productId: string, size: string, qty: number): boolean => {
    const store = getStore()
    const product = store.get(productId)
    if (!product) return false
    const variant = product.variants.find((v) => v.size === size)
    if (!variant || variant.stock < qty) return false
    variant.stock -= qty
    product.inventory -= qty
    store.set(productId, { ...product })
    return true
  },
  incrementInventory: (productId: string, size: string, qty: number): void => {
    const store = getStore()
    const product = store.get(productId)
    if (!product) return
    const variant = product.variants.find((v) => v.size === size)
    if (variant) {
      variant.stock += qty
      product.inventory += qty
      store.set(productId, { ...product })
    }
  },
}
