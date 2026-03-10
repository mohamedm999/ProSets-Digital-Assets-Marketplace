import {
  Controller,
  Post,
  Req,
  Headers,
  HttpCode,
  HttpStatus,
  RawBodyRequest,
} from '@nestjs/common'
import { WebhooksService } from '../services/webhooks.service'
import { Public } from '../../../common/decorators'

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  /**
   * Stripe webhook endpoint
   * PUBLIC - Stripe sends events here
   * Must verify signature for security
   */
  @Public()
  @Post('stripe')
  @HttpCode(HttpStatus.OK)
  async handleStripeWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string
  ) {
    const payload = (req.body as any) || Buffer.from(JSON.stringify(req.body))
    await this.webhooksService.handleStripeWebhook(payload, signature)
    
    return { received: true }
  }

  /**
   * Generic webhook endpoint for other services
   * PUBLIC - External services send events here
   */
  @Public()
  @Post('generic')
  @HttpCode(HttpStatus.OK)
  async handleGenericWebhook(
    @Req() req: any,
    @Headers('x-webhook-signature') signature?: string
  ) {
    // TODO: Implement generic webhook handling
    return {
      received: true,
      message: 'Webhook received',
    }
  }
}
