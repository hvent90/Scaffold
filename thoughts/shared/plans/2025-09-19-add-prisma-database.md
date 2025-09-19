# Implementation Plan: Add Prisma Database to Monorepo

## Overview

This plan details the steps to integrate a Prisma database into the existing `shadcn/ui` monorepo. We will create a new `packages/database` package, define a `Project` model, set up API routes for CRUD operations, and build a basic frontend interface to manage projects. This approach aligns with the monorepo's architecture and best practices.

## Current State Analysis

The project is a well-structured monorepo using pnpm workspaces and Turborepo. It includes a Next.js application (`apps/web`) and a shared UI library (`packages/ui`). Crucially, there is no existing database, providing a clean slate. Zod is already integrated, which we will use for validation.

## Desired End State

After this plan is implemented, the application will have a fully integrated database layer, enabling data persistence for a `Project` entity.

- A new `@workspace/database` package will encapsulate all database logic.
- The Next.js app will have API endpoints to create, read, update, and delete projects.
- A simple UI will exist in the web app to list existing projects and add new ones.
- The entire setup will be type-safe, from the database schema to the frontend components.

### Key Discoveries:
- **Monorepo Structure**: The `apps/` and `packages/` structure is ideal for adding a new `database` package. (`pnpm-workspace.yaml`)
- **Build System**: `turbo.json` will be updated to orchestrate Prisma code generation.
- **Validation**: Zod is available and will be used for API input validation. (`apps/web/package.json`)
- **UI Components**: shadcn/ui is configured and we'll use the MCP server to add additional components like Form, Card, and Alert components for a polished UI.

## What We're NOT Doing

- Implementing user authentication for projects.
- Building a complex frontend UI; the initial UI will be for basic CRUD functionality.
- Setting up a production database; this plan uses SQLite for local development.
- Implementing advanced features like pagination or search for the projects list.

## Implementation Approach

We will follow a phased approach to incrementally build the database layer, starting with the core schema and moving up to the frontend.

1.  **Phase 1: Database Package & Schema**: Create the dedicated database package and define the `Project` model.
2.  **Phase 2: Build & App Integration**: Integrate the new package into the build system and the web application.
3.  **Phase 3: API Implementation**: Build the backend API endpoints for managing projects.
4.  **Phase 4: Frontend Integration**: Create the user interface for interacting with projects.

---

## Phase 1: Database Package & Schema

### Overview
This phase establishes the foundation of our data layer. We will create a new package, `@workspace/database`, to house all Prisma-related files, including the schema, client, and generated types.

### Changes Required:

#### 1. Create `packages/database` Directory Structure
**Action**: Create the necessary directories and files for the new package.

```bash
mkdir -p packages/database/prisma
mkdir -p packages/database/src
touch packages/database/package.json
touch packages/database/prisma/schema.prisma
touch packages/database/src/client.ts
touch packages/database/src/schemas.ts
```

#### 2. Configure `package.json` for the Database
**File**: `packages/database/package.json`
**Changes**: Define the package name, dependencies, and exports.

```json
{
  "name": "@workspace/database",
  "version": "0.1.0",
  "private": true,
  "main": "./src/client.ts",
  "types": "./src/client.ts",
  "exports": {
    "./client": "./src/client.ts",
    "./schemas": "./src/schemas.ts"
  },
  "scripts": {
    "db:generate": "prisma generate",
    "db:push": "prisma db push"
  },
  "dependencies": {
    "@prisma/client": "^5.17.0",
    "zod": "workspace:*"
  },
  "devDependencies": {
    "prisma": "^5.17.0",
    "@workspace/typescript-config": "workspace:*"
  }
}
```

#### 3. Define Prisma Schema
**File**: `packages/database/prisma/schema.prisma`
**Changes**: Set up the Prisma client generator, datasource (using SQLite for simplicity), and the `Project` model.

