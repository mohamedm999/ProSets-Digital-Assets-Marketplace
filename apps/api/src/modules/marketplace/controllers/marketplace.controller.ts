import { Controller, Get, Query, Param } from '@nestjs/common'
import { MarketplaceService } from '../services/marketplace.service'
import { Public } from '../../../common/decorators'
import { FilterAssetDto } from '../../assets/dto'

@Controller('marketplace')
export class MarketplaceController {
  constructor(private readonly marketplaceService: MarketplaceService) {}

  /**
   * Get featured assets
   * PUBLIC - No authentication required
   */
  @Public()
  @Get('featured')
  async getFeaturedAssets() {
    return this.marketplaceService.getFeaturedAssets()
  }

  /**
   * Get popular assets (by download count)
   * PUBLIC - No authentication required
   */
  @Public()
  @Get('popular')
  async getPopularAssets() {
    return this.marketplaceService.getPopularAssets()
  }

  /**
   * Get new arrivals (recently published)
   * PUBLIC - No authentication required
   */
  @Public()
  @Get('new-arrivals')
  async getNewArrivals() {
    return this.marketplaceService.getNewArrivals()
  }

  /**
   * Search assets with filters
   * PUBLIC - No authentication required
   * Supports: query, category, price range, pagination
   */
  @Public()
  @Get('search')
  async searchAssets(@Query() filters: FilterAssetDto) {
    const { search, category, minPrice, maxPrice } = filters
    
    return this.marketplaceService.searchAssets(
      search,
      category,
      minPrice,
      maxPrice
    )
  }

  /**
   * Get assets by category
   * PUBLIC - No authentication required
   */
  @Public()
  @Get('category/:category')
  async getAssetsByCategory(@Param('category') category: string) {
    return this.marketplaceService.getAssetsByCategory(category)
  }

  /**
   * Get all available categories with asset counts
   * PUBLIC - No authentication required
   */
  @Public()
  @Get('categories')
  async getCategories() {
    // TODO: Implement category list with counts
    return {
      categories: [
        { name: 'GRAPHICS', count: 0 },
        { name: 'TEMPLATES', count: 0 },
        { name: 'FONTS', count: 0 },
        { name: 'PHOTOS', count: 0 },
        { name: 'VIDEOS', count: 0 },
        { name: 'AUDIO', count: 0 },
        { name: 'PLUGINS', count: 0 },
        { name: 'OTHER', count: 0 },
      ],
    }
  }

  /**
   * Get trending assets (by likes and recent downloads)
   * PUBLIC - No authentication required
   */
  @Public()
  @Get('trending')
  async getTrendingAssets() {
    // TODO: Implement trending algorithm
    return this.marketplaceService.getPopularAssets()
  }

  /**
   * Get free assets
   * PUBLIC - No authentication required
   */
  @Public()
  @Get('free')
  async getFreeAssets() {
    return this.marketplaceService.searchAssets(undefined, undefined, 0, 0)
  }

  /**
   * Get marketplace statistics
   * PUBLIC - No authentication required
   */
  @Public()
  @Get('stats')
  async getMarketplaceStats() {
    // TODO: Implement marketplace statistics
    return {
      totalAssets: 0,
      totalCreators: 0,
      totalPurchases: 0,
      categories: 8,
    }
  }
}
