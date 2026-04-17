import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { UserStore } from '@/lib/store/users'
import { hashPassword } from '@/lib/auth/password'
import { createSession } from '@/lib/auth/session'
import { generateId } from '@/lib/utils/id'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { Errors } from '@/lib/utils/errors'
import type { User, PublicUser } from '@/types/user'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw Errors.validation(parsed.error.errors[0].message)

    const { email, password, name } = parsed.data

    if (UserStore.findByEmail(email)) throw Errors.conflict('Email already registered')

    const user: User = {
      id: generateId('user'),
      email,
      name,
      passwordHash: await hashPassword(password),
      role: 'user',
      createdAt: new Date().toISOString(),
    }
    UserStore.create(user)

    const publicUser: PublicUser = { id: user.id, email: user.email, name: user.name, role: user.role, createdAt: user.createdAt }
    const response = ok(publicUser, 201)
    await createSession(user, response as NextResponse)
    return response
  } catch (err) {
    return errorResponse(err)
  }
}
