'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckCircle, HeadphonesIcon } from 'lucide-react'
import type { SupportTicket } from '@/types/support'

const schema = z.object({
  subject: z.string().min(1, 'Subject is required'),
  message: z.string().min(10, 'Please provide more detail'),
  orderId: z.string().optional(),
  category: z.enum(['order_issue', 'return_request', 'payment_issue', 'general']),
})
type FormData = z.infer<typeof schema>

export default function SupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [submitted, setSubmitted] = useState(false)

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { category: 'general' },
  })

  const loadTickets = () =>
    fetch('/api/support')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setTickets(j?.data ?? []))

  useEffect(() => { loadTickets() }, [])

  const onSubmit = async (data: FormData) => {
    const res = await fetch('/api/support', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      setSubmitted(true)
      reset()
      await loadTickets()
      setTimeout(() => setSubmitted(false), 4000)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <HeadphonesIcon className="w-6 h-6 text-brand-600" />
        <h1 className="text-2xl font-bold text-gray-900">Support</h1>
      </div>

      {submitted && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 rounded-lg p-4 mb-6 text-sm">
          <CheckCircle className="w-4 h-4 shrink-0" />
          Your ticket has been submitted. We'll get back to you soon.
        </div>
      )}

      <div className="card p-6 mb-8">
        <h2 className="font-semibold text-gray-800 mb-4">Submit a Ticket</h2>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">Category</label>
            <select {...register('category')} className="input">
              <option value="general">General Inquiry</option>
              <option value="order_issue">Order Issue</option>
              <option value="return_request">Return Request</option>
              <option value="payment_issue">Payment Issue</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">Order ID (optional)</label>
            <input {...register('orderId')} className="input" placeholder="order_xxxxxxxxxxxx" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">Subject</label>
            <input {...register('subject')} className="input" placeholder="Brief summary of your issue" />
            {errors.subject && <p className="text-xs text-red-500 mt-1">{errors.subject.message}</p>}
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">Message</label>
            <textarea {...register('message')} className="input min-h-28 resize-y" placeholder="Describe your issue in detail…" />
            {errors.message && <p className="text-xs text-red-500 mt-1">{errors.message.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? 'Submitting…' : 'Submit Ticket'}
          </button>
        </form>
      </div>

      {tickets.length > 0 && (
        <div>
          <h2 className="font-semibold text-gray-800 mb-3">Your Tickets</h2>
          <div className="space-y-3">
            {tickets.map((t) => (
              <div key={t.id} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{t.subject}</p>
                    <p className="text-xs text-gray-400 mt-0.5 capitalize">{t.category.replace('_', ' ')}</p>
                  </div>
                  <span className={`badge text-xs ${t.status === 'open' ? 'bg-yellow-100 text-yellow-700' : t.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {t.status}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-2 line-clamp-2">{t.message}</p>
                <p className="text-xs text-gray-300 mt-2">{new Date(t.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
