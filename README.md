# ProSets Digital Assets Marketplace

A production-grade digital assets marketplace built with:

- **Frontend**: Next.js (App Router)
- **Backend**: NestJS
- **Authentication**: Auth0
- **Payments**: Stripe with webhooks
- **Database**: PostgreSQL with Prisma ORM
- **Storage**: S3 or Supabase Storage with presigned URLs

## Architecture

This is a monorepo using Turborepo for task orchestration.

### Folder Structure

```
├── apps/
│   ├── web/     # Next.js frontend
│   └── api/     # NestJS backend
├── packages/
│   ├── config/  # Shared configuration
│   ├── types/   # Shared TypeScript types
│   └── ui/      # Shared UI components
└── .github/
    └── workflows/ # CI/CD pipelines
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL
- Docker (optional, for local development)

### Setup

1. Install dependencies:

```bash
npm install
```

2. Set up environment variables (see `.env.example` files in each app)

3. Run development servers:

```bash
npm run dev
```

This will start both the frontend and backend in development mode.

## Development

### Available Scripts

- `npm run dev` - Start development servers
- `npm run build` - Build all applications
- `npm run test` - Run tests
- `npm run lint` - Lint all code
- `npm run format` - Format code with Prettier

## Deployment

This project is configured for deployment to:

- **Frontend**: Vercel
- **Backend**: Railway or similar
- **Database**: Supabase or PostgreSQL provider
- **Storage**: AWS S3 or Supabase Storage

## Security

- All API routes are protected by Auth0
- File access is controlled via presigned URLs
- Stripe webhooks are validated with signatures
- Database queries are protected by Prisma

## License

MIT
