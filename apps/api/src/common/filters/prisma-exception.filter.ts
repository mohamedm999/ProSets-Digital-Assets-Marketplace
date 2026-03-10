import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import { Response } from 'express'

@Catch()
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name)

  catch(exception: any, host: ArgumentsHost) {    // Only handle Prisma errors
    if (!exception.code || !exception.code.startsWith('P')) {
      throw exception
    }
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest()

    let status = HttpStatus.INTERNAL_SERVER_ERROR
    let message = 'Database error'

    switch (exception.code) {
      case 'P2002':
        // Unique constraint violation
        status = HttpStatus.CONFLICT
        message = `Duplicate entry for ${(exception.meta?.target as string[])?.join(', ')}`
        break
      case 'P2025':
        // Record not found
        status = HttpStatus.NOT_FOUND
        message = 'Record not found'
        break
      case 'P2003':
        // Foreign key constraint failed
        status = HttpStatus.BAD_REQUEST
        message = 'Invalid reference to related record'
        break
      case 'P2014':
        // Required relation violation
        status = HttpStatus.BAD_REQUEST
        message = 'Required relation is missing'
        break
      default:
        message = 'Database operation failed'
        break
    }

    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message,
      code: exception.code,
    }

    this.logger.error(
      `Prisma Exception: ${exception.code}`,
      JSON.stringify({
        ...errorResponse,
        meta: exception.meta,
      })
    )

    response.status(status).json(errorResponse)
  }
}
