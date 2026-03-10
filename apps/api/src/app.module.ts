import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core'
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler'
import { PrismaModule } from './prisma/prisma.module'
import { AuthModule } from './modules/auth/auth.module'
import { UsersModule } from './modules/users/users.module'
import { AssetsModule } from './modules/assets/assets.module'
import { PaymentsModule } from './modules/payments/payments.module'
import { MarketplaceModule } from './modules/marketplace/marketplace.module'
import { StorageModule } from './modules/storage/storage.module'
import { WebhooksModule } from './modules/webhooks/webhooks.module'

// Common utilities
import {
  AllExceptionsFilter,
  HttpExceptionFilter,
  PrismaExceptionFilter,
} from './common/filters'
import { JwtAuthGuard, RolesGuard } from './common/guards'
import {
  LoggingInterceptor,
  TransformInterceptor,
  TimeoutInterceptor,
} from './common/interceptors'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    // Rate limiting - 10 requests per minute per IP
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute
        limit: 10, // 10 requests
      },
    ]),
    PrismaModule,
    AuthModule,
    UsersModule,
    AssetsModule,
    PaymentsModule,
    MarketplaceModule,
    StorageModule,
    WebhooksModule,
  ],
  providers: [
    // Global exception filters (order matters - most specific to least specific)
    {
      provide: APP_FILTER,
      useClass: PrismaExceptionFilter,
    },
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    // Global guards
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard, // Rate limiting (first)
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    // Global interceptors
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TimeoutInterceptor,
    },
  ],
})
export class AppModule {}
