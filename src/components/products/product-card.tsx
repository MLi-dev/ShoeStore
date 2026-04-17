import Link from 'next/link'
import Image from 'next/image'
import type { Product } from '@/types/product'
import { clsx } from 'clsx'

interface Props {
  product: Product
}

const CATEGORY_COLORS: Record<string, string> = {
  running: 'bg-green-100 text-green-700',
  casual: 'bg-blue-100 text-blue-700',
  basketball: 'bg-orange-100 text-orange-700',
  hiking: 'bg-amber-100 text-amber-700',
  formal: 'bg-purple-100 text-purple-700',
  accessories: 'bg-gray-100 text-gray-700',
}

export function ProductCard({ product }: Props) {
  const inStock = product.inventory > 0

  return (
    <Link href={`/products/${product.id}`} className="card group block overflow-hidden hover:shadow-md transition-shadow">
      <div className="relative aspect-square bg-gray-100 overflow-hidden">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        />
        {!inStock && (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
            <span className="badge bg-red-100 text-red-600 font-semibold">Out of stock</span>
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-1">
          <div>
            <p className="text-xs text-gray-400 font-medium">{product.brand}</p>
            <h3 className="font-semibold text-gray-900 text-sm leading-tight">{product.name}</h3>
          </div>
          <span className={clsx('badge shrink-0', CATEGORY_COLORS[product.category] ?? 'bg-gray-100 text-gray-700')}>
            {product.category}
          </span>
        </div>
        <p className="text-brand-700 font-bold mt-2">${product.unitPrice.toFixed(2)}</p>
      </div>
    </Link>
  )
}
