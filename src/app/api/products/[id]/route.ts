import { NextRequest } from 'next/server'
import { ProductStore } from '@/lib/store/products'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { Errors } from '@/lib/utils/errors'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const product = ProductStore.findById(id)
    if (!product) throw Errors.notFound('Product')
    return ok(product)
  } catch (err) {
    return errorResponse(err)
  }
}
