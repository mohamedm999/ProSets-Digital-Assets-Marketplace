import { SetMetadata } from '@nestjs/common'

export const RESOURCE_TYPE_KEY = 'resourceType'

/**
 * Decorator to specify the resource type for ownership verification
 * Usage: @ResourceType('asset')
 */
export const ResourceType = (type: string) =>
  SetMetadata(RESOURCE_TYPE_KEY, type)
