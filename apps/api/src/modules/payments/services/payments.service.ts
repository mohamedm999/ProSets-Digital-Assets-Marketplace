import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../../prisma/prisma.service'
import { Purchase } from '../entities/purchase.entity'
import Stripe from 'stripe'

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name)
  private stripe: Stripe

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService
  ) {
    const stripeKey = this.configService.get<string>('STRIPE_SECRET_KEY')
    if (!stripeKey) {
      this.logger.warn('Stripe secret key not configured')
    } else {
      this.stripe = new Stripe(stripeKey, {
        apiVersion: '2023-10-16',
      })
    }
  }

  async createPaymentIntent(
    userId: string,
    assetId: string
  ): Promise<{ clientSecret: string; paymentIntentId: string }> {
    try {
      // Check if user already purchased this asset
      const existingPurchase = await this.prisma.purchase.findUnique({
        where: {
          userId_assetId: {
            userId,
            assetId,
          },
        },
      })

      if (existingPurchase && existingPurchase.status === 'COMPLETED') {
        throw new BadRequestException('You have already purchased this asset')
      }

      // Get asset details
      const asset = await this.prisma.asset.findUnique({
        where: { id: assetId },
      })

      if (!asset) {
        throw new NotFoundException('Asset not found')
      }

      if (asset.status !== 'PUBLISHED') {
        throw new BadRequestException('Asset is not available for purchase')
      }

      // Create Stripe payment intent
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(asset.price * 100), // Convert to cents
        currency: asset.currency.toLowerCase(),
        metadata: {
          userId,
          assetId,
        },
      })

      // Create or update purchase record
      await this.prisma.purchase.upsert({
        where: {
          userId_assetId: {
            userId,
            assetId,
          },
        },
        create: {
          userId,
          assetId,
          price: asset.price,
          currency: asset.currency,
          stripePaymentIntentId: paymentIntent.id,
          status: 'PENDING',
        },
        update: {
          stripePaymentIntentId: paymentIntent.id,
          status: 'PENDING',
        },
      })

      this.logger.log(`Payment intent created: ${paymentIntent.id} for asset ${assetId}`)

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      }
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error
      }
      this.logger.error(
        `Error creating payment intent: ${(error as any).message}`,
        (error as any).stack
      )
      throw new BadRequestException('Failed to create payment intent')
    }
  }

  async handleWebhook(event: Stripe.Event): Promise<void> {
    try {
      this.logger.log(`Processing webhook event: ${event.type}`)

      switch (event.type) {
        case 'payment_intent.succeeded':
          await this.handlePaymentSuccess(event.data.object as Stripe.PaymentIntent)
          break
        case 'payment_intent.payment_failed':
          await this.handlePaymentFailed(event.data.object as Stripe.PaymentIntent)
          break
        default:
          this.logger.log(`Unhandled webhook event type: ${event.type}`)
      }
    } catch (error) {
      this.logger.error(`Error processing webhook: ${(error as any).message}`, (error as any).stack)
      throw error
    }
  }

  private async handlePaymentSuccess(paymentIntent: Stripe.PaymentIntent): Promise<void> {
    const { userId, assetId } = paymentIntent.metadata

    await this.prisma.purchase.update({
      where: {
        stripePaymentIntentId: paymentIntent.id,
      },
      data: {
        status: 'COMPLETED',
      },
    })

    this.logger.log(`Payment completed for user ${userId}, asset ${assetId}`)
  }

  private async handlePaymentFailed(paymentIntent: Stripe.PaymentIntent): Promise<void> {
    await this.prisma.purchase.update({
      where: {
        stripePaymentIntentId: paymentIntent.id,
      },
      data: {
        status: 'FAILED',
      },
    })

    this.logger.warn(`Payment failed for payment intent ${paymentIntent.id}`)
  }

  async findAll(): Promise<Purchase[]> {
    try {
      return await this.prisma.purchase.findMany({
        include: { user: true, asset: true },
        orderBy: { createdAt: 'desc' },
      })
    } catch (error) {
      this.logger.error(`Error fetching purchases: ${(error as any).message}`, (error as any).stack)
      throw new BadRequestException('Failed to fetch purchases')
    }
  }

  async findOne(id: string): Promise<Purchase> {
    try {
      const purchase = await this.prisma.purchase.findUnique({
        where: { id },
        include: { user: true, asset: true },
      })

      if (!purchase) {
        throw new NotFoundException(`Purchase with ID ${id} not found`)
      }

      return purchase
    } catch (error) {
      if (error instanceof NotFoundException) throw error
      this.logger.error(`Error fetching purchase ${id}: ${(error as any).message}`, (error as any).stack)
      throw new BadRequestException('Failed to fetch purchase')
    }
  }

  async findByUser(userId: string): Promise<Purchase[]> {
    try {
      return await this.prisma.purchase.findMany({
        where: { userId, status: 'COMPLETED' },
        include: { asset: true },
        orderBy: { createdAt: 'desc' },
      })
    } catch (error) {
      this.logger.error(
        `Error fetching purchases for user ${userId}: ${(error as any).message}`,
        (error as any).stack
      )
      throw new BadRequestException('Failed to fetch user purchases')
    }
  }

  async findByAsset(assetId: string): Promise<Purchase[]> {
    try {
      return await this.prisma.purchase.findMany({
        where: { assetId, status: 'COMPLETED' },
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
      })
    } catch (error) {
      this.logger.error(
        `Error fetching purchases for asset ${assetId}: ${(error as any).message}`,
        (error as any).stack
      )
      throw new BadRequestException('Failed to fetch asset purchases')
    }
  }

  async getCreatorRevenue(creatorId: string): Promise<{
    total: number
    count: number
    currency: string
  }> {
    try {
      const purchases = await this.prisma.purchase.findMany({
        where: {
          asset: { creatorId },
          status: 'COMPLETED',
        },
        select: { price: true, currency: true },
      })

      const total = purchases.reduce((sum, p) => sum + p.price, 0)

      return {
        total,
        count: purchases.length,
        currency: purchases[0]?.currency || 'USD',
      }
    } catch (error) {
      this.logger.error(
        `Error calculating revenue for creator ${creatorId}: ${(error as any).message}`,
        (error as any).stack
      )
      throw new BadRequestException('Failed to calculate revenue')
    }
  }

  async recordDownload(id: string): Promise<void> {
    try {
      await this.prisma.purchase.update({
        where: { id },
        data: {
          downloadCount: {
            increment: 1,
          },
        },
      })
      this.logger.log(`Download count incremented for purchase ${id}`)
    } catch (error) {
      this.logger.error(
        `Error recording download for ${id}: ${(error as any).message}`,
        (error as any).stack
      )
      // Don't throw, this is not critical
    }
  }
}
