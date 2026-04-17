'use client'

import { useEffect, useRef, useState } from 'react'
import { Send, Bot, User, AlertCircle, CheckCircle, XCircle, Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { clsx } from 'clsx'
import type { ChatMessage, ChatEntry, ToolCallEntry } from '@/types/chat'

export default function ChatPage() {
  const { user, loading } = useAuth()
  const [entries, setEntries] = useState<ChatEntry[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [agentReady] = useState(!!process.env.NEXT_PUBLIC_AGENT_ENABLED)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [entries])

  const send = async () => {
    const text = input.trim()
    if (!text || streaming) return
    setInput('')
    setStreaming(true)

    const userEntry: ChatMessage = { role: 'user', content: text }
    const nextEntries: ChatEntry[] = [...entries, userEntry]
    setEntries(nextEntries)

    const apiMessages: ChatMessage[] = nextEntries.filter(
      (e): e is ChatMessage => e.role === 'user' || e.role === 'assistant',
    )

    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
      })

      if (!res.ok) {
        const err = await res.json()
        setEntries((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: `Sorry, something went wrong: ${err.error?.message ?? 'Unknown error'}`,
          },
        ])
        return
      }

      const decoder = new TextDecoder()
      let assistantText = ''
      let hasAssistantEntry = false

      reader = res.body?.getReader()
      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          const chunk = decoder.decode(value, { stream: true })
          const lines = chunk.split('\n').filter((l) => l.startsWith('data: '))

          for (const line of lines) {
            const data = line.slice(6)
            if (data === '[DONE]') break

            try {
              const parsed = JSON.parse(data)

              if (parsed.type === 'text_delta') {
                assistantText += parsed.text as string
                if (!hasAssistantEntry) {
                  hasAssistantEntry = true
                  setEntries((prev) => [
                    ...prev,
                    { role: 'assistant', content: assistantText },
                  ])
                } else {
                  setEntries((prev) => {
                    const copy = [...prev]
                    for (let i = copy.length - 1; i >= 0; i--) {
                      if (copy[i].role === 'assistant') {
                        copy[i] = { role: 'assistant', content: assistantText }
                        break
                      }
                    }
                    return copy
                  })
                }
              } else if (parsed.type === 'tool_start') {
                // Reset so next text_delta creates a new assistant entry after tools
                hasAssistantEntry = false
                assistantText = ''
                setEntries((prev) => [
                  ...prev,
                  { role: 'tool_call', toolName: parsed.toolName as string } as ToolCallEntry,
                ])
              } else if (parsed.type === 'tool_result') {
                setEntries((prev) => {
                  const copy = [...prev]
                  for (let i = copy.length - 1; i >= 0; i--) {
                    const e = copy[i]
                    if (
                      e.role === 'tool_call' &&
                      (e as ToolCallEntry).toolName === (parsed.toolName as string) &&
                      (e as ToolCallEntry).success === undefined
                    ) {
                      copy[i] = {
                        ...e,
                        success: parsed.success as boolean,
                        durationMs: parsed.durationMs as number,
                      }
                      break
                    }
                  }
                  return copy
                })
              }
            } catch {
              /* ignore malformed SSE lines */
            }
          }
        }
      }
    } catch {
      setEntries((prev) => [
        ...prev,
        { role: 'assistant', content: 'Connection error. Please try again.' },
      ])
    } finally {
      reader?.cancel()
      setStreaming(false)
    }
  }

  if (loading) return null

  const lastEntry = entries[entries.length - 1]
  const showStreamingDots =
    streaming && entries.length > 0 && lastEntry?.role !== 'assistant'

  return (
    <div className="flex-1 flex flex-col max-w-3xl w-full mx-auto px-4 py-6 gap-4">
      <div className="flex items-center gap-2">
        <Bot className="w-6 h-6 text-brand-600" />
        <h1 className="text-xl font-bold text-gray-900">Sol — Shopping Assistant</h1>
      </div>

      {!agentReady && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-700 rounded-lg p-4 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            The AI assistant requires an Anthropic API key. Add{' '}
            <code className="font-mono bg-amber-100 px-1 rounded">ANTHROPIC_API_KEY</code> and{' '}
            <code className="font-mono bg-amber-100 px-1 rounded">
              NEXT_PUBLIC_AGENT_ENABLED=true
            </code>{' '}
            to <code className="font-mono bg-amber-100 px-1 rounded">.env.local</code> to enable
            it.
          </span>
        </div>
      )}

      {!user && (
        <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 text-blue-700 rounded-lg p-4 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            Please{' '}
            <a href="/login" className="underline font-medium">
              sign in
            </a>{' '}
            to use the chat assistant.
          </span>
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-3 min-h-0 py-2">
        {entries.length === 0 && (
          <div className="text-center text-gray-400 py-16">
            <Bot className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="font-medium">
              Hi{user ? `, ${user.name.split(' ')[0]}` : ''}! I'm Sol.
            </p>
            <p className="text-sm mt-1">
              Ask me to find shoes, check your orders, or help with anything store-related.
            </p>
          </div>
        )}

        {entries.map((entry, i) => {
          if (entry.role === 'tool_call') {
            const tool = entry as ToolCallEntry
            return (
              <div key={i} className="flex justify-center">
                <div
                  className={clsx(
                    'flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono',
                    tool.success === undefined && 'bg-gray-100 text-gray-500',
                    tool.success === true &&
                      'bg-green-50 text-green-700 border border-green-200',
                    tool.success === false && 'bg-red-50 text-red-700 border border-red-200',
                  )}
                >
                  {tool.success === undefined && (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  )}
                  {tool.success === true && <CheckCircle className="w-3 h-3" />}
                  {tool.success === false && <XCircle className="w-3 h-3" />}
                  <span>{tool.toolName}</span>
                  {tool.durationMs !== undefined && (
                    <span className="opacity-60">({tool.durationMs}ms)</span>
                  )}
                </div>
              </div>
            )
          }

          const msg = entry as ChatMessage
          return (
            <div
              key={i}
              className={clsx('flex gap-3', msg.role === 'user' && 'flex-row-reverse')}
            >
              <div
                className={clsx(
                  'w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1',
                  msg.role === 'user'
                    ? 'bg-brand-600 text-white'
                    : 'bg-gray-200 text-gray-600',
                )}
              >
                {msg.role === 'user' ? (
                  <User className="w-4 h-4" />
                ) : (
                  <Bot className="w-4 h-4" />
                )}
              </div>
              <div
                className={clsx(
                  'max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed',
                  msg.role === 'user'
                    ? 'bg-brand-600 text-white rounded-tr-sm'
                    : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm shadow-sm',
                )}
              >
                {msg.content || (streaming && i === entries.length - 1 ? (
                  <span className="animate-pulse">…</span>
                ) : (
                  ''
                ))}
              </div>
            </div>
          )
        })}

        {showStreamingDots && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 bg-gray-200 text-gray-600">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-sm px-4 py-3 text-sm shadow-sm">
              <span className="animate-pulse">…</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2 items-end">
        <textarea
          className="input flex-1 resize-none min-h-[44px] max-h-32 py-2.5"
          placeholder={user ? 'Ask me anything about shoes or your orders…' : 'Sign in to chat'}
          disabled={!user || streaming || !agentReady}
          value={input}
          rows={1}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send()
            }
          }}
        />
        <button
          onClick={send}
          disabled={!input.trim() || streaming || !user || !agentReady}
          className="btn-primary p-2.5 shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
