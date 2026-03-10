import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../prisma/prisma.service'

@Injectable()
export class StorageService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService
  ) {}

  /**
   * Generates a presigned URL for file download after verifying purchase
   * Implements the secure post-payment download requirement
   */
  async generateDownloadUrl(
    userId: string,
    assetId: string
  ): Promise<string | null> {
    // First verify that the user has purchased this asset
    const purchase = await this.prisma.purchase.findFirst({
      where: {
        userId,
        assetId,
        status: 'COMPLETED',
      },
    })

    if (!purchase) {
      // User hasn't purchased this asset or payment isn't completed
      return null
    }

    // Update download count
    await this.prisma.purchase.update({
      where: { id: purchase.id },
      data: {
        downloadCount: {
          increment: 1,
        },
        downloadExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000), // Expire in 24 hours
      },
    })

    // In a real implementation, this would generate a presigned URL
    // using AWS S3 or Supabase Storage
    const bucketName = this.configService.get<string>('AWS_S3_BUCKET')
    const region = this.configService.get<string>('AWS_REGION')

    // This is a placeholder - in real implementation, use actual storage SDK
    const downloadUrl = `https://${bucketName}.s3.${region}.amazonaws.com/downloads/${assetId}/${Date.now()}?expires-in=86400`

    // Update the purchase with the download URL
    await this.prisma.purchase.update({
      where: { id: purchase.id },
      data: { downloadUrl },
    })

    return downloadUrl
  }

  /**
   * Generates a presigned URL for file upload (for creators)
   */
  async generateUploadUrl(
    filename: string,
    contentType: string,
    userId: string
  ): Promise<{ url: string; fields: any } | null> {
    // Verify that user is a creator
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user || (user.role !== 'CREATOR' && user.role !== 'ADMIN')) {
      return null
    }

    // In a real implementation, this would generate a presigned URL
    // using AWS S3 or Supabase Storage
    const bucketName = this.configService.get<string>('AWS_S3_BUCKET')
    const region = this.configService.get<string>('AWS_REGION')

    // This is a placeholder - in real implementation, use actual storage SDK
    const uploadUrl = `https://${bucketName}.s3.${region}.amazonaws.com/uploads`

    // Generate fields for S3 POST request
    const fields = {
      key: `assets/${userId}/${Date.now()}-${filename}`,
      'Content-Type': contentType,
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
      // ... other required fields
    }

    return { url: uploadUrl, fields }
  }
}
