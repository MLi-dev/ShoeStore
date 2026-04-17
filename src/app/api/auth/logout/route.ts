import { NextResponse } from 'next/server'
import { clearSession } from '@/lib/auth/session'

export async function POST() {
  const response = NextResponse.json({ data: { success: true } })
  clearSession(response)
  return response
}
