'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Cart, CartTotal } from '@/types/cart'
import { toast } from 'sonner'

interface CartResponse {
  cart: Cart
  total: CartTotal
}

export function useCart() {
  const [data, setData] = useState<CartResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/cart')
      if (res.ok) {
        const json = await res.json()
        setData(json.data)
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const addItem = async (productId: string, size: string, quantity: number) => {
    const res = await fetch('/api/cart/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, size, quantity }),
    })
    if (res.ok) {
      await refresh()
      toast.success('Added to cart')
    } else {
      const err = await res.json()
      toast.error(err.error?.message ?? 'Failed to add to cart')
    }
    return res.ok
  }

  const updateItem = async (itemId: string, quantity: number) => {
    const res = await fetch(`/api/cart/items/${itemId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity }),
    })
    if (res.ok) await refresh()
    return res.ok
  }

  const removeItem = async (itemId: string) => {
    const res = await fetch(`/api/cart/items/${itemId}`, { method: 'DELETE' })
    if (res.ok) {
      await refresh()
      toast.success('Item removed')
    }
    return res.ok
  }

  return {
    cart: data?.cart ?? null,
    total: data?.total ?? null,
    loading,
    refresh,
    addItem,
    updateItem,
    removeItem,
    itemCount: data?.total.itemCount ?? 0,
  }
}
