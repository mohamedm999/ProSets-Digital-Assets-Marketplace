import {
  IsString,
  IsEmail,
  IsEnum,
  IsOptional,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator'

enum UserRole {
  USER = 'USER',
  CREATOR = 'CREATOR',
  ADMIN = 'ADMIN',
}

export class CreateUserDto {
  @IsEmail()
  email: string

  @IsString()
  @MinLength(3)
  @MaxLength(100)
  name: string

  @IsUrl()
  @IsOptional()
  avatar?: string

  @IsEnum(UserRole)
  @IsOptional()
  role?: UserRole
}

export class UpdateUserDto {
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  @IsOptional()
  name?: string

  @IsUrl()
  @IsOptional()
  avatar?: string

  @IsEnum(UserRole)
  @IsOptional()
  role?: UserRole
}

export class UpdateUserProfileDto {
  @IsString()
  @MaxLength(500)
  @IsOptional()
  bio?: string

  @IsUrl()
  @IsOptional()
  website?: string

  @IsString()
  @IsOptional()
  twitter?: string

  @IsString()
  @IsOptional()
  instagram?: string
}
