# Common Utilities

This directory contains reusable NestJS utilities that are applied globally across the application.

## 📁 Structure

```
common/
├── decorators/       # Custom parameter & metadata decorators
├── filters/          # Exception filters for error handling
├── guards/           # Authorization & authentication guards
├── interceptors/     # Request/response interceptors
└── pipes/            # Data transformation & validation pipes
```

## 🛡️ Filters

### HttpExceptionFilter
Catches all HTTP exceptions and formats them consistently.

```typescript
{
  statusCode: 404,
  timestamp: "2026-01-27T10:00:00.000Z",
  path: "/api/assets/123",
  method: "GET",
  message: "Asset not found"
}
```

### PrismaExceptionFilter
Handles Prisma-specific errors and converts them to appropriate HTTP exceptions.

**Common Codes:**
- `P2002` → 409 Conflict (Unique constraint)
- `P2025` → 404 Not Found (Record not found)
- `P2003` → 400 Bad Request (Foreign key constraint)

### AllExceptionsFilter
Catch-all for unhandled exceptions. Logs full stack traces.

## 🔐 Guards

### JwtAuthGuard
Validates JWT tokens from Authorization header. Applied globally, use `@Public()` to skip.

```typescript
@Public()
@Get('health')
healthCheck() {
  return { status: 'ok' }
}
```

### RolesGuard
Enforces role-based access control.

```typescript
@Roles('ADMIN', 'CREATOR')
@Post('assets')
createAsset() { }
```

### OwnershipGuard
Verifies resource ownership before allowing modifications.

```typescript
@UseGuards(OwnershipGuard)
@ResourceType('asset')
@Put(':id')
updateAsset(@Param('id') id: string) { }
```

## 🔄 Interceptors

### LoggingInterceptor
Logs all incoming requests and outgoing responses with timing.

```
[HTTP] Incoming Request: GET /api/assets - User: cjx7... - IP: 192.168.1.1
[HTTP] Response: GET /api/assets - Status: 200 - 45ms
```

### TransformInterceptor
Wraps all responses in a consistent format.

```typescript
{
  success: true,
  data: { ... },
  timestamp: "2026-01-27T10:00:00.000Z",
  path: "/api/assets"
}
```

### TimeoutInterceptor
Enforces 30-second timeout on all requests. Throws `RequestTimeoutException` if exceeded.

## 🔧 Pipes

### ParseFilePipe
Validates uploaded files (size, mime type).

```typescript
@Post('upload')
uploadFile(
  @UploadedFile(new ParseImagePipe()) file: Express.Multer.File
) { }
```

**Variants:**
- `ParseImagePipe`: Max 5MB, images only
- `ParseAssetFilePipe`: Max 500MB, required

### SanitizePipe
Strips HTML tags and dangerous content from strings.

```typescript
@Post()
create(@Body('content', SanitizePipe) content: string) { }
```

### ParseObjectIdPipe
Validates CUID format for IDs.

```typescript
@Get(':id')
findOne(@Param('id', ParseObjectIdPipe) id: string) { }
```

## 🎨 Decorators

### @CurrentUser()
Extracts authenticated user from request.

```typescript
@Get('profile')
getProfile(@CurrentUser() user: AuthUser) {
  return user
}

// Get specific property
@Get('email')
getEmail(@CurrentUser('email') email: string) {
  return email
}
```

### @Roles(...roles)
Specifies required roles for a route.

```typescript
@Roles('ADMIN')
@Delete(':id')
deleteUser(@Param('id') id: string) { }
```

### @Public()
Skips JWT authentication for a route.

```typescript
@Public()
@Get('products')
getProducts() { }
```

### @ResourceType(type)
Specifies resource type for ownership verification.

```typescript
@UseGuards(OwnershipGuard)
@ResourceType('asset')
@Put(':id')
updateAsset(@Param('id') id: string) { }
```

## 🚀 Usage Examples

### Protected Route with Role Check

```typescript
@Controller('admin')
export class AdminController {
  @Roles('ADMIN')
  @Get('reports')
  getReports(@CurrentUser() user: AuthUser) {
    return this.adminService.getReports()
  }
}
```

### File Upload with Validation

```typescript
@Controller('assets')
export class AssetsController {
  @Roles('CREATOR')
  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAsset(
    @UploadedFile(new ParseAssetFilePipe()) file: Express.Multer.File,
    @CurrentUser('id') userId: string
  ) {
    return this.assetsService.upload(file, userId)
  }
}
```

### Resource Ownership Protection

```typescript
@Controller('assets')
export class AssetsController {
  @UseGuards(OwnershipGuard)
  @ResourceType('asset')
  @Put(':id')
  async updateAsset(
    @Param('id') id: string,
    @Body() dto: UpdateAssetDto,
    @CurrentUser('id') userId: string
  ) {
    return this.assetsService.update(id, dto, userId)
  }
}
```

## 📝 Global Registration

All filters, guards, and interceptors are registered globally in `app.module.ts`:

```typescript
providers: [
  // Exception filters (specific to general)
  { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  { provide: APP_FILTER, useClass: HttpExceptionFilter },
  { provide: APP_FILTER, useClass: AllExceptionsFilter },
  
  // Guards (applied in order)
  { provide: APP_GUARD, useClass: JwtAuthGuard },
  { provide: APP_GUARD, useClass: RolesGuard },
  
  // Interceptors
  { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
  { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
  { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
]
```

## 🔑 Best Practices

1. **Always use `@Public()` for public routes** - JWT guard is global
2. **Combine guards** - Use both `@Roles()` and `OwnershipGuard` for creator resources
3. **Sanitize user input** - Use `SanitizePipe` for text content
4. **Validate files** - Always use file pipes for uploads
5. **Use `@CurrentUser()`** - Cleaner than accessing `req.user`
6. **Descriptive logging** - Errors are automatically logged with context

## 🐛 Error Response Format

All errors follow this structure:

```typescript
{
  statusCode: 400,
  timestamp: "2026-01-27T10:00:00.000Z",
  path: "/api/assets",
  method: "POST",
  message: "Validation failed",
  error?: "Bad Request" // Optional
}
```

## 📊 Performance

- **Timeout**: 30s default (configurable in TimeoutInterceptor)
- **Logging**: Minimal overhead (~1-2ms)
- **Transform**: ~0.5ms overhead per request
