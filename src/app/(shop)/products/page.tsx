import { Suspense } from 'react'
import { SearchBar } from '@/components/products/search-bar'
import { ProductCard } from '@/components/products/product-card'
import { ProductStore } from '@/lib/store/products'

const CATEGORIES = ['running', 'casual', 'basketball', 'hiking', 'formal', 'accessories']

interface Props {
  searchParams: Promise<{ q?: string; category?: string; brand?: string; minPrice?: string; maxPrice?: string }>
}

export default async function ProductsPage({ searchParams }: Props) {
  const params = await searchParams
  const products = ProductStore.search({
    q: params.q,
    category: params.category,
    brand: params.brand,
    minPrice: params.minPrice ? Number(params.minPrice) : undefined,
    maxPrice: params.maxPrice ? Number(params.maxPrice) : undefined,
  })

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Shoes</h1>
        <div className="flex-1" />
        <Suspense>
          <SearchBar />
        </Suspense>
      </div>

      {/* Category filter pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        <a
          href="/products"
          className={`badge px-3 py-1 cursor-pointer transition-colors ${!params.category ? 'bg-brand-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:border-brand-400'}`}
        >
          All
        </a>
        {CATEGORIES.map((cat) => (
          <a
            key={cat}
            href={`/products?category=${cat}${params.q ? `&q=${params.q}` : ''}`}
            className={`badge px-3 py-1 cursor-pointer capitalize transition-colors ${params.category === cat ? 'bg-brand-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:border-brand-400'}`}
          >
            {cat}
          </a>
        ))}
      </div>

      {products.length === 0 ? (
        <div className="text-center py-24 text-gray-400">
          <p className="text-lg font-medium">No products found</p>
          <p className="text-sm mt-1">Try a different search or browse all categories</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}
