'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Suspense, useState } from 'react'

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password required'),
})
type FormData = z.infer<typeof schema>

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get('next') ?? '/products'
  const [serverError, setServerError] = useState<string | null>(null)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setServerError(null)
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      router.push(next)
      router.refresh()
    } else {
      const json = await res.json()
      setServerError(json.error?.message ?? 'Login failed')
    }
  }

  return (
    <>
      <h1 className="text-xl font-bold text-gray-900 mb-6">Sign In</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 block mb-1">Email</label>
          <input {...register('email')} type="email" className="input" placeholder="you@example.com" autoComplete="email" />
          {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 block mb-1">Password</label>
          <input {...register('password')} type="password" className="input" placeholder="••••••••" autoComplete="current-password" />
          {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>}
        </div>
        {serverError && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">{serverError}</p>}
        <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-2.5">
          {isSubmitting ? 'Signing in…' : 'Sign In'}
        </button>
      </form>
      <div className="mt-4 text-center text-sm text-gray-500 space-y-1">
        <p><Link href="/reset-password" className="text-brand-600 hover:underline">Forgot password?</Link></p>
        <p>No account? <Link href="/signup" className="text-brand-600 hover:underline">Sign up</Link></p>
      </div>
    </>
  )
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>
}
