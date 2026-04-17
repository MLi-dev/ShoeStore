interface ResetToken {
  token: string
  userId: string
  expiresAt: number
}

declare global {
  // eslint-disable-next-line no-var
  var __resetTokenStore: Map<string, ResetToken> | undefined
}

function getStore(): Map<string, ResetToken> {
  if (!globalThis.__resetTokenStore) {
    globalThis.__resetTokenStore = new Map()
  }
  return globalThis.__resetTokenStore
}

export const ResetTokenStore = {
  create: (token: string, userId: string): ResetToken => {
    const record: ResetToken = {
      token,
      userId,
      expiresAt: Date.now() + 15 * 60 * 1000,
    }
    getStore().set(token, record)
    return record
  },
  consume: (token: string): string | null => {
    const store = getStore()
    const record = store.get(token)
    if (!record) return null
    if (Date.now() > record.expiresAt) {
      store.delete(token)
      return null
    }
    store.delete(token)
    return record.userId
  },
}
