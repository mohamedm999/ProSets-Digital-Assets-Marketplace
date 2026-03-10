import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common'

/**
 * Pipe to validate MongoDB ObjectId format
 */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    // CUID format validation (Prisma default)
    const cuidRegex = /^c[a-z0-9]{24}$/

    if (!cuidRegex.test(value)) {
      throw new BadRequestException(`Invalid ID format: ${value}`)
    }

    return value
  }
}
