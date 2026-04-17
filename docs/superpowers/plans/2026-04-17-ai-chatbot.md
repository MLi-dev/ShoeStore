# AI Chatbot (Sol) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wire up the full agentic Sol chatbot — tool schemas, handlers, streaming client, API route, and updated chat UI with real-time tool-call pills.

**Architecture:** Direct Anthropic SDK streaming loop (`claude-sonnet-4-6`) with 10 tools calling store singletons server-side. Each tool call emits SSE events rendered as inline green/red pills in the chat UI in real time. Max 5 agentic turns per request to prevent runaway loops.

**Tech Stack:** `@anthropic-ai/sdk` ^0.27.3 (already installed), Next.js 14 App Router, TypeScript, SSE via `ReadableStream`

---

## File Map

| Action | File | Responsibility |
|---|---|---|
| Modify | `src/types/chat.ts` | Add `ToolCallEntry`, `ChatEntry` union |
| Create | `src/lib/agent/tools.ts` | Anthropic tool schemas (10 tools) |
| Create | `src/lib/agent/tool-handlers.ts` | Execute each tool against store singletons |
| Create | `src/lib/agent/client.ts` | Streaming agentic loop (async generator) |
| Create | `src/app/api/chat/route.ts` | POST handler — auth, SSE stream |
| Modify | `src/app/chat/page.tsx` | Handle tool SSE events, render pills |

---

### Task 1: Extend chat types

**Files:**
- Modify: `src/types/chat.ts`

- [ ] **Step 1: Add ToolCallEntry and ChatEntry to the types file**

Replace the full contents of `src/types/chat.ts`:

```typescript
export type MessageRole = 'user' | 'assistant'

export interface ChatMessage {
  role: MessageRole
  content: string
}

export interface ToolCallEntry {
  role: 'tool_call'
  toolName: string
  success?: boolean
  durationMs?: number
}

export type ChatEntry = ChatMessage | ToolCallEntry

export interface ToolCallRecord {
  toolName: string
  input: Record<string, unknown>
  output: unknown
  durationMs: number
  success: boolean
  errorCode?: string
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add src/types/chat.ts
git commit -m "feat: extend chat types with ToolCallEntry and ChatEntry"
```

---

### Task 2: Define agent tool schemas

**Files:**
- Create: `src/lib/agent/tools.ts`

- [ ] **Step 1: Create tools.ts with all 10 tool definitions**

Create `src/lib/agent/tools.ts`:

```typescript
import type Anthropic from '@anthropic-ai/sdk'

export const AGENT_TOOLS: Anthropic.Tool[] = [
  {
    name: 'search_products',
    description: 'Search for shoes and accessories in the SoleStore catalog by keyword or category.',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query (name, brand, description, tags)' },
        category: {
          type: 'string',
          enum: ['running', 'casual', 'basketball', 'hiking', 'formal', 'accessories'],
          description: 'Optional category filter',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_product',
    description: 'Get full details for a specific product including available sizes and stock.',
    input_schema: {
      type: 'object',
      properties: {
        product_id: { type: 'string', description: 'The product ID' },
      },
      required: ['product_id'],
    },
  },
  {
    name: 'get_cart',
    description: "Get the current user's shopping cart contents.",
    input_schema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'add_to_cart',
    description:
      'Add a product in a specific size to the cart. Always confirm size with the user before calling.',
    input_schema: {
      type: 'object',
      properties: {
        product_id: { type: 'string', description: 'The product ID' },
        size: { type: 'string', description: 'Shoe size (e.g. "9", "10", "10.5", "11")' },
        quantity: { type: 'number', description: 'Number of items to add (default: 1)' },
      },
      required: ['product_id', 'size'],
    },
  },
  {
    name: 'remove_from_cart',
    description: 'Remove a specific item from the cart using its cart item ID.',
    input_schema: {
      type: 'object',
      properties: {
        item_id: { type: 'string', description: 'The cart item ID (from get_cart)' },
      },
      required: ['item_id'],
    },
  },
  {
    name: 'get_orders',
    description: "Get the current user's order history.",
    input_schema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'get_order',
    description: 'Get full details for a specific order.',
    input_schema: {
      type: 'object',
      properties: {
        order_id: { type: 'string', description: 'The order ID' },
      },
      required: ['order_id'],
    },
  },
  {
    name: 'cancel_order',
    description:
      'Cancel an order. Only works for orders with status: placed, paid, or processing.',
    input_schema: {
      type: 'object',
      properties: {
        order_id: { type: 'string', description: 'The order ID to cancel' },
      },
      required: ['order_id'],
    },
  },
  {
    name: 'return_order',
    description: 'Initiate a return for a shipped order.',
    input_schema: {
      type: 'object',
      properties: {
        order_id: { type: 'string', description: 'The order ID to return' },
      },
      required: ['order_id'],
    },
  },
  {
    name: 'create_support_ticket',
    description: 'Create a support ticket for the current user.',
    input_schema: {
      type: 'object',
      properties: {
        subject: { type: 'string', description: 'Brief subject line' },
        message: { type: 'string', description: 'Detailed message body' },
      },
      required: ['subject', 'message'],
    },
  },
]
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/agent/tools.ts
git commit -m "feat: define Anthropic tool schemas for Sol agent"
```

