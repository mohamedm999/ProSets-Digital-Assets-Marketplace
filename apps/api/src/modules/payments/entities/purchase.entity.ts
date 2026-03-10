// Purchase entity - maps to Prisma Purchase model
export class Purchase {
  id: string
  userId: string
  assetId: string
  price: number
  currency: string // Currency enum
  stripePaymentIntentId: string
  status: string // PurchaseStatus enum
  downloadUrl?: string // Presigned URL for download
  downloadCount: number
  downloadExpiry?: Date // When download link expires
  createdAt: Date
  updatedAt: Date
}
