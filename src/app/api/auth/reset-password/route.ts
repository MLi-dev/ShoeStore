import { NextRequest } from 'next/server'
import { z } from 'zod'
import { UserStore } from '@/lib/store/users'
import { ResetTokenStore } from '@/lib/store/reset-tokens'
import { hashPassword } from '@/lib/auth/password'
import { generateId } from '@/lib/utils/id'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { Errors } from '@/lib/utils/errors'

const requestSchema = z.object({ email: z.string().email() })
const resetSchema = z.object({ token: z.string(), newPassword: z.string().min(8) })

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    if ('token' in body) {
      const parsed = resetSchema.safeParse(body)
      if (!parsed.success) throw Errors.validation(parsed.error.errors[0].message)

      const userId = ResetTokenStore.consume(parsed.data.token)
      if (!userId) throw Errors.validation('Invalid or expired reset token')

      const updated = UserStore.update(userId, { passwordHash: await hashPassword(parsed.data.newPassword) })
      if (!updated) throw Errors.notFound('User')

      return ok({ success: true })
    }

    const parsed = requestSchema.safeParse(body)
    if (!parsed.success) throw Errors.validation(parsed.error.errors[0].message)

    const user = UserStore.findByEmail(parsed.data.email)
    if (user) {
      const token = generateId('rst')
      ResetTokenStore.create(token, user.id)
      // In production this would send an email; in dev we log it
      console.log(`[password-reset] token for ${user.email}: ${token}`)
    }

    return ok({ success: true, message: 'If that email exists, a reset link has been sent.' })
  } catch (err) {
    return errorResponse(err)
  }
}
