import { IsString, IsEnum, IsOptional } from 'class-validator'

export class GenerateUploadUrlDto {
  @IsString()
  filename: string

  @IsString()
  contentType: string

  @IsEnum(['asset', 'thumbnail', 'preview'])
  fileType: 'asset' | 'thumbnail' | 'preview'
}

export class GenerateDownloadUrlDto {
  @IsString()
  assetId: string
}
