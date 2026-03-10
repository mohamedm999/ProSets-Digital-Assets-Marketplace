import {
  IsString,
  IsNumber,
  IsEnum,
  IsArray,
  IsOptional,
  IsUrl,
  Min,
  MaxLength,
  MinLength,
} from 'class-validator'
import { Type } from 'class-transformer'

enum AssetCategory {
  GRAPHICS = 'GRAPHICS',
  TEMPLATES = 'TEMPLATES',
  FONTS = 'FONTS',
  PHOTOS = 'PHOTOS',
  VIDEOS = 'VIDEOS',
  AUDIO = 'AUDIO',
  PLUGINS = 'PLUGINS',
  OTHER = 'OTHER',
}

enum Currency {
  USD = 'USD',
  EUR = 'EUR',
}

export class CreateAssetDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  description: string

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  price: number

  @IsEnum(Currency)
  @IsOptional()
  currency?: Currency

  @IsEnum(AssetCategory)
  category: AssetCategory

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[]

  @IsUrl()
  @IsOptional()
  thumbnailUrl?: string

  @IsArray()
  @IsUrl({}, { each: true })
  @IsOptional()
  fileUrls?: string[]
}

export class UpdateAssetDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  @IsOptional()
  title?: string

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  @IsOptional()
  description?: string

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  price?: number

  @IsEnum(Currency)
  @IsOptional()
  currency?: Currency

  @IsEnum(AssetCategory)
  @IsOptional()
  category?: AssetCategory

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[]

  @IsUrl()
  @IsOptional()
  thumbnailUrl?: string

  @IsArray()
  @IsUrl({}, { each: true })
  @IsOptional()
  fileUrls?: string[]

  @IsEnum(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
  @IsOptional()
  status?: string
}

export class FilterAssetDto {
  @IsEnum(AssetCategory)
  @IsOptional()
  category?: AssetCategory

  @IsString()
  @IsOptional()
  search?: string

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  minPrice?: number

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  maxPrice?: number

  @IsString()
  @IsOptional()
  creatorId?: string

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  page?: number

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  limit?: number
}
