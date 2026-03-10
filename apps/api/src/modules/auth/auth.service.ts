import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Logger,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../prisma/prisma.service'
import { AuthUser, UserRole } from '@prosets/types'
import * as bcrypt from 'bcrypt'
import * as crypto from 'crypto'
import { LoginDto, RegisterDto, RefreshTokenDto } from './dto'

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)
  private readonly SALT_ROUNDS = 10
  private readonly ACCESS_TOKEN_EXPIRY = '15m' // 15 minutes
  private readonly REFRESH_TOKEN_EXPIRY_DAYS = 7 // 7 days
  private readonly MAX_FAILED_ATTEMPTS = 5 // Lock account after 5 failed attempts
  private readonly LOCK_DURATION_MINUTES = 15 // Lock for 15 minutes

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  /**
   * Register a new user with email and password
   * Returns access token + refresh token
   */
  async register(registerDto: RegisterDto, userAgent?: string, ipAddress?: string) {
    const { email, password, name } = registerDto

    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      throw new ConflictException('User with this email already exists')
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, this.SALT_ROUNDS)

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: 'USER',
        authProvider: 'EMAIL',
        emailVerified: false,
      },
    })

    this.logger.log(`New user registered: ${user.email} (${user.id})`)

    // Generate access + refresh tokens
    const tokens = await this.generateTokenPair(user, userAgent, ipAddress)

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatar: user.avatar,
        emailVerified: user.emailVerified,
      },
    }
  }

  /**
   * Login user with email and password
   * Returns access token + refresh token
   */
  async login(loginDto: LoginDto, userAgent?: string, ipAddress?: string) {
    const { email, password } = loginDto

    // Find user by email (only EMAIL auth provider)
    const user = await this.prisma.user.findFirst({
      where: {
        email,
        authProvider: 'EMAIL',
      },
    })

    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials')
    }

    // Check if account is locked
    if (user.accountLockedUntil && user.accountLockedUntil > new Date()) {
      const minutesLeft = Math.ceil(
        (user.accountLockedUntil.getTime() - Date.now()) / 60000,
      )
      throw new UnauthorizedException(
        `Account locked due to multiple failed login attempts. Try again in ${minutesLeft} minutes.`,
      )
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
      // Increment failed attempts
      const failedAttempts = user.failedLoginAttempts + 1
      const updateData: any = {
        failedLoginAttempts: failedAttempts,
      }

      // Lock account if max attempts reached
      if (failedAttempts >= this.MAX_FAILED_ATTEMPTS) {
        updateData.accountLockedUntil = new Date(
          Date.now() + this.LOCK_DURATION_MINUTES * 60 * 1000,
        )
        this.logger.warn(
          `Account locked for ${email} after ${failedAttempts} failed attempts`,
        )
      } else {
        this.logger.warn(
          `Failed login attempt ${failedAttempts}/${this.MAX_FAILED_ATTEMPTS} for: ${email}`,
        )
      }

      await this.prisma.user.update({
        where: { id: user.id },
        data: updateData,
      })

      throw new UnauthorizedException('Invalid credentials')
    }

    // Reset failed attempts on successful login
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        failedLoginAttempts: 0,
        accountLockedUntil: null,
      },
    })

    this.logger.log(`User logged in: ${user.email} (${user.id})`)

    // Generate access + refresh tokens
    const tokens = await this.generateTokenPair(user, userAgent, ipAddress)

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatar: user.avatar,
        emailVerified: user.emailVerified,
      },
    }
  }

  /**
   * Refresh access token using refresh token
   * Implements token rotation - old refresh token is revoked, new one issued
   * CRITICAL: Detects token reuse attacks
   */
  async refreshAccessToken(
    refreshTokenDto: RefreshTokenDto,
    userAgent?: string,
    ipAddress?: string,
  ) {
    const { refreshToken } = refreshTokenDto

    // Hash the incoming token to compare with stored hash
    const tokenHash = await this.hashRefreshToken(refreshToken)

    // Find refresh token in database
    const storedToken = await this.prisma.refreshToken.findFirst({
      where: { token: tokenHash },
      include: { user: true },
    })

    // Check if token exists
    if (!storedToken) {
      // SECURITY: Check if this token was previously used (reuse attack)
      const revokedToken = await this.prisma.refreshToken.findFirst({
        where: {
          replacedBy: tokenHash,
        },
      })

      if (revokedToken) {
        // Token reuse detected! Revoke entire token family
        this.logger.error(
          `TOKEN REUSE DETECTED! Revoking entire token family for user: ${revokedToken.userId}`,
        )
        await this.revokeTokenFamily(revokedToken.tokenFamily)
        throw new UnauthorizedException(
          'Token reuse detected. All sessions have been revoked for security.',
        )
      }

      throw new UnauthorizedException('Invalid refresh token')
    }

    // Check if token is expired
    if (storedToken.expiresAt < new Date()) {
      await this.revokeRefreshToken(storedToken.token)
      throw new UnauthorizedException('Refresh token expired')
    }

    // Check if token is revoked
    if (storedToken.isRevoked) {
      this.logger.warn(
        `Attempt to use revoked refresh token for user: ${storedToken.userId}`,
      )

      // Check if entire family should be revoked (potential attack)
      await this.revokeTokenFamily(storedToken.tokenFamily)

      throw new UnauthorizedException(
        'Refresh token has been revoked. All sessions invalidated.',
      )
    }

    // Token is valid - generate new token pair (same family)
    const tokens = await this.generateTokenPair(
      storedToken.user,
      userAgent,
      ipAddress,
      storedToken.tokenFamily, // Preserve token family
    )

    // Hash new token before storing
    const newTokenHash = await this.hashRefreshToken(tokens.refresh_token)

    // Revoke old refresh token (token rotation)
    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: {
        isRevoked: true,
        replacedBy: newTokenHash,
      },
    })

    this.logger.log(
      `Token refreshed for user: ${storedToken.user.email} (${storedToken.userId})`,
    )

    return tokens
  }

  /**
   * Logout user by revoking refresh token
   */
  async logout(refreshToken: string, userId: string) {
    try {
      const tokenHash = await this.hashRefreshToken(refreshToken)

      await this.prisma.refreshToken.updateMany({
        where: {
          token: tokenHash,
          userId,
        },
        data: {
          isRevoked: true,
        },
      })

      this.logger.log(`User logged out: ${userId}`)

      return { message: 'Logged out successfully' }
    } catch (error) {
      // Don't throw error if token not found (already logged out)
      return { message: 'Logged out successfully' }
    }
  }

  /**
   * Logout from all devices by revoking all user's refresh tokens
   */
  async logoutAll(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: {
        userId,
        isRevoked: false,
      },
      data: {
        isRevoked: true,
      },
    })

    this.logger.log(`User logged out from all devices: ${userId}`)

    return { message: 'Logged out from all devices successfully' }
  }

  /**
   * Get user's active sessions (devices)
   */
  async getActiveSessions(userId: string) {
    const sessions = await this.prisma.refreshToken.findMany({
      where: {
        userId,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return sessions.map((session) => ({
      id: session.id,
      device: this.parseUserAgent(session.userAgent),
      ipAddress: session.ipAddress,
      loginTime: session.createdAt,
      expiresAt: session.expiresAt,
    }))
  }

  /**
   * Revoke specific session by ID
   */
  async revokeSession(userId: string, sessionId: string) {
    const result = await this.prisma.refreshToken.updateMany({
      where: {
        id: sessionId,
        userId, // Ensure user owns this session
      },
      data: {
        isRevoked: true,
      },
    })

    if (result.count === 0) {
      throw new UnauthorizedException('Session not found')
    }

    this.logger.log(`Session ${sessionId} revoked for user: ${userId}`)

    return { message: 'Session revoked successfully' }
  }

  /**
   * Parse user agent string to friendly device name
   * @private
   */
  private parseUserAgent(userAgent?: string): string {
    if (!userAgent) return 'Unknown Device'

    // Simple parsing - can be enhanced with ua-parser-js library
    if (userAgent.includes('Chrome')) return 'Chrome Browser'
    if (userAgent.includes('Firefox')) return 'Firefox Browser'
    if (userAgent.includes('Safari')) return 'Safari Browser'
    if (userAgent.includes('Edge')) return 'Edge Browser'
    if (userAgent.includes('Mobile')) return 'Mobile Device'

    return 'Unknown Device'
  }

  /**
   * Handle Auth0 OAuth callback
   * @param code - Authorization code from Auth0
   * @param provider - OAuth provider (google, github)
   */
  async handleOAuthCallback(code: string, provider: string) {
    // TODO: Implement Auth0 token exchange
    // 1. Exchange authorization code for tokens
    // 2. Get user info from Auth0
    // 3. Create or update user in database
    // 4. Generate our JWT token

    this.logger.warn('OAuth callback not fully implemented yet')

    // Placeholder response
    throw new UnauthorizedException(
      'OAuth authentication not configured. Please contact administrator.',
    )
  }

  /**
   * Validate JWT payload and return user
   */
  async validateUser(payload: any): Promise<AuthUser | null> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      })

      if (!user) {
        return null
      }

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        picture: user.avatar,
        role: user.role as UserRole,
      }
    } catch (error) {
      this.logger.error(
        `Error validating user: ${error instanceof Error ? error.message : 'Unknown error'}`,
      )
      return null
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(id: string): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    })

    if (!user) {
      return null
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      picture: user.avatar,
      role: user.role as UserRole,
    }
  }

  /**
   * Generate access token + refresh token pair
   * @private
   */
  private async generateTokenPair(
    user: any,
    userAgent?: string,
    ipAddress?: string,
    tokenFamily?: string,
  ) {
    // Generate access token (short-lived, 15 minutes)
    const accessToken = this.generateAccessToken(user)

    // Generate refresh token (long-lived, 7 days)
    const refreshToken = await this.generateRefreshToken(
      user.id,
      userAgent,
      ipAddress,
      tokenFamily,
    )

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: 900, // 15 minutes in seconds
      token_type: 'Bearer',
    }
  }

  /**
   * Generate JWT access token (short-lived)
   * @private
   */
  private generateAccessToken(user: any): string {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
    }

    return this.jwtService.sign(payload)
  }

  /**
   * Generate refresh token (long-lived, stored in DB)
   * @private
   */
  private async generateRefreshToken(
    userId: string,
    userAgent?: string,
    ipAddress?: string,
    existingFamily?: string,
  ): Promise<string> {
    // Generate cryptographically secure random token
    const token = crypto.randomBytes(64).toString('hex')

    // Hash token before storing (security best practice)
    const tokenHash = await this.hashRefreshToken(token)

    // Use existing family or create new one
    const tokenFamily = existingFamily || crypto.randomBytes(32).toString('hex')

    // Calculate expiration (7 days from now)
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + this.REFRESH_TOKEN_EXPIRY_DAYS)

    // Store hashed token in database
    await this.prisma.refreshToken.create({
      data: {
        token: tokenHash,
        tokenFamily,
        userId,
        expiresAt,
        userAgent,
        ipAddress,
      },
    })

    // Return plain token to client (only time it's visible)
    return token
  }

  /**
   * Hash refresh token for secure storage
   * @private
   */
  private async hashRefreshToken(token: string): Promise<string> {
    return bcrypt.hash(token, 10)
  }

  /**
   * Revoke entire token family (security breach detected)
   * @private
   */
  private async revokeTokenFamily(tokenFamily: string) {
    const result = await this.prisma.refreshToken.updateMany({
      where: {
        tokenFamily,
        isRevoked: false,
      },
      data: {
        isRevoked: true,
      },
    })

    this.logger.warn(
      `Revoked ${result.count} tokens in family ${tokenFamily} due to security breach`,
    )

    return result
  }

  /**
   * Revoke a refresh token
   * @private
   */
  private async revokeRefreshToken(token: string) {
    await this.prisma.refreshToken.updateMany({
      where: { token },
      data: { isRevoked: true },
    })
  }

  /**
   * Clean up expired refresh tokens (run periodically)
   */
  async cleanupExpiredTokens() {
    const result = await this.prisma.refreshToken.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } },
          {
            isRevoked: true,
            updatedAt: { lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }, // 30 days old
          },
        ],
      },
    })

    this.logger.log(`Cleaned up ${result.count} expired/revoked refresh tokens`)

    return result
  }
}
