# Add Tasks to Projects Implementation Plan

## Overview

Add a minimal Tasks feature to the existing project management system. Tasks will have title, description, and status fields, with support for multi-parent dependencies requiring topological sorting. Tasks will be managed through the project detail pages with full CRUD operations.

## Current State Analysis

The codebase has a complete project management system with:

- Prisma database with Project model
- RESTful API endpoints for project CRUD operations
- UI components for project listing, creation, editing, and deletion
- Consistent patterns using Next.js App Router, React Hook Form, and Zod validation
- Proper error handling and loading states

## Desired End State

Users can:

- View all tasks for a project on the project detail page
- Create new tasks with title, description, and status
- Edit existing tasks
- Delete tasks
- Tasks can have dependencies on other tasks (multi-parent relationships)
- Future: Tasks can have flexible context metadata (e.g., GitHub/Linear issue links)

## Key Discoveries

- Project model exists in `packages/database/prisma/schema.prisma`
- API patterns established in `apps/web/app/api/projects/` directory
- UI components follow consistent patterns in `apps/web/app/dashboard/projects/`
- Validation schemas in `packages/database/src/schemas.ts`
- Custom hooks for data fetching in `apps/web/hooks/`

## What We're NOT Doing

- Task assignment or user management
- Due dates or priority levels
- Advanced workflow features (kanban boards, time tracking)
- GitHub/Linear integration (will use flexible context field later)
- Task templates or recurring tasks
- Bulk operations or advanced filtering
- Task history or audit trails

## Implementation Approach

Follow existing codebase patterns:

- Prisma for database schema and migrations
- Zod for validation schemas
- RESTful API endpoints with proper HTTP status codes
- Server components for data fetching, client components for forms
- React Hook Form for form handling
- Toast notifications for user feedback
- Consistent error handling patterns

## Phase 1: Database Schema & Migration

### Overview

Add Task model to Prisma schema with relationships to projects and self-referencing dependencies.

### Changes Required

#### 1. Update Prisma Schema

**File**: `packages/database/prisma/schema.prisma`
**Changes**: Add Task model and TaskDependency junction table

```prisma
model Task {
  id          String   @id @default(cuid())
  title       String
  description String?
  status      TaskStatus @default(TODO)
  projectId   String
  project     Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  dependencies TaskDependency[] @relation("TaskDependencies")
  dependents  TaskDependency[] @relation("TaskDependents")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model TaskDependency {
  id         String @id @default(cuid())
  taskId     String
  dependsOnId String
  task       Task  @relation("TaskDependencies", fields: [taskId], references: [id], onDelete: Cascade)
  dependsOn  Task  @relation("TaskDependents", fields: [dependsOnId], references: [id], onDelete: Cascade)

  @@unique([taskId, dependsOnId])
}

enum TaskStatus {
  TODO
  IN_PROGRESS
  DONE
}
```

#### 2. Update Project Model

**File**: `packages/database/prisma/schema.prisma`
**Changes**: Add tasks relation to existing Project model

```prisma
model Project {
  id        String   @id @default(cuid())
  name      String
  path      String
  tasks     Task[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

#### 3. Add Task Validation Schemas

**File**: `packages/database/src/schemas.ts`
**Changes**: Add Zod schemas for task operations

```typescript
import { z } from "zod";

export const taskStatusSchema = z.enum(["TODO", "IN_PROGRESS", "DONE"]);

export const createTaskSchema = z.object({
  title: z.string().min(1, "Task title cannot be empty"),
  description: z.string().optional(),
  status: taskStatusSchema.default("TODO"),
  projectId: z.string().min(1, "Project ID is required"),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1, "Task title cannot be empty").optional(),
  description: z.string().optional(),
  status: taskStatusSchema.optional(),
});

