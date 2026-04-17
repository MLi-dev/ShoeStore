import Link from 'next/link'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      <Link href="/products" className="text-2xl font-bold text-brand-700 mb-8">
        SoleStore
      </Link>
      <div className="card p-8 w-full max-w-sm shadow-md">
        {children}
      </div>
    </div>
  )
}
