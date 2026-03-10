import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { StorageService } from '../services/storage.service'
import { GenerateUploadUrlDto, GenerateDownloadUrlDto } from '../dto'
import { CurrentUser, Roles } from '../../../common/decorators'
import { ParseImagePipe, ParseAssetFilePipe } from '../../../common/pipes'

@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  /**
   * Generate presigned URL for downloading purchased asset
   * Requires authentication and purchase verification
   */
  @Post('download-url')
  @HttpCode(HttpStatus.OK)
  async generateDownloadUrl(
    @Body() dto: GenerateDownloadUrlDto,
    @CurrentUser('id') userId: string
  ) {
    const url = await this.storageService.generateDownloadUrl(
      userId,
      dto.assetId
    )

    if (!url) {
      return {
        error: 'Access denied. Asset not purchased or payment not completed.',
      }
    }

    return { url, expiresIn: '5 minutes' }
  }

  /**
   * Generate presigned URL for uploading files
   * Requires CREATOR or ADMIN role
   */
  @Roles('CREATOR', 'ADMIN')
  @Post('upload-url')
  @HttpCode(HttpStatus.OK)
  async generateUploadUrl(
    @Body() dto: GenerateUploadUrlDto,
    @CurrentUser('id') userId: string
  ) {
    const result = await this.storageService.generateUploadUrl(
      dto.filename,
      dto.contentType,
      userId
    )

    if (!result) {
      return {
        error: 'Access denied. Only creators and admins can upload files.',
      }
    }

    return result
  }

  /**
   * Upload asset thumbnail (direct upload)
   * Requires CREATOR or ADMIN role
   * Max 5MB, images only
   */
  @Roles('CREATOR', 'ADMIN')
  @Post('upload/thumbnail')
  @UseInterceptors(FileInterceptor('file'))
  @HttpCode(HttpStatus.CREATED)
  async uploadThumbnail(
    @UploadedFile(new ParseImagePipe()) file: any,
    @CurrentUser('id') userId: string
  ) {
    // TODO: Implement actual file upload to S3/Supabase
    return {
      message: 'Thumbnail uploaded successfully',
      filename: file.originalname,
      size: file.size,
      mimetype: file.mimetype,
      url: `https://storage.example.com/thumbnails/${userId}/${Date.now()}-${file.originalname}`,
    }
  }

  /**
   * Upload asset file (direct upload)
   * Requires CREATOR or ADMIN role
   * Max 500MB
   */
  @Roles('CREATOR', 'ADMIN')
  @Post('upload/asset')
  @UseInterceptors(FileInterceptor('file'))
  @HttpCode(HttpStatus.CREATED)
  async uploadAsset(
    @UploadedFile(new ParseAssetFilePipe()) file: any,
    @CurrentUser('id') userId: string
  ) {
    // TODO: Implement actual file upload to S3/Supabase
    return {
      message: 'Asset file uploaded successfully',
      filename: file.originalname,
      size: file.size,
      mimetype: file.mimetype,
      url: `https://storage.example.com/assets/${userId}/${Date.now()}-${file.originalname}`,
    }
  }

  /**
   * Upload preview media (images, videos for product showcase)
   * Requires CREATOR or ADMIN role
   */
  @Roles('CREATOR', 'ADMIN')
  @Post('upload/preview')
  @UseInterceptors(FileInterceptor('file'))
  @HttpCode(HttpStatus.CREATED)
  async uploadPreview(
    @UploadedFile() file: any,
    @CurrentUser('id') userId: string
  ) {
    // TODO: Implement preview file upload
    return {
      message: 'Preview media uploaded successfully',
      filename: file.originalname,
      size: file.size,
      url: `https://storage.example.com/previews/${userId}/${Date.now()}-${file.originalname}`,
    }
  }

  /**
   * Get storage usage statistics for creator
   * Requires CREATOR or ADMIN role
   */
  @Roles('CREATOR', 'ADMIN')
  @Get('stats')
  async getStorageStats(@CurrentUser('id') userId: string) {
    // TODO: Implement storage statistics
    return {
      message: 'Storage statistics - to be implemented',
      userId,
      totalSize: 0,
      fileCount: 0,
    }
  }
}
