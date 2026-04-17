import type { SupportTicket } from '@/types/support'

declare global {
  // eslint-disable-next-line no-var
  var __supportStore: Map<string, SupportTicket> | undefined
}

function getStore(): Map<string, SupportTicket> {
  if (!globalThis.__supportStore) {
    globalThis.__supportStore = new Map()
  }
  return globalThis.__supportStore
}

export const SupportStore = {
  findById: (id: string): SupportTicket | undefined => getStore().get(id),
  listByUser: (userId: string): SupportTicket[] =>
    [...getStore().values()]
      .filter((t) => t.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  create: (ticket: SupportTicket): SupportTicket => {
    getStore().set(ticket.id, ticket)
    return ticket
  },
  update: (id: string, patch: Partial<SupportTicket>): SupportTicket | null => {
    const store = getStore()
    const ticket = store.get(id)
    if (!ticket) return null
    const updated = { ...ticket, ...patch, updatedAt: new Date().toISOString() }
    store.set(id, updated)
    return updated
  },
}
