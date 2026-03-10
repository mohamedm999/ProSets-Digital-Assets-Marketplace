import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common'

/**
 * Pipe to validate and parse uploaded files
 */
@Injectable()
export class ParseFilePipe implements PipeTransform {
  constructor(
    private readonly options?: {
      maxSize?: number // in bytes
      allowedMimeTypes?: string[]
      required?: boolean
    }
  ) {}

  transform(file: any | undefined): any {
    // Check if file is required
    if (this.options?.required && !file) {
      throw new BadRequestException('File is required')
    }

    if (!file) {
      return null
    }

    // Check file size
    if (this.options?.maxSize && file.size > this.options.maxSize) {
      throw new BadRequestException(
        `File size exceeds maximum allowed size of ${this.options.maxSize / (1024 * 1024)}MB`
      )
    }

    // Check mime type
    if (
      this.options?.allowedMimeTypes &&
      !this.options.allowedMimeTypes.includes(file.mimetype)
    ) {
      throw new BadRequestException(
        `File type ${file.mimetype} is not allowed. Allowed types: ${this.options.allowedMimeTypes.join(', ')}`
      )
    }

    return file
  }
}

/**
 * Pre-configured pipe for image files
 */
@Injectable()
export class ParseImagePipe extends ParseFilePipe {
  constructor() {
    super({
      maxSize: 5 * 1024 * 1024, // 5MB
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    })
  }
}

/**
 * Pre-configured pipe for asset files (larger size limit)
 */
@Injectable()
export class ParseAssetFilePipe extends ParseFilePipe {
  constructor() {
    super({
      maxSize: 500 * 1024 * 1024, // 500MB
      required: true,
    })
  }
}
