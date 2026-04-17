import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { CartStore } from '@/lib/store/carts'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { Errors } from '@/lib/utils/errors'

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) throw Errors.unauthorized()
    const cart = CartStore.get(user.id)
    const subtotal = cart.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0)
    const tax = Math.round(subtotal * 0.08 * 100) / 100
    return ok({ cart, total: { subtotal, tax, total: subtotal + tax, itemCount: cart.items.reduce((s, i) => s + i.quantity, 0) } })
  } catch (err) {
    return errorResponse(err)
  }
}
