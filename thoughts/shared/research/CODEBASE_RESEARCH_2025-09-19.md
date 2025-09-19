---
date: 2025-09-19T10:08:11-07:00
researcher: Claude
git_commit: 54c27fe4470110e4180190111e6d4165bf142f03
branch: main
repository: scaffold
topic: "shadcn/ui Monorepo Structure and Prisma Database Integration Plan"
tags: [research, codebase, shadcn, monorepo, prisma, database, next.js]
status: complete
last_updated: 2025-09-19
last_updated_by: Claude
---

# Research: shadcn/ui Monorepo Structure and Prisma Database Integration Plan

**Date**: 2025-09-19T10:08:11-07:00
**Researcher**: Claude
**Git Commit**: 54c27fe4470110e4180190111e6d4165bf142f03
**Branch**: main
**Repository**: scaffold

## Research Question
Understand how this codebase works (a monorepo generated from "pnpm dlx shadcn@canary init") and determine the best approach for adding a Prisma database with a "Projects" table containing a name field.

## Summary
This is a sophisticated **shadcn/ui-based monorepo** using **pnpm workspaces + Turborepo** with a clean, modern architecture. The codebase is in a perfect state for Prisma integration - it has no existing database patterns, includes Zod for validation, and follows excellent monorepo practices. The recommended approach is to create a new `packages/database` package that integrates seamlessly with the existing architecture.

## Detailed Findings

### Monorepo Architecture

**Structure**:
```
scaffold/
├── apps/web/           # Next.js 15 application
├── packages/
│   ├── ui/            # Shared shadcn/ui components
│   ├── eslint-config/ # Shared ESLint rules
│   └── typescript-config/ # Shared TypeScript configs
├── package.json       # Root workspace configuration
├── pnpm-workspace.yaml # Workspace definition
└── turbo.json         # Build orchestration
```

**Key Technologies**:
- **Package Manager**: pnpm@10.4.1 with workspaces
- **Build System**: Turborepo for task orchestration
- **Frontend**: Next.js 15.4.5 + React 19.1.1
- **Styling**: Tailwind CSS v4 with shadcn/ui components
- **TypeScript**: Strict configuration with path mapping

### shadcn/ui Implementation

**Dual Configuration Setup**:
- `packages/ui/components.json` - Shared component configuration
- `apps/web/components.json` - App-specific configuration
- Components use "new-york" style with RSC support

**Advanced Features**:
- **Tailwind CSS v4**: Uses `@source` directives for cross-package scanning
- **Design System**: Comprehensive CSS custom properties for theming
- **Component Variants**: Type-safe variants using `class-variance-authority`
- **Workspace Imports**: `@workspace/ui/*` aliases for clean imports

### Current Data Architecture Status

**Perfect Starting Point**:
- ✅ **No existing database setup** - No conflicts to resolve
- ✅ **Zod already installed** (`^3.25.76`) - Ready for schema validation
- ✅ **No state management** - Clean slate for data patterns
- ✅ **No data fetching patterns** - Can implement best practices
- ✅ **Modern stack** - Compatible with latest Prisma features

**Missing Components** (opportunities):
- Database ORM/client
- API routes structure
- Form handling patterns
- Data validation schemas
- Environment configuration

## Recommended Prisma Integration Strategy

### 1. Database Package Structure
```
packages/database/
├── package.json              # Prisma dependencies + exports
├── prisma/
│   ├── schema.prisma        # Database schema with Projects table
│   ├── migrations/          # Database migrations
│   └── seed.ts              # Optional data seeding
└── src/
    ├── client.ts            # Prisma client instance
    ├── types.ts             # Re-exported Prisma types
    └── schemas.ts           # Zod validation schemas
```

