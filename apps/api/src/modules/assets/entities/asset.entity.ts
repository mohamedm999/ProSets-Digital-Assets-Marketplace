// Asset entity - maps to Prisma Asset model
export class Asset {
  id: string
  title: string
  description: string
  price: number
  currency: string // Currency enum
  category: string // AssetCategory enum
  tags: string[]
  thumbnailUrl?: string
  fileUrls: string[] // Presigned URLs for the actual files
  creatorId: string
  status: string // AssetStatus enum
  downloadCount: number
  likesCount: number
  isFeatured: boolean
  createdAt: Date
  updatedAt: Date
}
