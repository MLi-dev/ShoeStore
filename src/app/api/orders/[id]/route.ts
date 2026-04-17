import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { OrderStore } from '@/lib/store/orders'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { Errors } from '@/lib/utils/errors'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser(req)
    if (!user) throw Errors.unauthorized()

    const { id } = await params
    const order = OrderStore.findById(id)
    if (!order) throw Errors.notFound('Order')
    if (order.userId !== user.id && user.role !== 'admin') throw Errors.forbidden()

    return ok(order)
  } catch (err) {
    return errorResponse(err)
  }
}
