import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common'
import { AssetsService } from '../services/assets.service'
import { CreateAssetDto, UpdateAssetDto, FilterAssetDto } from '../dto'
import { CurrentUser, Roles, Public, ResourceType } from '../../../common/decorators'
import { OwnershipGuard } from '../../../common/guards'

@Controller('assets')
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  /**
   * Get all assets with optional filters
   * PUBLIC - No authentication required
   */
  @Public()
  @Get()
  async findAll(@Query() filters: FilterAssetDto) {
    return this.assetsService.findAll(filters)
  }

  /**
   * Get single asset by ID
   * PUBLIC - No authentication required
   */
  @Public()
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.assetsService.findOne(id)
  }

  /**
   * Get assets by creator ID
   * PUBLIC - No authentication required
   */
  @Public()
  @Get('creator/:creatorId')
  async findByCreator(@Param('creatorId') creatorId: string) {
    return this.assetsService.findByCreator(creatorId)
  }

  /**
   * Get current user's assets
   * Requires authentication
   */
  @Get('my/assets')
  async getMyAssets(@CurrentUser('id') userId: string) {
    return this.assetsService.findByCreator(userId)
  }

  /**
   * Create new asset
   * Requires CREATOR or ADMIN role
   */
  @Roles('CREATOR', 'ADMIN')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() dto: CreateAssetDto,
    @CurrentUser('id') userId: string
  ) {
    return this.assetsService.create(dto, userId)
  }

  /**
   * Update asset
   * Requires ownership or ADMIN role
   */
  @UseGuards(OwnershipGuard)
  @ResourceType('asset')
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateAssetDto,
    @CurrentUser('id') userId: string
  ) {
    return this.assetsService.update(id, dto, userId)
  }

  /**
   * Delete asset
   * Requires ownership or ADMIN role
   */
  @UseGuards(OwnershipGuard)
  @ResourceType('asset')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id') id: string,
    @CurrentUser('id') userId: string
  ) {
    return this.assetsService.remove(id, userId)
  }

  /**
   * Increment like count for an asset
   * Requires authentication
   */
  @Post(':id/like')
  @HttpCode(HttpStatus.OK)
  async likeAsset(@Param('id') id: string) {
    await this.assetsService.incrementLikeCount(id)
    return { message: 'Asset liked successfully' }
  }
}