```prisma
generator client {
  provider = "prisma-client-js"
  output   = "../node_modules/.prisma/client"
}

datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

model Project {
  id        String   @id @default(cuid())
  name      String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

#### 4. Create Prisma Client Instance
**File**: `packages/database/src/client.ts`
**Changes**: Instantiate and export a singleton Prisma client to be used across the application.

```typescript
import { PrismaClient } from '../node_modules/.prisma/client';

declare global {
  // allow global `var` declarations
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

export const prisma =
  global.prisma ||
  new PrismaClient({
    log: ["query"],
  });

if (process.env.NODE_ENV !== "production") {
  global.prisma = prisma;
}
```

#### 5. Create Zod Validation Schema
**File**: `packages/database/src/schemas.ts`
**Changes**: Define a Zod schema for validating new project creation, ensuring `name` is a non-empty string.

```typescript
import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().min(1, "Project name cannot be empty"),
});
```

### Success Criteria:

#### Automated Verification:
- [x] `packages/database/package.json` is created and valid.
- [x] `packages/database/prisma/schema.prisma` is created and valid.
- [x] Run `pnpm install` from the root. It should succeed and install `prisma` and `@prisma/client` in the new package.
- [x] Run `pnpm --filter @workspace/database db:generate`. It should succeed and generate the Prisma client in `packages/database/node_modules/.prisma/client`.

---

## Phase 2: Build & App Integration

### Overview
This phase integrates the new `@workspace/database` package with the monorepo's build system (Turborepo) and the main web application (`apps/web`). We'll also add the necessary shadcn/ui components for building the user interface.

### Changes Required:

#### 1. Update `pnpm-workspace.yaml`
**File**: `pnpm-workspace.yaml`
**Changes**: Add the new `packages/database` to the pnpm workspace definition.

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```
*(Note: If your `pnpm-workspace.yaml` already has `'packages/*'`, no change is needed here.)*

#### 2. Update Turborepo Configuration
**File**: `turbo.json`
**Changes**: Add the `db:generate` task to the pipeline, making it a dependency for the `build` task.

```json
{
  "$schema": "https://turbo.build/schema.json",
  "pipeline": {
    "db:generate": {
      "cache": false,
      "inputs": ["prisma/schema.prisma"]
    },
    "build": {
      "dependsOn": ["^build", "^db:generate"],
      "outputs": [".next/**", "!.next/cache/**"]
    },
    "lint": {
      "dependsOn": ["^lint"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

#### 3. Add Database Dependency to Web App
**File**: `apps/web/package.json`
**Changes**: Add `@workspace/database` as a dependency.

```json
{
  "name": "web",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint . --max-warnings 0"
  },
  "dependencies": {
    "@hookform/resolvers": "^3.3.0",
    "@radix-ui/react-slot": "^1.1.0",
    "@radix-ui/react-label": "^2.0.2",
    "@workspace/database": "workspace:*",
    "@workspace/ui": "workspace:*",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.1",
    "lucide-react": "^0.408.0",
    "next": "15.0.0-rc.0",
    "next-themes": "^0.3.0",
    "react": "19.0.0-rc-f994737d14-20240522",
    "react-dom": "19.0.0-rc-f994737d14-20240522",
    "react-hook-form": "^7.47.0",
    "sonner": "^1.5.0",
    "tailwind-merge": "^2.4.0",
    "zod": "^3.22.0"
  },
  "devDependencies": {
    "@repo/eslint-config": "workspace:*",
    "@repo/typescript-config": "workspace:*",
    "@types/node": "^20.14.10",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "eslint": "^8.57.0",
    "typescript": "^5.5.3"
  }
}
```

#### 4. Create Environment Variable File
**File**: `apps/web/.env`
**Changes**: Define the `DATABASE_URL` for the web app.

```
DATABASE_URL="file:../packages/database/prisma/dev.db"
```

#### 5. Add Required shadcn/ui Components
**Action**: Use the shadcn MCP server to add the necessary UI components.

```bash
# Add form components for better form handling
pnpm dlx shadcn@latest add form

