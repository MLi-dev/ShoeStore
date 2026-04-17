import { NextRequest } from 'next/server'
import { ProductStore } from '@/lib/store/products'
import { ok, errorResponse } from '@/lib/utils/api-response'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl
    const results = ProductStore.search({
      q: searchParams.get('q') ?? undefined,
      category: searchParams.get('category') ?? undefined,
      brand: searchParams.get('brand') ?? undefined,
      minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
      maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
    })
    return ok(results)
  } catch (err) {
    return errorResponse(err)
  }
}