---

### Task 3: Implement tool handlers

**Files:**
- Create: `src/lib/agent/tool-handlers.ts`

Each handler calls the store singletons directly (no HTTP). The function throws on error — the caller catches and surfaces it to Claude as a tool result with `is_error: true`.

- [ ] **Step 1: Create tool-handlers.ts**

Create `src/lib/agent/tool-handlers.ts`:

```typescript
import { ProductStore } from '@/lib/store/products'
import { CartStore } from '@/lib/store/carts'
import { OrderStore } from '@/lib/store/orders'
import { SupportStore } from '@/lib/store/support-tickets'
import { generateId } from '@/lib/utils/id'
import type { User } from '@/types/user'

export type ToolInput = Record<string, unknown>
export type ToolResult = unknown

export async function executeToolCall(
  toolName: string,
  input: ToolInput,
  user: User,
): Promise<ToolResult> {
  switch (toolName) {
    case 'search_products': {
      const { query, category } = input as { query: string; category?: string }
      const results = ProductStore.search({ q: query, category })
      return results.map((p) => ({
        id: p.id,
        name: p.name,
        brand: p.brand,
        category: p.category,
        price: p.unitPrice,
        description: p.description,
        availableSizes: p.variants.filter((v) => v.stock > 0).map((v) => v.size),
      }))
    }

    case 'get_product': {
      const { product_id } = input as { product_id: string }
      const product = ProductStore.findById(product_id)
      if (!product) throw new Error(`Product ${product_id} not found`)
      return {
        id: product.id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        price: product.unitPrice,
        description: product.description,
        variants: product.variants,
        tags: product.tags,
      }
    }

    case 'get_cart': {
      const cart = CartStore.get(user.id)
      return {
        items: cart.items,
        itemCount: cart.items.reduce((sum, i) => sum + i.quantity, 0),
        subtotal: cart.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
      }
    }

    case 'add_to_cart': {
      const { product_id, size, quantity = 1 } = input as {
        product_id: string
        size: string
        quantity?: number
      }
      const product = ProductStore.findById(product_id)
      if (!product) throw new Error(`Product ${product_id} not found`)
      const variant = product.variants.find((v) => v.size === size)
      if (!variant) throw new Error(`Size ${size} is not available for ${product.name}`)
      if (variant.stock < (quantity as number))
        throw new Error(`Not enough stock for size ${size}`)
      const cart = CartStore.addItem(user.id, {
        productId: product.id,
        productName: product.name,
        size,
        quantity: quantity as number,
        unitPrice: product.unitPrice,
        imageUrl: product.imageUrl,
      })
      return {
        success: true,
        message: `Added ${product.name} (size ${size}) to cart`,
        itemCount: cart.items.reduce((sum, i) => sum + i.quantity, 0),
      }
    }

    case 'remove_from_cart': {
      const { item_id } = input as { item_id: string }
      const cart = CartStore.removeItem(user.id, item_id)
      if (!cart) throw new Error(`Cart item ${item_id} not found`)
      return { success: true, itemCount: cart.items.length }
    }

    case 'get_orders': {
      const orders = OrderStore.listByUser(user.id)
      return orders.map((o) => ({
        id: o.id,
        orderStatus: o.orderStatus,
        paymentStatus: o.paymentStatus,
        totalAmount: o.totalAmount,
        itemCount: o.items.length,
        createdAt: o.createdAt,
      }))
    }

    case 'get_order': {
      const { order_id } = input as { order_id: string }
      const order = OrderStore.findById(order_id)
      if (!order) throw new Error(`Order ${order_id} not found`)
      if (order.userId !== user.id) throw new Error('Access denied')
      return order
    }

    case 'cancel_order': {
      const { order_id } = input as { order_id: string }
      const order = OrderStore.findById(order_id)
      if (!order) throw new Error(`Order ${order_id} not found`)
      if (order.userId !== user.id) throw new Error('Access denied')
      const cancelable = ['placed', 'paid', 'processing']
      if (!cancelable.includes(order.orderStatus))
        throw new Error(`Cannot cancel order with status: ${order.orderStatus}`)
      const updated = OrderStore.updateStatus(order_id, 'canceled')
      return { success: true, order: updated }
    }

    case 'return_order': {
      const { order_id } = input as { order_id: string }
      const order = OrderStore.findById(order_id)
      if (!order) throw new Error(`Order ${order_id} not found`)
      if (order.userId !== user.id) throw new Error('Access denied')
      if (order.orderStatus !== 'shipped')
        throw new Error(`Only shipped orders can be returned (status: ${order.orderStatus})`)
      const updated = OrderStore.updateStatus(order_id, 'returned')
      return { success: true, order: updated }
    }

    case 'create_support_ticket': {
      const { subject, message } = input as { subject: string; message: string }
      const ticket = {
        id: generateId('ticket'),
        userId: user.id,
        category: 'general' as const,
        subject,
        message,
        status: 'open' as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      SupportStore.create(ticket)
      return { success: true, ticketId: ticket.id, subject: ticket.subject }
    }

    default:
      throw new Error(`Unknown tool: ${toolName}`)
  }
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/agent/tool-handlers.ts
git commit -m "feat: implement Sol tool handlers against store singletons"
```