# Add card component for layout
pnpm dlx shadcn@latest add card

# Add label component (may be included with form)
pnpm dlx shadcn@latest add label

# Add alert component for error handling
pnpm dlx shadcn@latest add alert
```

**Note**: The button and input components should already be available from the existing setup. If not, add them:
```bash
pnpm dlx shadcn@latest add button input
```

#### 6. Set Up Toast Notifications
**File**: `apps/web/app/layout.tsx`
**Changes**: Add the Toaster component to the root layout for toast notifications.

```typescript
// Import Toaster
import { Toaster } from "sonner"

// Add to the layout component's return JSX
<body>
  {children}
  <Toaster />
</body>
```

### Success Criteria:

#### Automated Verification:
- [x] Run `pnpm install` from the root. It should succeed.
- [x] Run `pnpm turbo build` from the root. It should trigger `db:generate` and then build the `web` app without errors.
- [x] The `web` app should be able to import from `@workspace/database/client`.
- [x] Verify that shadcn/ui components are properly installed in `apps/web/components/ui/`.

---

## Phase 3: API Implementation

### Overview
This phase focuses on creating the backend API endpoints in the Next.js app to perform CRUD operations on the `Project` model.

### Changes Required:

#### 1. Create API Route for Projects
**Action**: Create the directory and file for the projects API.
```bash
mkdir -p apps/web/app/api/projects
touch apps/web/app/api/projects/route.ts
```

#### 2. Implement `GET` and `POST` Routes
**File**: `apps/web/app/api/projects/route.ts`
**Changes**: Add handlers to fetch all projects and to create a new project, including validation.

```typescript
import { NextResponse } from "next/server";
import { prisma } from "@workspace/database/client";
import { createProjectSchema } from "@workspace/database/schemas";

