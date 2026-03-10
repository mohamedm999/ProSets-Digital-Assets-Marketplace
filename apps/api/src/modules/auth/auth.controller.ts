import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  Req,
  Res,
  Headers,
  Ip,
  UnauthorizedException,
} from '@nestjs/common'
import { Request, Response } from 'express'
import { ConfigService } from '@nestjs/config'
import { AuthService } from './auth.service'
import { LoginDto, RegisterDto, RefreshTokenDto } from './dto'
import { CurrentUser, Public } from '../../common/decorators'

@Controller('auth')
export class AuthController {
  private readonly REFRESH_TOKEN_COOKIE = 'refresh_token'
  private readonly isProduction: boolean

  constructor(
    private authService: AuthService,
    private configService: ConfigService,
  ) {
    this.isProduction = this.configService.get('NODE_ENV') === 'production'
  }

  /**
   * Login with email and password
   * Returns access token in body, refresh token in HTTPOnly cookie
   */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Headers('user-agent') userAgent: string,
    @Ip() ipAddress: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto, userAgent, ipAddress)
    
    // Set refresh token in HTTPOnly cookie
    this.setRefreshTokenCookie(res, result.refresh_token)
    
    // Return everything except refresh_token in body
    const { refresh_token, ...response } = result
    return response
  }

  /**
   * Register new user
   * Returns access token in body, refresh token in HTTPOnly cookie
   */
  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() dto: RegisterDto,
    @Headers('user-agent') userAgent: string,
    @Ip() ipAddress: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.register(dto, userAgent, ipAddress)
    
    // Set refresh token in HTTPOnly cookie
    this.setRefreshTokenCookie(res, result.refresh_token)
    
    // Return everything except refresh_token in body
    const { refresh_token, ...response } = result
    return response
  }

  /**
   * Refresh access token using refresh token from cookie
   * Implements token rotation
   */
  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshToken(
    @Req() req: Request,
    @Headers('user-agent') userAgent: string,
    @Ip() ipAddress: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    // Get refresh token from cookie
    const refreshToken = req.cookies?.[this.REFRESH_TOKEN_COOKIE]
    
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token not found')
    }
    
    const result = await this.authService.refreshAccessToken(
      { refreshToken },
      userAgent,
      ipAddress,
    )
    
    // Set NEW refresh token in HTTPOnly cookie
    this.setRefreshTokenCookie(res, result.refresh_token)
    
    // Return only access token in body
    const { refresh_token, ...response } = result
    return response
  }

  /**
   * Get current user profile
   * Requires authentication
   */
  @Get('profile')
  async getProfile(@CurrentUser() user: any) {
    return this.authService.getUserById(user.id)
  }

  /**
   * Get current user ID
   * Requires authentication
   */
  @Get('me')
  async getCurrentUser(@CurrentUser() user: any) {
    return user
  }

  /**
   * Auth0 callback endpoint
   * PUBLIC - Handles OAuth callback
   */
  @Public()
  @Post('callback')
  async handleCallback(@Body() body: { code: string; state: string }) {
    // TODO: Implement Auth0 callback handling
    return {
      message: 'Auth0 callback - to be implemented',
      code: body.code,
    }
  }

  /**
   * Logout endpoint - revokes refresh token from cookie
   * Requires authentication
   */
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser('id') userId: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    // Get refresh token from cookie
    const refreshToken = req.cookies?.[this.REFRESH_TOKEN_COOKIE]
    
    if (refreshToken) {
      await this.authService.logout(refreshToken, userId)
    }
    
    // Clear refresh token cookie
    this.clearRefreshTokenCookie(res)
    
    return { message: 'Logged out successfully' }
  }

  /**
   * Logout from all devices
   * Revokes all user's refresh tokens
   */
  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  async logoutAll(
    @CurrentUser('id') userId: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logoutAll(userId)
    
    // Clear refresh token cookie
    this.clearRefreshTokenCookie(res)
    
    return { message: 'Logged out from all devices successfully' }
  }

  /**
   * Get active sessions (devices) for current user
   * Requires authentication
   */
  @Get('sessions')
  async getActiveSessions(@CurrentUser('id') userId: string) {
    return this.authService.getActiveSessions(userId)
  }

  /**
   * Revoke specific session by ID
   * Requires authentication
   */
  @Post('sessions/:sessionId/revoke')
  @HttpCode(HttpStatus.OK)
  async revokeSession(
    @CurrentUser('id') userId: string,
    @Param('sessionId') sessionId: string,
  ) {
    return this.authService.revokeSession(userId, sessionId)
  }

  /**
   * Set refresh token in HTTPOnly cookie
   * @private
   */
  private setRefreshTokenCookie(res: Response, refreshToken: string) {
    res.cookie(this.REFRESH_TOKEN_COOKIE, refreshToken, {
      httpOnly: true, // Prevents JavaScript access (XSS protection)
      secure: this.isProduction, // HTTPS only in production
      sameSite: 'strict', // CSRF protection
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/', // Available for all routes
    })
  }

  /**
   * Clear refresh token cookie
   * @private
   */
  private clearRefreshTokenCookie(res: Response) {
    res.clearCookie(this.REFRESH_TOKEN_COOKIE, {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: 'strict',
      path: '/',
    })
  }
}
