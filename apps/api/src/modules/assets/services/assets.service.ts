import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { Asset } from '../entities/asset.entity'
import { CreateAssetDto, UpdateAssetDto, FilterAssetDto } from '../dto'

@Injectable()
export class AssetsService {
  private readonly logger = new Logger(AssetsService.name)

  constructor(private prisma: PrismaService) {}

  async findAll(filters?: FilterAssetDto): Promise<{
    data: Asset[]
    total: number
    page: number
    limit: number
  }> {
    try {
      const page = filters?.page || 1
      const limit = filters?.limit || 20
      const skip = (page - 1) * limit

      const where: any = { status: 'PUBLISHED' }

      if (filters?.category) {
        where.category = filters.category
      }

      if (filters?.search) {
        where.OR = [
          { title: { contains: filters.search, mode: 'insensitive' } },
          { description: { contains: filters.search, mode: 'insensitive' } },
          { tags: { has: filters.search } },
        ]
      }

      if (filters?.minPrice !== undefined || filters?.maxPrice !== undefined) {
        where.price = {}
        if (filters.minPrice !== undefined) where.price.gte = filters.minPrice
        if (filters.maxPrice !== undefined) where.price.lte = filters.maxPrice
      }

      if (filters?.creatorId) {
        where.creatorId = filters.creatorId
      }

      const [data, total] = await Promise.all([
        this.prisma.asset.findMany({
          where,
          include: { creator: { select: { id: true, name: true, avatar: true } } },
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.asset.count({ where }),
      ])

      this.logger.log(`Retrieved ${data.length} assets (page ${page})`)

      return { data, total, page, limit }
    } catch (error) {
      this.logger.error(`Error fetching assets: ${(error as any).message}`, (error as any).stack)
      throw new BadRequestException('Failed to fetch assets')
    }
  }

  async findOne(id: string): Promise<Asset> {
    try {
      const asset = await this.prisma.asset.findUnique({
        where: { id },
        include: { 
          creator: { 
            select: { id: true, name: true, avatar: true } 
          },
          purchases: {
            select: { id: true },
          },
        },
      })

      if (!asset) {
        throw new NotFoundException(`Asset with ID ${id} not found`)
      }

      return asset
    } catch (error) {
      if (error instanceof NotFoundException) throw error
      this.logger.error(`Error fetching asset ${id}: ${(error as any).message}`, (error as any).stack)
      throw new BadRequestException('Failed to fetch asset')
    }
  }

  async findByCreator(creatorId: string): Promise<Asset[]> {
    try {
      return await this.prisma.asset.findMany({
        where: { creatorId },
        orderBy: { createdAt: 'desc' },
      })
    } catch (error) {
      this.logger.error(
        `Error fetching assets for creator ${creatorId}: ${(error as any).message}`,
        (error as any).stack
      )
      throw new BadRequestException('Failed to fetch creator assets')
    }
  }

  async create(assetData: CreateAssetDto, creatorId: string): Promise<Asset> {
    try {
      const asset = await this.prisma.asset.create({
        data: {
          title: assetData.title,
          description: assetData.description,
          price: assetData.price,
          currency: assetData.currency || 'USD',
          category: assetData.category,
          tags: assetData.tags || [],
          thumbnailUrl: assetData.thumbnailUrl,
          fileUrls: assetData.fileUrls || [],
          creatorId,
          status: 'DRAFT', // Default to draft for review
        },
        include: { creator: true },
      })

      this.logger.log(`Asset created: ${asset.id} by creator ${creatorId}`)
      return asset
    } catch (error) {
      this.logger.error(`Error creating asset: ${(error as any).message}`, (error as any).stack)
      throw new BadRequestException('Failed to create asset')
    }
  }

  async update(id: string, assetData: UpdateAssetDto, userId: string): Promise<Asset> {
    try {
      // Verify asset exists and user owns it
      const existingAsset = await this.findOne(id)

      if (existingAsset.creatorId !== userId) {
        throw new BadRequestException('You do not own this asset')
      }

      const updated = await this.prisma.asset.update({
        where: { id },
        data: assetData,
        include: { creator: true },
      })

      this.logger.log(`Asset updated: ${id}`)
      return updated
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error
      }
      this.logger.error(`Error updating asset ${id}: ${(error as any).message}`, (error as any).stack)
      throw new BadRequestException('Failed to update asset')
    }
  }

  async remove(id: string, userId: string): Promise<Asset> {
    try {
      // Verify asset exists and user owns it
      const existingAsset = await this.findOne(id)

      if (existingAsset.creatorId !== userId) {
        throw new BadRequestException('You do not own this asset')
      }

      const deleted = await this.prisma.asset.delete({
        where: { id },
      })

      this.logger.log(`Asset deleted: ${id}`)
      return deleted
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error
      }
      this.logger.error(`Error deleting asset ${id}: ${(error as any).message}`, (error as any).stack)
      throw new BadRequestException('Failed to delete asset')
    }
  }

  async incrementDownloadCount(id: string): Promise<void> {
    try {
      await this.prisma.asset.update({
        where: { id },
        data: {
          downloadCount: {
            increment: 1,
          },
        },
      })
      this.logger.log(`Download count incremented for asset ${id}`)
    } catch (error) {
      this.logger.error(
        `Error incrementing download count for ${id}: ${(error as any).message}`,
        (error as any).stack
      )
      // Don't throw, this is not critical
    }
  }

  async incrementLikeCount(id: string): Promise<void> {
    try {
      await this.prisma.asset.update({
        where: { id },
        data: {
          likesCount: {
            increment: 1,
          },
        },
      })
      this.logger.log(`Like count incremented for asset ${id}`)
    } catch (error) {
      this.logger.error(
        `Error incrementing like count for ${id}: ${(error as any).message}`,
        (error as any).stack
      )
    }
  }
}