export const taskDependencySchema = z.object({
  dependsOnId: z.string().min(1, "Dependency task ID is required"),
});
```

### Success Criteria

#### Automated Verification

- [ ] Database migration generates successfully: `npx prisma migrate dev --name add-tasks`
- [ ] Prisma client generates without errors: `npx prisma generate`
- [ ] TypeScript compilation passes: `npm run typecheck`
- [ ] Linting passes: `npm run lint`

#### Manual Verification

- [ ] Prisma Studio shows new Task and TaskDependency tables
- [ ] Can create and view tasks in database
- [ ] Foreign key relationships work correctly

---

## Phase 2: API Endpoints

### Overview

Create RESTful API endpoints for task CRUD operations with dependency management.

### Changes Required

#### 1. Tasks Collection API

**File**: `apps/web/app/api/projects/[id]/tasks/route.ts` (new file)
**Changes**: Handle GET (list tasks) and POST (create task) for project tasks

```typescript
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createTaskSchema } from "@/lib/schemas";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const tasks = await prisma.task.findMany({
      where: { projectId: params.id },
      include: {
        dependencies: {
          include: { dependsOn: true },
        },
        dependents: {
          include: { task: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(tasks);
  } catch (error) {
    console.error("Failed to fetch tasks:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const body = await request.json();
    const validation = createTaskSchema.safeParse({
      ...body,
      projectId: params.id,
    });

    if (!validation.success) {
      return NextResponse.json(validation.error.errors, { status: 400 });
    }

    const newTask = await prisma.task.create({
      data: validation.data,
      include: {
        dependencies: { include: { dependsOn: true } },
        dependents: { include: { task: true } },
      },
    });

    return NextResponse.json(newTask, { status: 201 });
  } catch (error) {
    console.error("Failed to create task:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
```

#### 2. Individual Task API

**File**: `apps/web/app/api/projects/[id]/tasks/[taskId]/route.ts` (new file)
**Changes**: Handle GET, PUT, DELETE for individual tasks

```typescript
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateTaskSchema } from "@/lib/schemas";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; taskId: string } },
) {
  try {
    const task = await prisma.task.findUnique({
      where: { id: params.taskId, projectId: params.id },
      include: {
        dependencies: { include: { dependsOn: true } },
        dependents: { include: { task: true } },
      },
    });

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json(task);
  } catch (error) {
    console.error("Error fetching task:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string; taskId: string } },
) {
  try {
    const body = await request.json();
    const validation = updateTaskSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(validation.error.errors, { status: 400 });
    }

    const task = await prisma.task.findUnique({
      where: { id: params.taskId, projectId: params.id },
    });

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const updatedTask = await prisma.task.update({
      where: { id: params.taskId },
      data: validation.data,
      include: {
        dependencies: { include: { dependsOn: true } },
        dependents: { include: { task: true } },
      },
    });

    return NextResponse.json(updatedTask);
  } catch (error) {
    console.error("Error updating task:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; taskId: string } },
) {
  try {
    const task = await prisma.task.findUnique({
      where: { id: params.taskId, projectId: params.id },
    });

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    await prisma.task.delete({
      where: { id: params.taskId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting task:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
```

#### 3. Task Dependencies API

**File**: `apps/web/app/api/projects/[id]/tasks/[taskId]/dependencies/route.ts` (new file)
**Changes**: Handle POST (add dependency) and DELETE (remove dependency)

```typescript
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { taskDependencySchema } from "@/lib/schemas";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; taskId: string } },
) {
  try {
    const body = await request.json();
    const validation = taskDependencySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(validation.error.errors, { status: 400 });
    }

    // Check if both tasks exist and belong to the project
    const [task, dependsOnTask] = await Promise.all([
      prisma.task.findUnique({
        where: { id: params.taskId, projectId: params.id },
      }),
      prisma.task.findUnique({
        where: { id: validation.data.dependsOnId, projectId: params.id },
      }),
    ]);

    if (!task || !dependsOnTask) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Prevent self-dependency
    if (params.taskId === validation.data.dependsOnId) {
      return NextResponse.json(
        { error: "Task cannot depend on itself" },
        { status: 400 },
      );
    }

    const dependency = await prisma.taskDependency.create({
      data: {
        taskId: params.taskId,
        dependsOnId: validation.data.dependsOnId,
      },
      include: { dependsOn: true },
    });

    return NextResponse.json(dependency, { status: 201 });
  } catch (error) {
    console.error("Failed to create dependency:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; taskId: string } },
) {
  try {
    const body = await request.json();
    const validation = taskDependencySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(validation.error.errors, { status: 400 });
    }

    await prisma.taskDependency.deleteMany({
      where: {
        taskId: params.taskId,
        dependsOnId: validation.data.dependsOnId,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error removing dependency:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
```

### Success Criteria

#### Automated Verification

- [ ] API endpoints return correct HTTP status codes
- [ ] Task creation validates required fields
- [ ] Task updates only modify provided fields
- [ ] Dependency creation prevents self-dependency
- [ ] Foreign key constraints work correctly

#### Manual Verification

- [ ] Can create tasks via API
- [ ] Can retrieve tasks with dependencies included
- [ ] Can update task status and details
- [ ] Can delete tasks
- [ ] Can add/remove task dependencies

---

## Phase 3: UI Components

### Overview

Create task management UI components for the project detail page.

### Changes Required

#### 1. Task List Component

**File**: `apps/web/app/dashboard/projects/[id]/_components/task-list.tsx` (new file)
**Changes**: Display tasks for a project with status indicators

```typescript
import { prisma } from "@/lib/prisma";

export async function TaskList({ projectId }: { projectId: string }) {
  const tasks = await prisma.task.findMany({
    where: { projectId },
    include: {
      dependencies: { include: { dependsOn: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  if (tasks.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            No tasks found. Create your first task to get started!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {tasks.map((task) => (
        <Card key={task.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{task.title}</CardTitle>
              <Badge variant={getStatusVariant(task.status)}>
                {task.status.replace("_", " ")}
              </Badge>
            </div>
            {task.description && (
              <CardDescription>{task.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                Edit
              </Button>
              <Button variant="destructive" size="sm">
                Delete
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
```

#### 2. Create Task Form Component

**File**: `apps/web/app/dashboard/projects/[id]/_components/create-task-form.tsx` (new file)
**Changes**: Form for creating new tasks

```typescript
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createTaskSchema } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export function CreateTaskForm({ projectId }: { projectId: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const form = useForm({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "TODO",
    },
  });

  const onSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create task");
      }

      toast.success("Task created successfully!");
      form.reset();
      router.refresh();
    } catch (error) {
      console.error("Error creating task:", error);
      toast.error(error instanceof Error ? error.message : "Failed to create task");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Input
          placeholder="Task title"
          {...form.register("title")}
        />
        {form.formState.errors.title && (
          <p className="text-sm text-red-500 mt-1">
            {form.formState.errors.title.message}
          </p>
        )}
      </div>

      <div>
        <Textarea
          placeholder="Task description (optional)"
          {...form.register("description")}
        />
      </div>

      <div>
        <Select onValueChange={(value) => form.setValue("status", value)}>
          <SelectTrigger>
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="TODO">To Do</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="DONE">Done</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button type="submit" disabled={isLoading}>
        {isLoading ? "Creating..." : "Create Task"}
      </Button>
    </form>
  );
}
```

#### 3. Update Project Detail Page

**File**: `apps/web/app/dashboard/projects/[id]/page.tsx`
**Changes**: Add task management section to existing project detail page

```typescript
import { prisma } from "@/lib/prisma";
import { TaskList } from "./_components/task-list";
import { CreateTaskForm } from "./_components/create-task-form";

export default async function ProjectDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const project = await prisma.project.findUnique({
    where: { id: params.id },
  });

  if (!project) {
    return <div>Project not found</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{project.name}</h1>
        <p className="text-muted-foreground">{project.path}</p>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4">Tasks</h2>
        <div className="space-y-4">
          <CreateTaskForm projectId={params.id} />
          <TaskList projectId={params.id} />
        </div>
      </div>
    </div>
  );
}
```

### Success Criteria

#### Automated Verification

- [ ] Components render without TypeScript errors
- [ ] Form validation works correctly
- [ ] API calls handle success/error states properly

#### Manual Verification

- [ ] Task list displays correctly on project detail page
- [ ] Create task form works and updates the list
- [ ] Task status badges display correct colors
- [ ] Form validation shows appropriate error messages

---

## Phase 4: Integration & Testing

### Overview

Integrate all components and ensure the feature works end-to-end.

### Changes Required

#### 1. Update Navigation

**File**: `apps/web/components/nav-projects.tsx`
**Changes**: Ensure project links work with task management

#### 2. Add Task Types

**File**: `packages/database/src/schemas.ts`
**Changes**: Export task-related types for use in components

```typescript
export type Task = {
  id: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  projectId: string;
  createdAt: Date;
  updatedAt: Date;
  dependencies: TaskDependency[];
  dependents: TaskDependency[];
};

export type TaskDependency = {
  id: string;
  taskId: string;
  dependsOnId: string;
  task: Task;
  dependsOn: Task;
};
```

### Success Criteria

#### Automated Verification

- [ ] All TypeScript compilation passes
- [ ] Linting passes across all modified files
- [ ] No console errors in browser

#### Manual Verification

- [ ] Can navigate to project detail page
- [ ] Can create, view, edit, and delete tasks
- [ ] Task dependencies work correctly
- [ ] UI updates properly after operations
- [ ] Error states display appropriate messages

---

## Testing Strategy

### Unit Tests

- Task validation schemas work correctly
- API endpoints handle edge cases properly
- Form components validate input correctly

### Integration Tests

- Full CRUD workflow for tasks
- Task dependency creation and removal
- Project-task relationship integrity

### Manual Testing Steps

1. Navigate to a project detail page
2. Create a new task with title, description, and status
3. Verify task appears in the list
4. Edit the task and change its status
5. Delete the task and confirm it's removed
6. Test creating tasks with dependencies
7. Verify dependency relationships display correctly

## Performance Considerations

- Tasks are loaded with their dependencies included to minimize queries
- No complex topological sorting implemented yet (can be added later if needed)
- Database queries use proper indexing through Prisma

## Migration Notes

- Existing projects will work unchanged
- New tasks can be added to existing projects immediately
- No data migration required for existing projects

## References

- Original project CRUD implementation: `apps/web/app/api/projects/route.ts`
- UI component patterns: `apps/web/app/dashboard/projects/_components/`
- Database patterns: `packages/database/prisma/schema.prisma`
- Validation patterns: `packages/database/src/schemas.ts`
