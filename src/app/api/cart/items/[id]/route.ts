import { NextRequest } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth/session'
import { CartStore } from '@/lib/store/carts'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { Errors } from '@/lib/utils/errors'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser(req)
    if (!user) throw Errors.unauthorized()

    const { id } = await params
    const body = await req.json()
    const parsed = z.object({ quantity: z.number().int().min(0) }).safeParse(body)
    if (!parsed.success) throw Errors.validation('Invalid quantity')

    const cart = CartStore.updateItem(user.id, id, parsed.data.quantity)
    if (!cart) throw Errors.notFound('Cart item')
    return ok(cart)
  } catch (err) {
    return errorResponse(err)
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser(req)
    if (!user) throw Errors.unauthorized()

    const { id } = await params
    const cart = CartStore.removeItem(user.id, id)
    if (!cart) throw Errors.notFound('Cart item')
    return ok(cart)
  } catch (err) {
    return errorResponse(err)
  }
}
