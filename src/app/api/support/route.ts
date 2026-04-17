import { NextRequest } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth/session'
import { SupportStore } from '@/lib/store/support-tickets'
import { generateId } from '@/lib/utils/id'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { Errors } from '@/lib/utils/errors'
import type { SupportTicket } from '@/types/support'

const schema = z.object({
  subject: z.string().min(1),
  message: z.string().min(1),
  orderId: z.string().optional(),
  category: z.enum(['order_issue', 'return_request', 'payment_issue', 'general']).default('general'),
})

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) throw Errors.unauthorized()
    return ok(SupportStore.listByUser(user.id))
  } catch (err) {
    return errorResponse(err)
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) throw Errors.unauthorized()

    const body = await req.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw Errors.validation(parsed.error.errors[0].message)

    const ticket: SupportTicket = {
      id: generateId('tkt'),
      userId: user.id,
      orderId: parsed.data.orderId,
      category: parsed.data.category,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: 'open',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    return ok(SupportStore.create(ticket), 201)
  } catch (err) {
    return errorResponse(err)
  }
}
