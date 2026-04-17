'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CreditCard, Wallet, Apple, CheckCircle, AlertCircle } from 'lucide-react'
import { useCart } from '@/hooks/use-cart'
import type { PaymentMethod } from '@/types/order'

const METHODS: { id: PaymentMethod; label: string; icon: React.ReactNode }[] = [
  { id: 'credit_card', label: 'Credit Card', icon: <CreditCard className="w-5 h-5" /> },
  { id: 'paypal', label: 'PayPal', icon: <Wallet className="w-5 h-5" /> },
  { id: 'apple_pay', label: 'Apple Pay', icon: <Apple className="w-5 h-5" /> },
]

export default function CheckoutPage() {
  const router = useRouter()
  const { cart, total, loading, refresh } = useCart()
  const [method, setMethod] = useState<PaymentMethod>('credit_card')
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [orderId, setOrderId] = useState<string | null>(null)

  const place = async () => {
    setPlacing(true)
    setError(null)
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentMethod: method }),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error?.message ?? 'Checkout failed. Please try again.')
      } else {
        setSuccess(true)
        setOrderId(json.data.id)
        await refresh()
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setPlacing(false)
    }
  }

  if (loading) return <div className="animate-pulse h-64 bg-gray-100 rounded-xl" />

  if (success && orderId) {
    return (
      <div className="max-w-md mx-auto text-center py-20">
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900">Order Placed!</h2>
        <p className="text-gray-500 mt-2">Your order <span className="font-mono text-sm">{orderId}</span> has been confirmed.</p>
        <div className="flex gap-3 justify-center mt-8">
          <button onClick={() => router.push(`/orders/${orderId}`)} className="btn-primary">View Order</button>
          <button onClick={() => router.push('/products')} className="btn-secondary">Keep Shopping</button>
        </div>
      </div>
    )
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="text-center py-24 text-gray-400">
        <p>Your cart is empty. <a href="/products" className="text-brand-600 underline">Shop now</a></p>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Checkout</h1>

      {/* Order summary */}
      <div className="card p-5 mb-5">
        <h2 className="font-semibold text-gray-700 mb-3">Order Summary</h2>
        <div className="space-y-2">
          {cart.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-gray-600">{item.productName} × {item.quantity} <span className="text-gray-400">(sz {item.size})</span></span>
              <span className="font-medium">${(item.unitPrice * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>
        {total && (
          <div className="border-t border-gray-100 mt-3 pt-3 space-y-1">
            <div className="flex justify-between text-sm text-gray-500"><span>Tax</span><span>${total.tax.toFixed(2)}</span></div>
            <div className="flex justify-between font-bold text-gray-900"><span>Total</span><span>${total.total.toFixed(2)}</span></div>
          </div>
        )}
      </div>

      {/* Payment method */}
      <div className="card p-5 mb-5">
        <h2 className="font-semibold text-gray-700 mb-3">Payment Method</h2>
        <div className="space-y-2">
          {METHODS.map((m) => (
            <label key={m.id} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${method === m.id ? 'border-brand-500 bg-brand-50' : 'border-gray-200 hover:border-gray-300'}`}>
              <input type="radio" name="payment" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} className="accent-brand-600" />
              <span className="text-gray-600">{m.icon}</span>
              <span className="font-medium text-gray-800">{m.label}</span>
            </label>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-4 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      <button onClick={place} disabled={placing} className="btn-primary w-full py-3 text-base">
        {placing ? 'Placing Order…' : `Place Order · $${total?.total.toFixed(2) ?? '–'}`}
      </button>
    </div>
  )
}
