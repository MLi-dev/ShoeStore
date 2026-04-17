import type { User } from '@/types/user'
import { SEED_USERS } from '@/lib/seed/users'

declare global {
  // eslint-disable-next-line no-var
  var __userStore: Map<string, User> | undefined
}

function getStore(): Map<string, User> {
  if (!globalThis.__userStore) {
    globalThis.__userStore = new Map(SEED_USERS.map((u) => [u.id, u]))
  }
  return globalThis.__userStore
}

export const UserStore = {
  findById: (id: string): User | undefined => getStore().get(id),
  findByEmail: (email: string): User | undefined =>
    [...getStore().values()].find((u) => u.email.toLowerCase() === email.toLowerCase()),
  create: (user: User): User => {
    getStore().set(user.id, user)
    return user
  },
  update: (id: string, patch: Partial<User>): User | null => {
    const store = getStore()
    const existing = store.get(id)
    if (!existing) return null
    const updated = { ...existing, ...patch }
    store.set(id, updated)
    return updated
  },
  list: (): User[] => [...getStore().values()],
}
