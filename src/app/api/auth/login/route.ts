import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { UserStore } from '@/lib/store/users'
import { verifyPassword } from '@/lib/auth/password'
import { createSession } from '@/lib/auth/session'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { Errors } from '@/lib/utils/errors'
import type { PublicUser } from '@/types/user'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw Errors.validation(parsed.error.errors[0].message)

    const { email, password } = parsed.data
    const user = UserStore.findByEmail(email)

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw Errors.validation('Invalid email or password')
    }

    const publicUser: PublicUser = { id: user.id, email: user.email, name: user.name, role: user.role, createdAt: user.createdAt }
    const response = ok(publicUser) as NextResponse
    await createSession(user, response)
    return response
  } catch (err) {
    return errorResponse(err)
  }
}
