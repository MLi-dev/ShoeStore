import Anthropic from '@anthropic-ai/sdk'
import { buildSystemPrompt } from './system-prompt'
import { AGENT_TOOLS } from './tools'
import { executeToolCall } from './tool-handlers'
import { observability } from '@/lib/observability/langfuse'
import type { ChatMessage } from '@/types/chat'
import type { User } from '@/types/user'

const anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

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
  let messages: MessageParam[] = initialMessages.map((m) => ({
    role: m.role,
    content: m.content,
  }))

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const stream = anthropicClient.messages.stream({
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
          try {
            resultContent = JSON.stringify(result)
          } catch (serializeErr) {
            throw new Error(
              `Tool result serialization failed: ${serializeErr instanceof Error ? serializeErr.message : String(serializeErr)}`,
            )
          }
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
