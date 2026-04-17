'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Trash2, ShoppingBag } from 'lucide-react'
import { useCart } from '@/hooks/use-cart'

export default function CartPage() {
  const { cart, total, loading, updateItem, removeItem } = useCart()

  if (loading) return <div className="animate-pulse h-64 bg-gray-100 rounded-xl" />

  if (!cart || cart.items.length === 0) {
    return (
      <div className="text-center py-32">
        <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-700">Your cart is empty</h2>
        <p className="text-gray-400 mt-1">Browse our collection and add something you love.</p>
        <Link href="/products" className="btn-primary mt-6 inline-flex">Shop Now</Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Your Cart</h1>

      <div className="card divide-y divide-gray-100 mb-6">
        {cart.items.map((item) => (
          <div key={item.id} className="flex gap-4 p-4">
            <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-100 shrink-0">
              <Image src={item.imageUrl} alt={item.productName} fill className="object-cover" sizes="80px" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900 truncate">{item.productName}</p>
              <p className="text-sm text-gray-400">Size: {item.size}</p>
              <p className="text-brand-700 font-bold mt-1">${item.unitPrice.toFixed(2)}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden text-sm">
                <button
                  onClick={() => updateItem(item.id, item.quantity - 1)}
                  className="px-2 py-1 text-gray-500 hover:bg-gray-50"
                >−</button>
                <span className="px-3 py-1 font-medium">{item.quantity}</span>
                <button
                  onClick={() => updateItem(item.id, item.quantity + 1)}
                  className="px-2 py-1 text-gray-500 hover:bg-gray-50"
                >+</button>
              </div>
              <button onClick={() => removeItem(item.id)} className="text-gray-400 hover:text-red-500">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {total && (
        <div className="card p-6 space-y-3">
          <div className="flex justify-between text-sm text-gray-600">
            <span>Subtotal</span>
            <span>${total.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm text-gray-600">
            <span>Tax (8%)</span>
            <span>${total.tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-bold text-gray-900 border-t border-gray-100 pt-3">
            <span>Total</span>
            <span>${total.total.toFixed(2)}</span>
          </div>
          <Link href="/checkout" className="btn-primary w-full mt-2 py-3 text-base block text-center">
            Proceed to Checkout
          </Link>
        </div>
      )}
    </div>
  )
}
