import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common'
import { Observable } from 'rxjs'
import { tap } from 'rxjs/operators'

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP')

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest()
    const { method, url, body, user } = request
    const userAgent = request.get('user-agent') || ''
    const ip = request.ip

    const now = Date.now()

    this.logger.log(
      `Incoming Request: ${method} ${url} - User: ${user?.id || 'Anonymous'} - IP: ${ip}`
    )

    return next.handle().pipe(
      tap({
        next: () => {
          const response = context.switchToHttp().getResponse()
          const { statusCode } = response
          const responseTime = Date.now() - now

          this.logger.log(
            `Response: ${method} ${url} - Status: ${statusCode} - ${responseTime}ms`
          )
        },
        error: (error) => {
          const responseTime = Date.now() - now

          this.logger.error(
            `Error Response: ${method} ${url} - ${error.message} - ${responseTime}ms`,
            error.stack
          )
        },
      })
    )
  }
}