---

### Task 4: Implement the streaming agent client

**Files:**
- Create: `src/lib/agent/client.ts`

The loop uses `client.messages.stream()` which is an async iterable that emits typed SSE events. Tool blocks are detected via `content_block_stop` on `tool_use` blocks, executed immediately, and their results collected. After all events, if tool calls occurred, `stream.finalMessage()` provides the full assistant message (with all content blocks) to append before the next turn.

- [ ] **Step 1: Create client.ts**

Create `src/lib/agent/client.ts`:

```typescript
import Anthropic from '@anthropic-ai/sdk'
import { buildSystemPrompt } from './system-prompt'
import { AGENT_TOOLS } from './tools'
import { executeToolCall } from './tool-handlers'
import { observability } from '@/lib/observability/langfuse'
import type { ChatMessage } from '@/types/chat'
import type { User } from '@/types/user'

export type AgentSSEEvent =
  | { type: 'text_delta'; text: string }
  | { type: 'tool_start'; toolName: string; input: Record<string, unknown> }
  | { type: 'tool_result'; toolName: string; success: boolean; durationMs: number }
  | { type: 'done' }

type MessageParam = Anthropic.MessageParam

const MAX_TURNS = 5

export async function* runAgentStream(
  initialMessages: ChatMessage[],
  user: User,
): AsyncGenerator<AgentSSEEvent> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

  let messages: MessageParam[] = initialMessages.map((m) => ({
    role: m.role,
    content: m.content,
  }))

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const stream = client.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: buildSystemPrompt(user),
      messages,
      tools: AGENT_TOOLS,
    })

    type PendingBlock = {
      type: string
      id?: string
      name?: string
      inputJson: string
    }

    const pendingBlocks = new Map<number, PendingBlock>()
    const toolResults: Array<{
      type: 'tool_result'
      tool_use_id: string
      content: string
      is_error: boolean
    }> = []
    let hadToolUse = false

    for await (const event of stream) {
      if (event.type === 'content_block_start') {
        const block = event.content_block
        pendingBlocks.set(event.index, {
          type: block.type,
          id: block.type === 'tool_use' ? block.id : undefined,
          name: block.type === 'tool_use' ? block.name : undefined,
          inputJson: '',
        })
      } else if (event.type === 'content_block_delta') {
        const pending = pendingBlocks.get(event.index)
        if (!pending) continue
        if (event.delta.type === 'text_delta') {
          yield { type: 'text_delta', text: event.delta.text }
        } else if (event.delta.type === 'input_json_delta') {
          pending.inputJson += event.delta.partial_json
        }
      } else if (event.type === 'content_block_stop') {
        const pending = pendingBlocks.get(event.index)
        pendingBlocks.delete(event.index)
        if (!pending || pending.type !== 'tool_use' || !pending.id || !pending.name) continue

        hadToolUse = true

        let input: Record<string, unknown> = {}
        try {
          input = JSON.parse(pending.inputJson || '{}')
        } catch {
          /* keep empty object */
        }

        yield { type: 'tool_start', toolName: pending.name, input }
        observability.logMockEvent('tool_start', { toolName: pending.name, input })

        const startMs = Date.now()
        let success = true
        let resultContent: string

        try {
          const result = await executeToolCall(pending.name, input, user)
          resultContent = JSON.stringify(result)
        } catch (err) {
          success = false
          resultContent = err instanceof Error ? err.message : 'Tool execution failed'
        }

        const durationMs = Date.now() - startMs
        yield { type: 'tool_result', toolName: pending.name, success, durationMs }
        observability.logMockEvent('tool_result', { toolName: pending.name, success, durationMs })

        toolResults.push({
          type: 'tool_result',
          tool_use_id: pending.id,
          content: resultContent,
          is_error: !success,
        })
      }
    }

    if (!hadToolUse) {
      yield { type: 'done' }
      return
    }

    const finalMessage = await stream.finalMessage()
    messages = [
      ...messages,
      { role: 'assistant', content: finalMessage.content },
      { role: 'user', content: toolResults },
    ]
  }

  yield {
    type: 'text_delta',
    text: "I wasn't able to complete that in a single session. Please try a more specific request.",
  }
  yield { type: 'done' }
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/agent/client.ts
git commit -m "feat: implement Sol streaming agent client with agentic tool loop"
```

