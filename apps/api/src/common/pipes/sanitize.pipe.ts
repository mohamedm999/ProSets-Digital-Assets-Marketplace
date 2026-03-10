import { PipeTransform, Injectable } from '@nestjs/common'

/**
 * Pipe to sanitize string inputs to prevent XSS attacks
 * Uses simple regex-based sanitization (install isomorphic-dompurify for production)
 */
@Injectable()
export class SanitizePipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (typeof value !== 'string') {
      return value
    }

    // Simple HTML tag removal - use DOMPurify in production
    return value
      .replace(/<script[^>]*>.*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, '')
      .trim()
  }
}

/**
 * Pipe to sanitize objects recursively
 */
@Injectable()
export class SanitizeObjectPipe implements PipeTransform {
  transform(value: any): any {
    if (typeof value === 'string') {
      return value
        .replace(/<script[^>]*>.*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, '')
        .trim()
    }

    if (Array.isArray(value)) {
      return value.map(item => this.transform(item))
    }

    if (typeof value === 'object' && value !== null) {
      const sanitized = {}
      for (const [key, val] of Object.entries(value)) {
        sanitized[key] = this.transform(val)
      }
      return sanitized
    }

    return value
  }
}
