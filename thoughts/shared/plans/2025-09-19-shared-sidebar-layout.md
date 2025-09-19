# Shared Sidebar Layout Implementation Plan

## Overview

Implement NextJS route groups and nested layouts to eliminate sidebar code duplication across all pages. Currently, the dashboard page has a complete sidebar structure that needs to be shared with the projects page and any future pages.

## Current State Analysis

### Existing Structure

- **Root Layout** (`apps/web/app/layout.tsx`): Basic HTML/fonts setup, no sidebar
- **Dashboard Page** (`apps/web/app/dashboard/page.tsx`): Full sidebar structure with `SidebarProvider`, `AppSidebar`, `SidebarInset`, header with breadcrumbs
- **Projects Page** (`apps/web/app/projects/page.tsx`): No sidebar, simple container layout
- **Root Page** (`apps/web/app/page.tsx`): Redirects to `/dashboard`

### Key Issues

- Sidebar code is completely duplicated in dashboard page
- Projects page lacks consistent navigation structure
- No mechanism to share layout across multiple pages
- Future pages would need to copy the same sidebar structure

## Desired End State

All pages use a shared sidebar layout through NextJS route groups:

- Zero code duplication for sidebar components
- Consistent navigation across all pages
- Automatic state preservation during navigation
- Clean URL structure (no route group segments in URLs)
- Easy to add new pages with the same layout

### Key Deliverables:

- `(dashboard)` route group with shared layout
- All existing pages moved into route group
- Shared layout component with sidebar and breadcrumb structure
- Configurable breadcrumbs per page
- Updated navigation and imports

## What We're NOT Doing

- Creating different layouts for different page types (future requirement)
- Modifying existing sidebar component logic
- Changing existing breadcrumb navigation patterns (but implementing them consistently)
- Adding new pages or features

## Implementation Approach

Use NextJS route groups to organize pages that share the sidebar layout, with a nested layout that provides the common structure.

### Route Group Structure

```
apps/web/app/
├── layout.tsx (root - unchanged)
├── page.tsx (redirect - unchanged)
└── (dashboard)/
    ├── layout.tsx (NEW - shared sidebar layout)
    ├── page.tsx (MOVED from dashboard/page.tsx)
    └── projects/
        └── page.tsx (MOVED from projects/page.tsx)
```

## Phase 1: Create Route Group Structure

### Overview

Set up the `(dashboard)` route group and move existing pages into it.

### Changes Required:

#### 1. Create Route Group Directory

**File**: `apps/web/app/(dashboard)/`
**Changes**: Create new directory structure for route group

#### 2. Create Shared Layout

**File**: `apps/web/app/(dashboard)/layout.tsx`
**Changes**: Extract sidebar structure from dashboard page into shared layout, including breadcrumbs

```tsx
import { AppSidebar } from "@/components/app-sidebar";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar";
import { Separator } from "@workspace/ui/components/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb";
import { BreadcrumbProvider } from "./breadcrumb-context";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <BreadcrumbProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger className="-ml-1" />
              <Separator
                orientation="vertical"
                className="mr-2 data-[orientation=vertical]:h-4"
              />
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem className="hidden md:block">
                    <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden md:block" />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Projects</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </div>
          </header>
          <div className="flex flex-1 flex-col gap-4 p-4 pt-0">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </BreadcrumbProvider>
  );
}
```

#### 3. Move Dashboard Page

**File**: `apps/web/app/(dashboard)/page.tsx` (NEW)
**Changes**: Move content from `apps/web/app/dashboard/page.tsx`, remove sidebar wrapper and header (now in layout)

```tsx
// Remove these imports (now in layout):
// - AppSidebar
// - SidebarInset, SidebarProvider
// - Breadcrumb components
// - Separator
// - SidebarTrigger

// Keep only the page-specific content
export default function Page() {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-2xl font-bold">Recent Projects</h2>
      <Button asChild>
        <Link href="/projects">View All Projects</Link>
      </Button>
    </div>
    <ProjectCards />
    <div className="bg-muted/50 min-h-[200px] flex-1 rounded-xl md:min-h-min flex items-center justify-center">
      <div className="text-center text-muted-foreground">
        <p className="text-lg mb-2">Ready to start building?</p>
        <p className="text-sm">
          Create your first project to get started
        </p>
      </div>
    </div>
  );
}
```

#### 4. Move Projects Page

**File**: `apps/web/app/(dashboard)/projects/page.tsx` (NEW)
**Changes**: Move content from `apps/web/app/projects/page.tsx` and adapt to shared layout

```tsx
// Remove container wrapper (now handled by layout)
// Change from <main className="container mx-auto py-12"> to content-only
export default function ProjectsPage() {
  return (
    <>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Projects</h1>
          <p className="text-muted-foreground mt-2">
            Manage your projects and create new ones.
          </p>
        </div>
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
    </>
  );
}
```

#### 5. Create Breadcrumb Context (Optional Enhancement)

**File**: `apps/web/app/(dashboard)/breadcrumb-context.tsx` (NEW)
**Changes**: Create context for configurable breadcrumbs per page