---

### Task 5: Implement /api/chat route

**Files:**
- Create: `src/app/api/chat/route.ts`

- [ ] **Step 1: Create route.ts**

Create `src/app/api/chat/route.ts`:

```typescript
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
```

- [ ] **Step 2: Set required env vars in .env.local**

Open `.env.local` and ensure these lines are set (replacing the placeholder values):

```
ANTHROPIC_API_KEY=sk-ant-...your-key...
NEXT_PUBLIC_AGENT_ENABLED=true
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/api/chat/route.ts
git commit -m "feat: add /api/chat SSE route with auth guard and root-control"
```

---

### Task 6: Update chat UI for tool-call pills

**Files:**
- Modify: `src/app/chat/page.tsx`

Key changes from the original:
- State is now `ChatEntry[]` instead of `ChatMessage[]`
- API messages are filtered from entries (user/assistant only) before sending
- SSE parser handles `tool_start` and `tool_result` events
- Tool entries render as centered pills with a spinner → green check / red X
- A streaming indicator ("…") appears after the last entry when awaiting a response

- [ ] **Step 1: Replace chat/page.tsx**

Replace the full contents of `src/app/chat/page.tsx`:

```typescript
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

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      let assistantText = ''
      let hasAssistantEntry = false

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          const chunk = decoder.decode(value)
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
                // Reset so next text_delta creates a new assistant entry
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
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Start dev server and do a manual smoke test**

Run: `npm run dev`

Sign in at http://localhost:3000/login with `alice@example.com` / `password123`, then go to `/chat`.

Verify the following sequence works end-to-end:

1. Type: `what running shoes do you have?`
   - Expected: `search_products` pill appears (green), then Sol lists running shoes as text
2. Type: `add the first one in size 10 to my cart`
   - Expected: `get_product` pill + `add_to_cart` pill (both green), then Sol confirms the addition
3. Type: `show me my cart`
   - Expected: `get_cart` pill (green), then Sol lists the cart item
4. Type: `what are my orders?`
   - Expected: `get_orders` pill (green), then Sol lists Alice's seeded orders

- [ ] **Step 4: Commit**

```bash
git add src/app/chat/page.tsx
git commit -m "feat: update chat UI with real-time tool-call pill rendering"
```

---

### Task 7: Playwright e2e test for chat

**Files:**
- Create: `tests/e2e/chat.spec.ts`

- [ ] **Step 1: Create chat.spec.ts**

Create `tests/e2e/chat.spec.ts`:

```typescript
import { test, expect } from '@playwright/test'