export async function GET() {
  try {
    const projects = await prisma.project.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });
    return NextResponse.json(projects);
  } catch (error) {
    console.error("Failed to fetch projects:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validation = createProjectSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(validation.error.errors, { status: 400 });
    }

    const newProject = await prisma.project.create({
      data: {
        name: validation.data.name,
      },
    });

    return NextResponse.json(newProject, { status: 201 });
  } catch (error) {
    console.error("Failed to create project:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
```

### Success Criteria:

#### Automated Verification:
- [x] The `web` application builds successfully (`pnpm --filter web build`).
- [x] Type checking passes for the new API route.

#### Manual Verification:
- [ ] Start the dev server: `pnpm --filter web dev`.
- [ ] Send a `POST` request to `/api/projects` with valid JSON (e.g., `{"name": "My First Project"}`). It should return a `201` status and the new project object.
- [ ] Send a `POST` request with invalid data (e.g., `{"name": ""}`). It should return a `400` status with a validation error.
- [ ] Send a `GET` request to `/api/projects`. It should return a `200` status and an array containing the newly created project.

---

## Phase 4: Frontend Integration

### Overview
This phase involves creating a simple UI in the `web` app to display the list of projects and a form to add a new one. We will use server components for data fetching and client components for interactivity.

### Changes Required:

#### 1. Create a `ProjectsPage` Component
**File**: `apps/web/app/projects/page.tsx`
**Changes**: A new page to display and manage projects with proper Card layout.

```typescript
import { ProjectList } from "./_components/project-list";
import { CreateProjectForm } from "./_components/create-project-form";
import { Suspense } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ProjectsPage() {
  return (
    <main className="container mx-auto py-12">
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight">Projects</h1>
        <p className="text-muted-foreground mt-2">
          Manage your projects and create new ones.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Your Projects</CardTitle>
              <CardDescription>
                View and manage all your existing projects
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Suspense fallback={<p>Loading projects...</p>}>
                <ProjectList />
              </Suspense>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>Create New Project</CardTitle>
              <CardDescription>
                Start a new project by giving it a name
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CreateProjectForm />
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
```

#### 2. Create `ProjectList` Server Component
**File**: `apps/web/app/projects/_components/project-list.tsx`
**Changes**: This component will fetch and display the list of projects using Card components.

```typescript
import { prisma } from "@workspace/database/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export async function ProjectList() {
  const projects = await prisma.project.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  if (projects.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            No projects found. Create your first project to get started!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {projects.map((project) => (
        <Card key={project.id}>
          <CardHeader>
            <CardTitle className="text-lg">{project.name}</CardTitle>
            <CardDescription>
              Created {new Date(project.createdAt).toLocaleDateString()}
            </CardDescription>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}
```

#### 3. Create `CreateProjectForm` Client Component
**File**: `apps/web/app/projects/_components/create-project-form.tsx`
**Changes**: A client component with a form to create new projects using shadcn/ui Form components.

```typescript
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { createProjectSchema } from "@workspace/database/schemas";

export function CreateProjectForm() {
  const router = useRouter();

  const form = useForm<z.infer<typeof createProjectSchema>>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: "",
    },
  });

  const onSubmit = async (data: z.infer<typeof createProjectSchema>) => {
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        form.reset();
        router.refresh(); // Re-fetches server components
        toast.success("Project created successfully!");
      } else {
        const errorData = await res.json();
        toast.error("Failed to create project", {
          description: Array.isArray(errorData)
            ? errorData.map(e => e.message).join(", ")
            : errorData.error || "Unknown error occurred"
        });
      }
    } catch (error) {
      toast.error("Failed to create project", {
        description: "Network error occurred"
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Project Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter project name..." {...field} />
              </FormControl>
              <FormDescription>
                Give your project a descriptive name.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="w-full"
        >
          {form.formState.isSubmitting ? "Creating..." : "Create Project"}
        </Button>
      </form>
    </Form>
  );
}
```

### Success Criteria:

#### Automated Verification:
- [x] The `web` application builds successfully (`pnpm --filter web build`).

#### Manual Verification:
- [ ] Navigate to `/projects` in the browser.
- [ ] The page should display a proper card layout with "No projects found" message initially.
- [ ] Use the form to add a new project (e.g., "My Awesome Project").
- [ ] Form validation should work (try submitting empty form to see error message).
- [ ] After successful submission:
  - [ ] A success toast notification should appear
  - [ ] The project list should update to show the new project without a full page reload
  - [ ] The input field should clear automatically
  - [ ] The new project should display in a card with the creation date
- [ ] Try adding a project with invalid data to see error handling and toast notifications.
- [ ] Verify the new project is persisted by refreshing the page.

## Testing Strategy

### Unit/Integration Tests:
- (Future) Add tests for the API routes to validate success and error cases.
- (Future) Add component tests for the `CreateProjectForm` to simulate user input and form submission.

### Manual Testing Steps:
1.  Start the application (`pnpm dev`).
2.  Navigate to the `/projects` page.
3.  Verify the initial state (no projects).
4.  Add a project with a valid name. Confirm it appears in the list.
5.  Add a project with an empty name. Confirm it fails (though current UI doesn't show error, the request should be blocked).
6.  Refresh the page to ensure the created project persists.
7.  Check the `packages/database/prisma/dev.db` file (using a SQLite viewer) to confirm data is being written.

## References

- **Original Research**: `thoughts/shared/research/CODEBASE_RESEARCH_2025-09-19.md`
- **shadcn/ui**: [https://ui.shadcn.com/](https://ui.shadcn.com/)
- **shadcn/ui Forms**: [https://ui.shadcn.com/docs/components/form](https://ui.shadcn.com/docs/components/form)
- **React Hook Form**: [https://react-hook-form.com/](https://react-hook-form.com/)
- **Prisma**: [https://www.prisma.io/](https://www.prisma.io/)
- **Turborepo**: [https://turbo.build/](https://turbo.build/)
- **Sonner Toasts**: [https://sonner.emilkowal.ski/](https://sonner.emilkowal.ski/)