### 2. Projects Table Schema
```prisma
// packages/database/prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
  output   = "../src/generated"
}

datasource db {
  provider = "postgresql" // or "sqlite" for development
  url      = env("DATABASE_URL")
}

model Project {
  id        String   @id @default(cuid())
  name      String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

### 3. Integration Points

**Package Dependencies** (`packages/database/package.json`):
```json
{
  "name": "@workspace/database",
  "dependencies": {
    "@prisma/client": "latest",
    "zod": "workspace:*"
  },
  "devDependencies": {
    "prisma": "latest"
  },
  "exports": {
    "./client": "./src/client.ts",
    "./types": "./src/types.ts",
    "./schemas": "./src/schemas.ts"
  }
}
```

**Turborepo Configuration** (update `turbo.json`):
```json
{
  "pipeline": {
    "db:generate": {
      "cache": false
    },
    "build": {
      "dependsOn": ["^db:generate"],
      "inputs": ["$TURBO_DEFAULT$", ".env*"]
    }
  }
}
```

**Web App Integration** (`apps/web/package.json`):
```json
{
  "dependencies": {
    "@workspace/database": "workspace:*"
  }
}
```

### 4. API Routes Structure
```
apps/web/app/api/
├── projects/
│   ├── route.ts             # GET /api/projects, POST /api/projects
│   └── [id]/route.ts        # GET/PUT/DELETE /api/projects/[id]
└── db/
    └── health/route.ts      # Database health check
```

### 5. Environment Configuration
```bash
# .env.local (apps/web/)
DATABASE_URL="postgresql://user:password@localhost:5432/scaffold_db"
# or for development:
# DATABASE_URL="file:./dev.db"
```

## Code References

### Core Configuration Files
- `pnpm-workspace.yaml:1-3` - Workspace definition
- `turbo.json:1-21` - Build pipeline configuration
- `packages/ui/components.json:1-20` - shadcn/ui setup
- `packages/ui/src/styles/globals.css:1-184` - Design system implementation

### Key Implementation Files
- `apps/web/package.json:1-30` - Main application configuration
- `packages/ui/src/components/button.tsx:1-59` - Component pattern example
- `packages/ui/src/lib/utils.ts:1-6` - Utility pattern with Zod integration point
- `apps/web/components/providers.tsx:6-18` - Provider pattern for theme management

### TypeScript Configuration
- `packages/typescript-config/base.json:1-19` - Strict TypeScript base
- `apps/web/tsconfig.json:3-8` - Path mapping for workspace packages
- `packages/typescript-config/nextjs.json:1-12` - Next.js specific config

## Architecture Insights

### Monorepo Best Practices
1. **Clean Separation**: Apps consume packages via workspace protocol
2. **Shared Configuration**: Centralized TypeScript and ESLint configs
3. **Build Optimization**: Turborepo handles dependency-aware builds
4. **Type Safety**: Full TypeScript integration with path mapping

### shadcn/ui Patterns
1. **Component Variants**: Uses `class-variance-authority` for type-safe styling
2. **Utility Merging**: `tailwind-merge` + `clsx` for conflict resolution
3. **Theme System**: CSS custom properties with system/manual switching
4. **Workspace Imports**: Clean `@workspace/ui/*` import aliases

### Database Integration Benefits
1. **No Conflicts**: Clean slate for implementing data patterns
2. **Zod Integration**: Already available for runtime validation
3. **Type Generation**: Prisma types will integrate with existing TypeScript setup
4. **Monorepo Fit**: Database package follows established workspace patterns

## Implementation Steps

### Phase 1: Database Package Setup
1. Create `packages/database` directory
2. Initialize Prisma with `npx prisma init`
3. Configure package.json with proper exports
4. Set up Prisma schema with Projects model

### Phase 2: Build Integration
1. Update `turbo.json` with database generation tasks
2. Add database package to web app dependencies
3. Configure environment variables
4. Set up database client instance

### Phase 3: API Implementation
1. Create API routes in `apps/web/app/api/projects/`
2. Implement CRUD operations for Projects
3. Add Zod validation schemas
4. Set up error handling

### Phase 4: Frontend Integration
1. Add data fetching (recommend React Query/TanStack Query)
2. Create Project forms with React Hook Form + Zod
3. Build Project listing and management UI
4. Integrate with existing shadcn/ui components

## Open Questions

1. **Database Provider**: PostgreSQL for production vs SQLite for development?
2. **Data Fetching**: React Query, SWR, or native fetch with Next.js?
3. **Authentication**: Will user authentication be needed for Projects?
4. **Deployment**: Database hosting preference (Vercel Postgres, PlanetScale, etc.)?

## Next Steps

The codebase is **exceptionally well-positioned** for Prisma integration. The monorepo structure, existing Zod dependency, and modern Next.js setup create an ideal foundation. The recommended database package approach will maintain the clean architecture while providing a scalable data layer.

Key advantages of this approach:
- **Zero conflicts** with existing code
- **Seamless integration** with build system
- **Type safety** throughout the stack
- **Scalable architecture** for future data needs