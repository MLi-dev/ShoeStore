import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { signToken, verifyToken } from './jwt'
import type { User } from '@/types/user'
import { UserStore } from '@/lib/store/users'

export const SESSION_COOKIE = 'shoe_session'

export async function createSession(user: User, response: NextResponse): Promise<void> {
  const token = await signToken({ sub: user.id, email: user.email, role: user.role })
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 60 * 24,
  })
}

export async function getCurrentUser(req?: NextRequest): Promise<User | null> {
  let token: string | undefined

  if (req) {
    token = req.cookies.get(SESSION_COOKIE)?.value
  } else {
    const cookieStore = await cookies()
    token = cookieStore.get(SESSION_COOKIE)?.value
  }

  if (!token) return null
  const payload = await verifyToken(token)
  if (!payload) return null
  return UserStore.findById(payload.sub) ?? null
}

export function clearSession(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, '', { maxAge: 0, path: '/' })
}
