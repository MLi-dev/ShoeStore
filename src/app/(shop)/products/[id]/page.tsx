'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import { ShoppingCart, ArrowLeft, Tag } from 'lucide-react'
import { useCart } from '@/hooks/use-cart'
import type { Product } from '@/types/product'

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { addItem } = useCart()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [qty, setQty] = useState(1)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    fetch(`/api/products/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setProduct(j?.data ?? null))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="animate-pulse h-96 bg-gray-100 rounded-xl" />
  if (!product) return <p className="text-center py-24 text-gray-400">Product not found.</p>

  const variant = product.variants.find((v) => v.size === selectedSize)
  const canAdd = !!selectedSize && (variant?.stock ?? 0) > 0

  const handleAdd = async () => {
    if (!selectedSize) return
    setAdding(true)
    await addItem(product.id, selectedSize, qty)
    setAdding(false)
  }

  return (
    <div>
      <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-gray-500 hover:text-brand-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="grid md:grid-cols-2 gap-10">
        {/* Image */}
        <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100">
          <Image src={product.imageUrl} alt={product.name} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
        </div>

        {/* Info */}
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-sm font-medium text-gray-400 uppercase tracking-wide">{product.brand}</p>
            <h1 className="text-3xl font-bold text-gray-900 mt-1">{product.name}</h1>
            <p className="text-2xl font-bold text-brand-700 mt-2">${product.unitPrice.toFixed(2)}</p>
          </div>

          <p className="text-gray-600 leading-relaxed">{product.description}</p>

          {/* Tags */}
          <div className="flex flex-wrap gap-2">
            {product.tags.map((t) => (
              <span key={t} className="flex items-center gap-1 text-xs badge bg-gray-100 text-gray-500">
                <Tag className="w-3 h-3" />{t}
              </span>
            ))}
          </div>

          {/* Size picker */}
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">Size</p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => (
                <button
                  key={v.size}
                  disabled={v.stock === 0}
                  onClick={() => setSelectedSize(v.size)}
                  className={`w-12 h-12 rounded-lg border text-sm font-medium transition-colors
                    ${v.stock === 0 ? 'border-gray-200 text-gray-300 line-through cursor-not-allowed' :
                      selectedSize === v.size
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-gray-300 text-gray-700 hover:border-brand-400'}`}
                >
                  {v.size}
                </button>
              ))}
            </div>
            {selectedSize && variant && variant.stock <= 5 && variant.stock > 0 && (
              <p className="text-xs text-orange-500 mt-1">Only {variant.stock} left!</p>
            )}
          </div>

          {/* Quantity */}
          <div className="flex items-center gap-3">
            <p className="text-sm font-semibold text-gray-700">Qty</p>
            <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-3 py-2 text-gray-600 hover:bg-gray-50">−</button>
              <span className="px-4 py-2 text-sm font-medium">{qty}</span>
              <button onClick={() => setQty(qty + 1)} className="px-3 py-2 text-gray-600 hover:bg-gray-50">+</button>
            </div>
          </div>

          <button
            onClick={handleAdd}
            disabled={!canAdd || adding}
            className="btn-primary w-full py-3 text-base gap-2"
          >
            <ShoppingCart className="w-5 h-5" />
            {adding ? 'Adding…' : canAdd ? 'Add to Cart' : 'Select a Size'}
          </button>
        </div>
      </div>
    </div>
  )
}
