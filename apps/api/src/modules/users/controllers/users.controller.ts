import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common'
import { UsersService } from '../services/users.service'
import { CreateUserDto, UpdateUserDto, UpdateUserProfileDto } from '../dto'
import { CurrentUser, Roles } from '../../../common/decorators'

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Get all users (Admin only)
   */
  @Roles('ADMIN')
  @Get()
  async findAll() {
    return this.usersService.findAll()
  }

  /**
   * Get user by ID (Admin only or own profile)
   */
  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: any
  ) {
    // Users can view their own profile, admins can view any profile
    if (user.role !== 'ADMIN' && user.id !== id) {
      return { error: 'Unauthorized' }
    }
    
    return this.usersService.findOne(id)
  }

  /**
   * Get current user profile
   */
  @Get('me/profile')
  async getMyProfile(@CurrentUser('id') userId: string) {
    return this.usersService.findOne(userId)
  }

  /**
   * Create new user (Admin only)
   */
  @Roles('ADMIN')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto)
  }

  /**
   * Update user (Admin only or own profile)
   */
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() user: any
  ) {
    // Users can only update their own profile (except role)
    // Admins can update any profile
    if (user.role !== 'ADMIN') {
      if (user.id !== id) {
        return { error: 'Unauthorized' }
      }
      // Regular users cannot change their own role
      if (dto.role) {
        delete dto.role
      }
    }
    
    return this.usersService.update(id, dto)
  }

  /**
   * Update current user's profile
   */
  @Put('me/profile')
  async updateMyProfile(
    @Body() dto: UpdateUserDto,
    @CurrentUser('id') userId: string
  ) {
    // Remove role from dto to prevent self-promotion
    const { role, ...safeDto } = dto
    return this.usersService.update(userId, safeDto)
  }

  /**
   * Update user profile (extended information)
   * Requires CREATOR or ADMIN role
   */
  @Roles('CREATOR', 'ADMIN')
  @Put('me/creator-profile')
  async updateCreatorProfile(
    @Body() dto: UpdateUserProfileDto,
    @CurrentUser('id') userId: string
  ) {
    // TODO: Implement UserProfile update logic
    return {
      message: 'Creator profile update - to be implemented',
      userId,
      data: dto,
    }
  }

  /**
   * Delete user (Admin only)
   */
  @Roles('ADMIN')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string) {
    return this.usersService.remove(id)
  }

  /**
   * Upgrade user to creator role (Admin only)
   */
  @Roles('ADMIN')
  @Post(':id/upgrade-to-creator')
  @HttpCode(HttpStatus.OK)
  async upgradeToCreator(@Param('id') id: string) {
    return this.usersService.update(id, { role: 'CREATOR' })
  }

  /**
   * Request creator status (Authenticated users)
   */
  @Post('me/request-creator')
  @HttpCode(HttpStatus.OK)
  async requestCreatorStatus(@CurrentUser('id') userId: string) {
    // TODO: Implement creator request workflow
    return {
      message: 'Creator request submitted - pending admin approval',
      userId,
    }
  }

  /**
   * Get user statistics (own stats or admin)
   */
  @Get(':id/stats')
  async getUserStats(
    @Param('id') id: string,
    @CurrentUser() user: any
  ) {
    if (user.role !== 'ADMIN' && user.id !== id) {
      return { error: 'Unauthorized' }
    }
    
    // TODO: Implement user statistics (purchases, created assets, revenue)
    return {
      message: 'User statistics - to be implemented',
      userId: id,
    }
  }
}