```tsx
"use client";

import { createContext, useContext } from "react";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbContextType {
  items: BreadcrumbItem[];
  setItems: (items: BreadcrumbItem[]) => void;
}

const BreadcrumbContext = createContext<BreadcrumbContextType | undefined>(
  undefined,
);

export function BreadcrumbProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // Default breadcrumb items
  const [items, setItems] = useState<BreadcrumbItem[]>([
    { label: "Dashboard", href: "/dashboard" },
    { label: "Projects" },
  ]);

  return (
    <BreadcrumbContext.Provider value={{ items, setItems }}>
      {children}
    </BreadcrumbContext.Provider>
  );
}

export function useBreadcrumbs() {
  const context = useContext(BreadcrumbContext);
  if (!context) {
    throw new Error("useBreadcrumbs must be used within BreadcrumbProvider");
  }
  return context;
}
```

### Success Criteria:

#### Automated Verification:

- [ ] Application builds successfully: `npm run build`
- [ ] TypeScript compilation passes: `npm run typecheck`
- [ ] Linting passes: `npm run lint`
- [ ] All imports resolve correctly (no broken references)

#### Manual Verification:

- [ ] Dashboard page loads with sidebar intact
- [ ] Projects page loads with sidebar intact
- [ ] Sidebar navigation works between pages
- [ ] Breadcrumbs display correctly on dashboard page (Dashboard > Projects)
- [ ] Breadcrumbs display correctly on projects page (Dashboard > Projects)
- [ ] Breadcrumb navigation links work correctly
- [ ] No visual regressions in page layouts
- [ ] URLs remain the same (`/dashboard`, `/projects`)

---

## Phase 2: Update Component References

### Overview

Update any hardcoded references to old page paths and ensure all navigation works correctly.

### Changes Required:

#### 1. Update Root Redirect

**File**: `apps/web/app/page.tsx`
**Changes**: Ensure redirect still works with new structure

```tsx
// Should still work as-is since route group doesn't affect URLs
export default function Page() {
  redirect("/dashboard");
}
```

#### 2. Update Navigation Links

**File**: `apps/web/app/(dashboard)/page.tsx`
**Changes**: Verify internal navigation links still work

```tsx
// This should still work:
<Link href="/projects">View All Projects</Link>
```

#### 3. Update Breadcrumb Links

**File**: `apps/web/app/(dashboard)/page.tsx`
**Changes**: Ensure breadcrumb navigation works

```tsx
// This should still work:
<BreadcrumbLink href="/projects">Projects</BreadcrumbLink>
```

### Success Criteria:

#### Automated Verification:

- [ ] Application builds successfully: `npm run build`
- [ ] No TypeScript errors: `npm run typecheck`
- [ ] No linting errors: `npm run lint`

#### Manual Verification:

- [ ] Root page (`/`) redirects to `/dashboard`
- [ ] "View All Projects" link navigates to `/projects`
- [ ] Breadcrumb "Projects" link navigates to `/projects`
- [ ] Sidebar navigation links work correctly
- [ ] No broken navigation links

---

## Phase 3: Clean Up and Testing

### Overview

Remove old files and perform comprehensive testing to ensure everything works correctly.

### Changes Required:

#### 1. Remove Old Directories

**Files**:

- `apps/web/app/dashboard/` (entire directory)
- `apps/web/app/projects/` (entire directory)
  **Changes**: Delete old directories after confirming new structure works

#### 2. Update Any Documentation

**File**: `README.md` (if exists)
**Changes**: Update any references to old file paths

### Success Criteria:

#### Automated Verification:

- [ ] Application builds successfully: `npm run build`
- [ ] All tests pass: `npm test` (if tests exist)
- [ ] No broken imports or references

#### Manual Verification:

- [ ] All pages load correctly with sidebar
- [ ] Navigation between pages works smoothly
- [ ] Sidebar state persists during navigation
- [ ] No console errors in browser
- [ ] Mobile responsiveness works correctly
- [ ] Sidebar collapse/expand functionality works

---

## Testing Strategy

### Unit Tests:

- Test that shared layout component renders correctly
- Test that page components render without sidebar wrapper
- Test navigation link functionality

### Integration Tests:

- Test full page navigation flow
- Test sidebar state management
- Test responsive behavior

### Manual Testing Steps:

1. Navigate to root URL (`/`) - should redirect to `/dashboard`
2. Verify dashboard page loads with sidebar and content
3. Verify breadcrumbs show "Dashboard > Projects" on dashboard page
4. Click "View All Projects" - should navigate to `/projects`
5. Verify projects page loads with sidebar and content
6. Verify breadcrumbs show "Dashboard > Projects" on projects page
7. Test breadcrumb "Dashboard" link navigates back to `/dashboard`
8. Test sidebar collapse/expand functionality
9. Test on mobile devices for responsive behavior
10. Test sidebar navigation links

## Performance Considerations

- Shared layout reduces bundle size (no duplicate sidebar code)
- State preservation during navigation improves perceived performance
- Server components maintain good performance characteristics

## Migration Notes

- No database changes required
- No API changes required
- URLs remain exactly the same for users
- No breaking changes to existing functionality
- Rollback: Move files back to original locations if needed

## References

- Original dashboard page: `apps/web/app/dashboard/page.tsx`
- Projects page: `apps/web/app/projects/page.tsx`
- NextJS Route Groups: https://nextjs.org/docs/app/building-your-application/routing/route-groups
- NextJS Layouts: https://nextjs.org/docs/app/building-your-application/routing/layouts-and-templates
