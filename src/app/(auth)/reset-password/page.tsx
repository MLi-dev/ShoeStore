'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Suspense, useState } from 'react'
import { CheckCircle } from 'lucide-react'

const requestSchema = z.object({ email: z.string().email('Invalid email') })
const resetSchema = z.object({ newPassword: z.string().min(8, 'At least 8 characters') })

function ResetForm() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const [done, setDone] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const requestForm = useForm<{ email: string }>({ resolver: zodResolver(requestSchema) })
  const resetForm = useForm<{ newPassword: string }>({ resolver: zodResolver(resetSchema) })

  const onRequest = async (data: { email: string }) => {
    setServerError(null)
    await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    setDone(true)
  }

  const onReset = async (data: { newPassword: string }) => {
    setServerError(null)
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword: data.newPassword }),
    })
    if (res.ok) {
      setDone(true)
    } else {
      const json = await res.json()
      setServerError(json.error?.message ?? 'Reset failed')
    }
  }

  if (done && token) {
    return (
      <div className="text-center">
        <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-3" />
        <p className="font-semibold text-gray-800">Password updated!</p>
        <Link href="/login" className="btn-primary mt-4 inline-flex">Sign In</Link>
      </div>
    )
  }

  if (done) {
    return (
      <div className="text-center">
        <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-3" />
        <p className="font-semibold text-gray-800">Check your email</p>
        <p className="text-sm text-gray-500 mt-1">If that address exists, a reset link has been sent.</p>
        <p className="text-xs text-gray-400 mt-3">(In dev mode, check the server console for the token.)</p>
        <Link href="/login" className="text-brand-600 text-sm mt-4 inline-block hover:underline">Back to Sign In</Link>
      </div>
    )
  }

  if (token) {
    return (
      <>
        <h1 className="text-xl font-bold text-gray-900 mb-6">Set New Password</h1>
        <form onSubmit={resetForm.handleSubmit(onReset)} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">New Password</label>
            <input {...resetForm.register('newPassword')} type="password" className="input" placeholder="Min. 8 characters" />
            {resetForm.formState.errors.newPassword && <p className="text-xs text-red-500 mt-1">{resetForm.formState.errors.newPassword.message}</p>}
          </div>
          {serverError && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">{serverError}</p>}
          <button type="submit" disabled={resetForm.formState.isSubmitting} className="btn-primary w-full py-2.5">
            {resetForm.formState.isSubmitting ? 'Updating…' : 'Update Password'}
          </button>
        </form>
      </>
    )
  }

  return (
    <>
      <h1 className="text-xl font-bold text-gray-900 mb-2">Reset Password</h1>
      <p className="text-sm text-gray-500 mb-6">Enter your email and we'll send a reset link.</p>
      <form onSubmit={requestForm.handleSubmit(onRequest)} className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 block mb-1">Email</label>
          <input {...requestForm.register('email')} type="email" className="input" placeholder="you@example.com" />
          {requestForm.formState.errors.email && <p className="text-xs text-red-500 mt-1">{requestForm.formState.errors.email.message}</p>}
        </div>
        <button type="submit" disabled={requestForm.formState.isSubmitting} className="btn-primary w-full py-2.5">
          {requestForm.formState.isSubmitting ? 'Sending…' : 'Send Reset Link'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-gray-500">
        <Link href="/login" className="text-brand-600 hover:underline">Back to Sign In</Link>
      </p>
    </>
  )
}

export default function ResetPasswordPage() {
  return <Suspense><ResetForm /></Suspense>
}
