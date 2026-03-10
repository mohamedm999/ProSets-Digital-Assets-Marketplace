import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../prisma/prisma.service'

@Injectable()
export class WebhooksService {
  private logger = new Logger(WebhooksService.name)

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService
  ) {}

  async handleStripeWebhook(payload: Buffer, signature: string): Promise<void> {
    // In a real implementation, we would verify the webhook signature
    // and process the event based on its type

    // For now, we'll just log the event and return
    this.logger.log(
      `Received webhook with signature: ${signature.substring(0, 10)}...`
    )

    // Parse the payload to determine event type
    const event = JSON.parse(payload.toString())

    // Handle the event
    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.handlePaymentIntentSucceeded(event.data.object)
        break
      case 'payment_intent.payment_failed':
        await this.handlePaymentIntentFailed(event.data.object)
        break
      case 'checkout.session.completed':
        await this.handleCheckoutSessionCompleted(event.data.object)
        break
      default:
        this.logger.log(`Unhandled event type ${event.type}`)
    }
  }

  private async handlePaymentIntentSucceeded(
    paymentIntent: any
  ): Promise<void> {
    this.logger.log(`PaymentIntent succeeded: ${paymentIntent.id}`)

    // Update the purchase status to COMPLETED
    await this.prisma.purchase.update({
      where: { stripePaymentIntentId: paymentIntent.id },
      data: { status: 'COMPLETED' },
    })

    // Increment asset download count
    const purchase = await this.prisma.purchase.findUnique({
      where: { stripePaymentIntentId: paymentIntent.id },
    })

    if (purchase) {
      await this.prisma.asset.update({
        where: { id: purchase.assetId },
        data: { downloadCount: { increment: 1 } },
      })
    }
  }

  private async handlePaymentIntentFailed(paymentIntent: any): Promise<void> {
    this.logger.log(`PaymentIntent failed: ${paymentIntent.id}`)

    // Update the purchase status to FAILED
    await this.prisma.purchase.update({
      where: { stripePaymentIntentId: paymentIntent.id },
      data: { status: 'FAILED' },
    })
  }

  private async handleCheckoutSessionCompleted(session: any): Promise<void> {
    this.logger.log(`Checkout session completed: ${session.id}`)

    // In a real implementation, we would have linked the session to the purchase
    // For now, we'll assume the session contains the asset ID in metadata
    if (session.payment_intent) {
      const paymentIntentId =
        typeof session.payment_intent === 'string'
          ? session.payment_intent
          : session.payment_intent?.id

      if (paymentIntentId) {
        // Update the purchase status to COMPLETED
        await this.prisma.purchase.update({
          where: { stripePaymentIntentId: paymentIntentId },
          data: { status: 'COMPLETED' },
        })
      }
    }
  }
}
