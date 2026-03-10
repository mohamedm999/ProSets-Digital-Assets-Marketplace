import { Module } from '@nestjs/common'
import { StorageService } from './services/storage.service'
import { StorageController } from './controllers/storage.controller'
import { PrismaModule } from '../../prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [StorageController],
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
