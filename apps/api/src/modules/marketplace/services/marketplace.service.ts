import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../prisma/prisma.service'
import { Asset } from '../../assets/entities/asset.entity'

@Injectable()
export class MarketplaceService {
  constructor(private prisma: PrismaService) {}

  async getFeaturedAssets(): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: {
        status: 'PUBLISHED',
        isFeatured: true,
      },
      include: { creator: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    })
  }

  async getPopularAssets(): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: {
        status: 'PUBLISHED',
      },
      include: { creator: true },
      orderBy: [{ downloadCount: 'desc' }, { createdAt: 'desc' }],
      take: 10,
    })
  }

  async searchAssets(
    query: string,
    category?: string,
    minPrice?: number,
    maxPrice?: number
  ): Promise<Asset[]> {
    const whereClause: any = {
      status: 'PUBLISHED',
    }

    if (query) {
      whereClause.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { tags: { hasSome: [query] } },
      ]
    }

    if (category) {
      whereClause.category = category
    }

    if (minPrice !== undefined) {
      whereClause.price = { gte: minPrice, ...whereClause.price }
    }

    if (maxPrice !== undefined) {
      whereClause.price = { lte: maxPrice, ...whereClause.price }
    }

    return this.prisma.asset.findMany({
      where: whereClause,
      include: { creator: true },
      orderBy: { createdAt: 'desc' },
    })
  }

  async getAssetsByCategory(category: string): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: {
        status: 'PUBLISHED',
        category,
      },
      include: { creator: true },
      orderBy: { createdAt: 'desc' },
    })
  }

  async getNewArrivals(): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: {
        status: 'PUBLISHED',
      },
      include: { creator: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    })
  }
}
