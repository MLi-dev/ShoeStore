import { customAlphabet } from 'nanoid'

const alpha = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 12)

export function generateId(prefix?: string): string {
  return prefix ? `${prefix}_${alpha()}` : alpha()
}
