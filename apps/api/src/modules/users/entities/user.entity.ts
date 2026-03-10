// User entity - maps to Prisma User model
export class User {
  id: string
  email: string
  name: string
  avatar?: string
  role: string // UserRole enum
  createdAt: Date
  updatedAt: Date
}
