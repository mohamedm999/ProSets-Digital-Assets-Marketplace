import { Module } from '@nestjs/common'
import { AssetsService } from './services/assets.service'
import { AssetsController } from './controllers/assets.controller'
import { PrismaModule } from '../../prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [AssetsController],
  providers: [AssetsService],
  exports: [AssetsService],
})
export class AssetsModule {}
