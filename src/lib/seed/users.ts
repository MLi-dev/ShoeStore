import type { User } from '@/types/user'

// Passwords pre-hashed with bcrypt cost 10: "password123"
// Generated offline so seed doesn't require bcrypt at module load time.
const HASHED_PASSWORD = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'

export const SEED_USERS: User[] = [
  {
    id: 'user_alice',
    email: 'alice@example.com',
    name: 'Alice Walker',
    passwordHash: HASHED_PASSWORD,
    role: 'user',
    createdAt: '2025-01-15T10:00:00Z',
  },
  {
    id: 'user_bob',
    email: 'bob@example.com',
    name: 'Bob Chen',
    passwordHash: HASHED_PASSWORD,
    role: 'user',
    createdAt: '2025-02-01T09:30:00Z',
  },
]
