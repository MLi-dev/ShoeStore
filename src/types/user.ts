export interface User {
  id: string
  email: string
  name: string
  passwordHash: string
  role: 'user' | 'admin'
  createdAt: string
}

export type PublicUser = Omit<User, 'passwordHash'>
