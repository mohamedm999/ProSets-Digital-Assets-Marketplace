import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  RawBodyRequest,
  Req,
  Headers,
} from '@nestjs/common'
import { PaymentsService } from '../services/payments.service'
import { CreatePaymentIntentDto } from '../dto'
import { CurrentUser, Roles, Public } from '../../../common/decorators'

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  /**
   * Create payment intent for asset purchase
   * Requires authentication
   */
  @Post('create-intent')
  @HttpCode(HttpStatus.OK)
  async createPaymentIntent(
    @Body() dto: CreatePaymentIntentDto,
    @CurrentUser('id') userId: string
  ) {
    return this.paymentsService.createPaymentIntent(userId, dto.assetId)
  }

  /**
   * Get all purchases (Admin only)
   */
  @Roles('ADMIN')
  @Get()
  async findAll() {
    return this.paymentsService.findAll()
  }

  /**
   * Get purchase by ID
   * User can only view their own purchases, admins can view all
   */
  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: any
  ) {
    const purchase = await this.paymentsService.findOne(id)
    
    // Check if user owns this purchase or is admin
    if (user.role !== 'ADMIN' && purchase.userId !== user.id) {
      return { error: 'Unauthorized' }
    }
    
    return purchase
  }

  /**
   * Get current user's purchases
   * Requires authentication
   */
  @Get('my/purchases')
  async getMyPurchases(@CurrentUser('id') userId: string) {
    return this.paymentsService.findByUser(userId)
  }

  /**
   * Get purchases for a specific asset (Creator/Admin only)
   */
  @Roles('CREATOR', 'ADMIN')
  @Get('asset/:assetId')
  async getPurchasesByAsset(@Param('assetId') assetId: string) {
    return this.paymentsService.findByAsset(assetId)
  }

  /**
   * Get creator's revenue statistics
   * Requires CREATOR or ADMIN role
   */
  @Roles('CREATOR', 'ADMIN')
  @Get('revenue/stats')
  async getRevenue(@CurrentUser('id') userId: string) {
    return this.paymentsService.getCreatorRevenue(userId)
  }

  /**
   * Stripe webhook endpoint
   * PUBLIC - Stripe sends events here
   */
  @Public()
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string
  ) {
    // TODO: Verify Stripe signature and process webhook
    // const event = stripe.webhooks.constructEvent(req.rawBody, signature, webhookSecret)
    // await this.paymentsService.handleWebhook(event)
    
    return { received: true }
  }

  /**
   * Record download for a purchase
   * Requires authentication and purchase ownership
   */
  @Post(':id/download')
  @HttpCode(HttpStatus.OK)
  async recordDownload(
    @Param('id') id: string,
    @CurrentUser('id') userId: string
  ) {
    const purchase = await this.paymentsService.findOne(id)
    
    if (purchase.userId !== userId) {
      return { error: 'Unauthorized' }
    }
    
    await this.paymentsService.recordDownload(id)
    return { message: 'Download recorded' }
  }
}
