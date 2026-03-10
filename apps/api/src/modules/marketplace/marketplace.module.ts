import { Module } from '@nestjs/common'
import { MarketplaceService } from './services/marketplace.service'
import { MarketplaceController } from './controllers/marketplace.controller'
import { PrismaModule } from '../../prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [MarketplaceController],
  providers: [MarketplaceService],
  exports: [MarketplaceService],
})
export class MarketplaceModule {}
