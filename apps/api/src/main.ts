import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { ValidationPipe } from '@nestjs/common'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  // Cookie parser middleware (required for HTTPOnly cookies)
  app.use(cookieParser())

  // Security middleware
  app.use(helmet())
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3012',
    credentials: true, // Required for cookies to work cross-origin
  })

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    })
  )

  const port = process.env.PORT || 3011
  await app.listen(port)
  console.log(`Application is running on: http://localhost:${port}`)
}
bootstrap()
