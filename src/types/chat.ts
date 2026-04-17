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
