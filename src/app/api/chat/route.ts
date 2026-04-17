import { type NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { runAgentStream } from '@/lib/agent/client'
import { parseAndApplyRootInstruction } from '@/lib/agent/root-control'
import type { ChatMessage } from '@/types/chat'

export async function POST(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) {
    return new Response(JSON.stringify({ error: { message: 'Unauthorized' } }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  let messages: ChatMessage[]
  try {
    const body = await req.json()
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      throw new Error('messages must be a non-empty array')
    }
    messages = body.messages as ChatMessage[]
  } catch {
    return new Response(JSON.stringify({ error: { message: 'Invalid request body' } }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Strip [root]: control tokens from the last user message (DEMO_MODE only)
  const last = messages[messages.length - 1]
  if (last?.role === 'user') {
    const { cleanMessage } = parseAndApplyRootInstruction(last.content)
    if (cleanMessage !== last.content) {
      messages = [...messages.slice(0, -1), { role: 'user', content: cleanMessage }]
    }
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      function send(data: string) {
        controller.enqueue(encoder.encode(`data: ${data}\n\n`))
      }

      try {
        for await (const event of runAgentStream(messages, user)) {
          if (event.type === 'done') {
            send('[DONE]')
          } else {
            send(JSON.stringify(event))
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error'
        send(JSON.stringify({ type: 'text_delta', text: `Sorry, something went wrong: ${msg}` }))
        send('[DONE]')
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
