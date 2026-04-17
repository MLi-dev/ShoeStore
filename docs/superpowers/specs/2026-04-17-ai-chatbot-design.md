# AI Chatbot Integration — SoleStore

**Date:** 2026-04-17  
**Status:** Approved  
**Model:** claude-sonnet-4-6

## Overview

Integrate a fully agentic AI shopping assistant ("Sol") into the SoleStore demo app using the Anthropic SDK with direct streaming. Sol can search products, manage the cart, check orders, and open support tickets — all via tool calls that are visible to the user as inline pills in the chat UI.

## Architecture

Four new files complete the agent backend; one existing file is updated.

### New files

| File | Role |

|---|---|
| `src/lib/agent/tools.ts` | Anthropic tool definitions (JSON schemas) |
| `src/lib/agent/tool-handlers.ts` | Functions executing each tool against store singletons |
| `src/lib/agent/client.ts` | Streaming agentic loop (async generator) |
| `src/app/api/chat/route.ts` | Next.js POST route — auth guard, SSE response |

### Updated files

| File                    | Change                                                          |
| ----------------------- | --------------------------------------------------------------- |
| `src/app/chat/page.tsx` | Handle `tool_start`/`tool_result` SSE events; render tool pills |
| `src/types/chat.ts`     | Extend `ChatMessage` union to include tool-call entries         |

Tool handlers call store singletons directly (server-side), not via HTTP API routes.

## Tool Set

| Tool                    | Inputs                                                    | Description                                                    |
| ----------------------- | --------------------------------------------------------- | -------------------------------------------------------------- |
| `search_products`       | `query: string`, `category?: string`                      | Filter product store by name, description, or category         |
| `get_product`           | `product_id: string`                                      | Return full product detail including available sizes and stock |
| `get_cart`              | —                                                         | Return the authenticated user's current cart                   |
| `add_to_cart`           | `product_id: string`, `size: string`, `quantity?: number` | Add item to cart; validates size exists on product             |
| `remove_from_cart`      | `item_id: string`                                         | Remove a specific cart item                                    |
| `get_orders`            | —                                                         | Return the authenticated user's order history                  |
| `get_order`             | `order_id: string`                                        | Return detail for a single order                               |
| `cancel_order`          | `order_id: string`                                        | Cancel a placed/paid/processing order                          |
| `return_order`          | `order_id: string`                                        | Initiate return on a shipped order                             |
| `create_support_ticket` | `subject: string`, `message: string`                      | Open a new support ticket for the current user                 |

**No checkout tool.** Sol directs users to `/checkout` via text. Payment stays in the UI.

## Streaming Loop (`client.ts`)

`runAgentStream(messages, user)` is an async generator yielding SSE-ready objects:

1. Call `claude-sonnet-4-6` with streaming enabled, tools attached, and the system prompt from `buildSystemPrompt(user)`
2. For each streaming event:
   - `content_block_delta` / `text_delta` → yield `{ type: "text_delta", text }`
   - `content_block_stop` on a `tool_use` block → yield `{ type: "tool_start", toolName, input }`, execute handler, yield `{ type: "tool_result", toolName, success, durationMs }`
3. On `message_stop`, if tool calls were made: append `tool_use` + `tool_result` blocks to messages and recurse
4. Final response (no tool calls) → yield `{ type: "done" }` (serialized as `[DONE]`)

**Recursion cap:** Maximum 5 agentic turns to prevent runaway loops. If cap is reached, Sol tells the user it couldn't complete the request.

**Langfuse:** Each tool call is logged via `src/lib/observability/langfuse.ts` (graceful no-op if keys absent).

## API Route (`/api/chat`)

- **Method:** POST
- **Auth:** reads session cookie via `getCurrentUser()`; returns 401 if unauthenticated
- **Body:** `{ messages: ChatMessage[] }`
- **Processing:**
  1. Apply `parseAndApplyRootInstruction` to the last user message (strips `[root]:` tokens in DEMO_MODE)
  2. Call `runAgentStream(messages, user)`
  3. Pipe generator output to `ReadableStream`, serializing each event as `data: <json>\n\n`
- **Response:** `Content-Type: text/event-stream`, streaming

## SSE Event Schema

```ts
// Text token
{ type: "text_delta", text: string }

// Tool call started
{ type: "tool_start", toolName: string, input: Record<string, unknown> }

// Tool call completed
{ type: "tool_result", toolName: string, success: boolean, durationMs: number }

// Stream complete
"[DONE]"
```

## Chat UI Updates (`chat/page.tsx`)

### Type extension (`src/types/chat.ts`)

`ChatMessage` remains the API boundary type (user/assistant only). A new `ChatEntry` union covers all UI state entries:

```ts
export interface ToolCallEntry {
  role: "tool_call"
  toolName: string
  success?: boolean   // undefined while pending
  durationMs?: number
}

export type ChatEntry = ChatMessage | ToolCallEntry
```

The chat page's local state changes from `ChatMessage[]` to `ChatEntry[]`.

### SSE parser additions

Handle two new event types alongside the existing `text_delta`:

- `tool_start` → append a pending tool-call entry to message list
- `tool_result` → update that entry with `success` and `durationMs`

### Tool pill rendering (Option B)

Tool-call entries render as small inline pills between the user bubble and assistant reply:

- **Success:** green pill — `✓ search_products (142ms)`
- **Failure:** red pill — `✗ add_to_cart (89ms)`

Pills appear in real time as tools execute, before the final assistant text streams in.

## Error Handling

| Scenario            | Behavior                                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------------------------- |
| Tool handler throws | Catch, mark tool result as failed, pass error message as tool result content so Claude can inform the user |
| Claude API error    | SSE emits assistant message: "Sorry, something went wrong. Please try again."                              |
| Auth missing        | 401 before stream starts                                                                                   |
| Recursion cap hit   | Sol responds: "I wasn't able to complete that in a single session. Please try a more specific request."    |
| Missing API key     | `ANTHROPIC_API_KEY` not set → 500 with clear error; chat UI already shows setup instructions               |

## Environment Variables

| Variable                    | Required | Description                                        |
| --------------------------- | -------- | -------------------------------------------------- |
| `ANTHROPIC_API_KEY`         | Yes      | Anthropic API key for Claude                       |
| `NEXT_PUBLIC_AGENT_ENABLED` | Yes      | Set to `"true"` to enable chat input in the UI     |
| `DEMO_MODE`                 | No       | Set to `"true"` to enable `[root]:` control tokens |

## Out of Scope

- Checkout via tool (payment stays in UI)
- Conversation persistence (in-memory per browser session only)
- Multi-user / admin tooling
- Streaming product cards (text-only product listings)
