import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { Errors } from '@/lib/utils/errors'

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) throw Errors.unauthorized()
    return ok({ id: user.id, email: user.email, name: user.name, role: user.role, createdAt: user.createdAt })
  } catch (err) {
    return errorResponse(err)
  }
}
