import { IsString, IsNumber, IsEnum, Min } from 'class-validator'
import { Type } from 'class-transformer'

enum Currency {
  USD = 'USD',
  EUR = 'EUR',
}

export class CreatePaymentIntentDto {
  @IsString()
  assetId: string
}

export class ConfirmPaymentDto {
  @IsString()
  paymentIntentId: string

  @IsString()
  assetId: string
}

export class WebhookEventDto {
  @IsString()
  id: string

  @IsString()
  type: string

  @IsString()
  object: string
}

export class RefundDto {
  @IsString()
  purchaseId: string

  @IsString()
  @Min(1)
  reason: string
}
