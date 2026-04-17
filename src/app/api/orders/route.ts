import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { OrderStore } from '@/lib/store/orders'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { Errors } from '@/lib/utils/errors'

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) throw Errors.unauthorized()
    return ok(OrderStore.listByUser(user.id))
  } catch (err) {
    return errorResponse(err)
  }
}
