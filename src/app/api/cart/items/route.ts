import { NextRequest } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth/session'
import { CartStore } from '@/lib/store/carts'
import { ProductStore } from '@/lib/store/products'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { Errors } from '@/lib/utils/errors'

const schema = z.object({
  productId: z.string(),
  size: z.string(),
  quantity: z.number().int().min(1),
})

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) throw Errors.unauthorized()

    const body = await req.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw Errors.validation(parsed.error.errors[0].message)

    const { productId, size, quantity } = parsed.data
    const product = ProductStore.findById(productId)
    if (!product) throw Errors.notFound('Product')

    const variant = product.variants.find((v) => v.size === size)
    if (!variant) throw Errors.validation(`Size ${size} not available`)
    if (variant.stock < quantity) throw Errors.validation(`Only ${variant.stock} left in stock for size ${size}`)

    const cart = CartStore.addItem(user.id, {
      productId,
      productName: product.name,
      size,
      quantity,
      unitPrice: product.unitPrice,
      imageUrl: product.imageUrl,
    })

    return ok(cart, 201)
  } catch (err) {
    return errorResponse(err)
  }
}
