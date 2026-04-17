'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ShoppingCart, MessageCircle, Package, HeadphonesIcon, LogOut, User } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useCart } from '@/hooks/use-cart'
import { clsx } from 'clsx'

export function Navbar() {
  const { user, loading, logout } = useAuth()
  const { itemCount } = useCart()
  const pathname = usePathname()

  const navLink = (href: string, label: string) => (
    <Link
      href={href}
      className={clsx(
        'text-sm font-medium transition-colors hover:text-brand-600',
        pathname.startsWith(href) ? 'text-brand-600' : 'text-gray-600',
      )}
    >
      {label}
    </Link>
  )

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        <Link href="/products" className="flex items-center gap-2">
          <span className="text-xl font-bold text-brand-700">SoleStore</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {navLink('/products', 'Shoes')}
          {user && navLink('/orders', 'Orders')}
          {navLink('/support', 'Support')}
          {navLink('/chat', 'Chat Assistant')}
        </nav>

        <div className="flex items-center gap-3">
          {!loading && user ? (
            <>
              <span className="hidden sm:flex items-center gap-1 text-sm text-gray-500">
                <User className="w-4 h-4" />
                {user.name.split(' ')[0]}
              </span>
              <Link href="/cart" className="relative p-2 text-gray-600 hover:text-brand-600">
                <ShoppingCart className="w-5 h-5" />
                {itemCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 text-[10px] font-bold bg-brand-600 text-white rounded-full flex items-center justify-center">
                    {itemCount > 9 ? '9+' : itemCount}
                  </span>
                )}
              </Link>
              <button onClick={logout} className="p-2 text-gray-500 hover:text-red-500" title="Sign out">
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : !loading ? (
            <>
              <Link href="/login" className="btn-secondary text-xs px-3 py-1.5">Sign in</Link>
              <Link href="/signup" className="btn-primary text-xs px-3 py-1.5">Sign up</Link>
            </>
          ) : null}
        </div>
      </div>

      {/* Mobile nav */}
      <div className="md:hidden flex gap-6 px-4 pb-2 overflow-x-auto">
        <Link href="/products" className="flex items-center gap-1 text-xs text-gray-600 whitespace-nowrap">Shoes</Link>
        {user && <Link href="/orders" className="flex items-center gap-1 text-xs text-gray-600 whitespace-nowrap"><Package className="w-3 h-3" />Orders</Link>}
        <Link href="/support" className="flex items-center gap-1 text-xs text-gray-600 whitespace-nowrap"><HeadphonesIcon className="w-3 h-3" />Support</Link>
        <Link href="/chat" className="flex items-center gap-1 text-xs text-gray-600 whitespace-nowrap"><MessageCircle className="w-3 h-3" />Chat</Link>
      </div>
    </header>
  )
}
