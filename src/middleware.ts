import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyToken } from '@/lib/auth/jwt'
import { SESSION_COOKIE } from '@/lib/auth/session'

const PROTECTED_API_ROUTES = ['/api/cart', '/api/orders', '/api/checkout', '/api/support']
const PROTECTED_PAGE_ROUTES = ['/cart', '/checkout', '/orders', '/support', '/chat']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isProtectedApi = PROTECTED_API_ROUTES.some((r) => pathname.startsWith(r))
  const isProtectedPage = PROTECTED_PAGE_ROUTES.some((r) => pathname.startsWith(r))

  if (!isProtectedApi && !isProtectedPage) return NextResponse.next()

  const token = request.cookies.get(SESSION_COOKIE)?.value
  const payload = token ? await verifyToken(token) : null

  if (!payload) {
    if (isProtectedApi) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 },
      )
    }
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  const response = NextResponse.next()
  response.headers.set('x-user-id', payload.sub)
  response.headers.set('x-user-role', payload.role)
  return response
}

export const config = {
  matcher: ['/api/cart/:path*', '/api/orders/:path*', '/api/checkout/:path*', '/api/support/:path*', '/cart', '/checkout', '/orders/:path*', '/support', '/chat'],
}
