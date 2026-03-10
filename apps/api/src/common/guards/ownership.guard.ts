import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { PrismaService } from '../../prisma/prisma.service'

/**
 * Guard to check if the user owns the resource they're trying to access
 * Use with @UseGuards(OwnershipGuard) and specify resource type with @ResourceType()
 */
@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest()
    const user = request.user

    if (!user) {
      throw new ForbiddenException('User not authenticated')
    }

    // Admin bypass
    if (user.role === 'ADMIN') {
      return true
    }

    // Get resource type from decorator
    const resourceType = this.reflector.get<string>(
      'resourceType',
      context.getHandler()
    )

    if (!resourceType) {
      return true // No resource type specified, allow access
    }

    const resourceId = request.params.id

    if (!resourceId) {
      throw new ForbiddenException('Resource ID not provided')
    }

    // Check ownership based on resource type
    const isOwner = await this.checkOwnership(resourceType, resourceId, user.id)

    if (!isOwner) {
      throw new ForbiddenException('You do not own this resource')
    }

    return true
  }

  private async checkOwnership(
    resourceType: string,
    resourceId: string,
    userId: string
  ): Promise<boolean> {
    try {
      switch (resourceType) {
        case 'asset':
          const asset = await this.prisma.asset.findUnique({
            where: { id: resourceId },
          })
          if (!asset) throw new NotFoundException('Asset not found')
          return asset.creatorId === userId

        case 'purchase':
          const purchase = await this.prisma.purchase.findUnique({
            where: { id: resourceId },
          })
          if (!purchase) throw new NotFoundException('Purchase not found')
          return purchase.userId === userId

        case 'profile':
          const profile = await this.prisma.userProfile.findUnique({
            where: { id: resourceId },
          })
          if (!profile) throw new NotFoundException('Profile not found')
          return profile.userId === userId

        default:
          return false
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error
      }
      return false
    }
  }
}
