// User-related types
export interface User {
  id: string
  email: string
  name: string
  avatar?: string
  role: UserRole
  createdAt: Date
  updatedAt: Date
}

export enum UserRole {
  USER = 'USER',
  CREATOR = 'CREATOR',
  ADMIN = 'ADMIN',
}

export interface UserProfile {
  id: string
  userId: string
  bio?: string
  website?: string
  socialLinks?: SocialLinks
  isVerifiedCreator: boolean
}

export interface SocialLinks {
  twitter?: string
  instagram?: string
  website?: string
}

// Asset-related types
export interface Asset {
  id: string
  title: string
  description: string
  price: number
  currency: Currency
  category: AssetCategory
  tags: string[]
  thumbnailUrl?: string
  fileUrls: string[] // Presigned URLs
  creatorId: string
  creator: User
  status: AssetStatus
  downloadCount: number
  likesCount: number
  isFeatured: boolean
  createdAt: Date
  updatedAt: Date
}

export enum AssetStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum AssetCategory {
  GRAPHICS = 'GRAPHICS',
  TEMPLATES = 'TEMPLATES',
  FONTS = 'FONTS',
  PHOTOS = 'PHOTOS',
  VIDEOS = 'VIDEOS',
  AUDIO = 'AUDIO',
  PLUGINS = 'PLUGINS',
  OTHER = 'OTHER',
}

export enum Currency {
  USD = 'USD',
  EUR = 'EUR',
}

// Purchase-related types
export interface Purchase {
  id: string
  userId: string
  user: User
  assetId: string
  asset: Asset
  price: number
  currency: Currency
  stripePaymentIntentId: string
  status: PurchaseStatus
  createdAt: Date
  updatedAt: Date
}

export enum PurchaseStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

// Payment-related types
export interface PaymentIntent {
  id: string
  amount: number
  currency: Currency
  status: PaymentIntentStatus
  clientSecret: string
}

export enum PaymentIntentStatus {
  REQUIRES_PAYMENT_METHOD = 'requires_payment_method',
  REQUIRES_CONFIRMATION = 'requires_confirmation',
  REQUIRES_ACTION = 'requires_action',
  PROCESSING = 'processing',
  SUCCEEDED = 'succeeded',
  CANCELED = 'canceled',
}

// Storage-related types
export interface PresignedUrl {
  url: string
  fields?: Record<string, string> // For S3 POST requests
  expiresAt: Date
}

export interface UploadRequest {
  filename: string
  contentType: string
  size: number
}

// API Response types
export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: {
    message: string
    code?: string
  }
}

// Auth-related types
export interface AuthUser {
  id: string
  email: string
  name: string
  picture?: string
  role: UserRole
}

// Search and filtering types
export interface SearchFilters {
  query?: string
  category?: AssetCategory
  minPrice?: number
  maxPrice?: number
  tags?: string[]
  sortBy?: SortBy
  sortOrder?: SortOrder
}

export enum SortBy {
  CREATED_AT = 'createdAt',
  PRICE = 'price',
  DOWNLOADS = 'downloadCount',
  LIKES = 'likesCount',
}

export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

// Webhook types
export interface StripeWebhookEvent {
  id: string
  object: 'event'
  api_version: string
  created: number
  data: {
    object: any
  }
  livemode: boolean
  pending_webhooks: number
  request: {
    id: string | null
    idempotency_key: string | null
  }
  type: StripeEventType
}

export enum StripeEventType {
  PAYMENT_INTENT_SUCCEEDED = 'payment_intent.succeeded',
  PAYMENT_INTENT_PAYMENT_FAILED = 'payment_intent.payment_failed',
  CHECKOUT_SESSION_COMPLETED = 'checkout.session.completed',
}