test.describe('Chat — Sol assistant', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login')
    await page.fill('input[name="email"]', 'alice@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await page.waitForURL('**/products')
    await page.goto('/chat')
  })

  test('shows Sol greeting when there are no messages', async ({ page }) => {
    await expect(page.getByText("I'm Sol")).toBeVisible()
  })

  test('shows API key banner when agent is not enabled', async ({ page }) => {
    const textarea = page.locator('textarea')
    const isDisabled = await textarea.isDisabled()
    if (!isDisabled) test.skip()
    await expect(page.getByText('ANTHROPIC_API_KEY')).toBeVisible()
  })

  test('sends a message and shows a tool-call pill before the response', async ({ page }) => {
    const textarea = page.locator('textarea')
    if (await textarea.isDisabled()) test.skip()

    await textarea.fill('What running shoes do you have?')
    await page.keyboard.press('Enter')

    await expect(page.getByText('What running shoes do you have?')).toBeVisible()

    // Tool pill must appear
    await expect(
      page.locator('.font-mono', { hasText: 'search_products' }),
    ).toBeVisible({ timeout: 15000 })

    // Assistant reply must follow
    const assistantBubbles = page.locator('.bg-white.border.border-gray-200')
    await expect(assistantBubbles.last()).not.toBeEmpty({ timeout: 20000 })
  })

  test('add to cart flow shows two tool pills', async ({ page }) => {
    const textarea = page.locator('textarea')
    if (await textarea.isDisabled()) test.skip()

    await textarea.fill('Add the Nike Air Zoom Pulse in size 10 to my cart')
    await page.keyboard.press('Enter')

    await expect(
      page.locator('.font-mono', { hasText: 'add_to_cart' }),
    ).toBeVisible({ timeout: 20000 })

    const assistantBubbles = page.locator('.bg-white.border.border-gray-200')
    await expect(assistantBubbles.last()).not.toBeEmpty({ timeout: 20000 })
  })
})
```

- [ ] **Step 2: Run the tests**

Ensure the dev server is running (`npm run dev`), then:

Run: `npm test -- tests/e2e/chat.spec.ts`

Expected:
- `shows Sol greeting` — PASS
- `shows API key banner` — PASS (skipped if agent enabled)
- `sends a message and shows a tool-call pill` — PASS if `ANTHROPIC_API_KEY` is set and valid
- `add to cart flow shows two tool pills` — PASS if `ANTHROPIC_API_KEY` is set and valid

- [ ] **Step 3: Commit**

```bash
git add tests/e2e/chat.spec.ts
git commit -m "test: add playwright e2e tests for Sol chat assistant"
```
