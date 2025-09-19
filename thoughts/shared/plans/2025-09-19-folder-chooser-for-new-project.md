# Folder Chooser for New Project Implementation Plan

## Overview

This plan outlines the steps to replace the manual text input for a project's folder path with a native folder selection dialog. This will improve user experience by allowing users to browse and select a folder from their computer instead of typing the path manually.

## Current State Analysis

The current implementation in `apps/web/app/projects/_components/create-project-form.tsx` uses a simple `<Input />` component for the project path. A "Browse" button exists but has no functionality. The backend API route `apps/web/app/api/projects/route.ts` accepts a string path and saves it to the database.

## Desired End State

When a user clicks the "Browse" button on the "Create Project" form, a native folder selection dialog will open. After the user selects a folder, the absolute path of that folder will populate the "Project Path" input field.

### Key Discoveries:

- The application appears to be a Tauri application, which allows us to use `@tauri-apps/api/dialog` to interact with the native file system dialogs from a Next.js API route.

## What We're NOT Doing

- We are not implementing file uploading. The dialog will only be used to select a directory path.
- We are not adding any validation to check if the selected path is a valid project folder.

## Implementation Approach

The implementation will be done in two phases:

1.  **Backend:** Create a new API route that uses the `@tauri-apps/api/dialog` to open a folder selection dialog and return the selected path.
2.  **Frontend:** Update the `CreateProjectForm` component to call this new API route when the "Browse" button is clicked and update the form state with the returned path.

---

## Phase 1: Backend API for Folder Selection

### Overview

This phase focuses on creating a new API endpoint (`/api/open-dialog`) that will trigger the native folder selection dialog.

### Changes Required:

#### 1. Add Tauri API dependency

**File**: `apps/web/package.json`
**Changes**: Ensure `@tauri-apps/api` is listed as a dependency. If not, add it.

#### 2. Create API Route

**File**: `apps/web/app/api/open-dialog/route.ts`
**Changes**: Create a new `GET` handler that opens the directory dialog.

```typescript
import { NextResponse } from "next/server";
import { open } from "@tauri-apps/api/dialog";

export async function GET() {
  try {
    const selected = await open({
      directory: true,
      multiple: false,
    });

    if (typeof selected === "string") {
      return NextResponse.json({ path: selected });
    } else {
      // User cancelled the dialog
      return NextResponse.json({ path: null });
    }
  } catch (error) {
    console.error("Failed to open directory dialog:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
```

### Success Criteria:

#### Automated Verification:

- [ ] The `apps/web` package should install dependencies without errors.
- [ ] The application should build successfully.

#### Manual Verification:

- [ ] Sending a `GET` request to `/api/open-dialog` from the browser should open a native folder selection dialog.
- [ ] Selecting a folder and clicking "Open" should result in a JSON response like `{"path":"/path/to/selected/folder"}`.
- [ ] Clicking "Cancel" in the dialog should result in a JSON response like `{"path":null}`.

---

## Phase 2: Frontend Integration

### Overview

This phase involves connecting the "Browse" button in the `CreateProjectForm` to the new API endpoint and updating the form's state with the selected path.

### Changes Required:

#### 1. Update Create Project Form

**File**: `apps/web/app/projects/_components/create-project-form.tsx`
**Changes**: Add a click handler to the "Browse" button to call the API and update the path input.

```typescript
// ... imports

export function CreateProjectForm() {
  const router = useRouter();

  const form = useForm<z.infer<typeof createProjectSchema>>({
    // ...
  });

  const handleBrowse = async () => {
    try {
      const res = await fetch("/api/open-dialog");
      if (res.ok) {
        const data = await res.json();
        if (data.path) {
          form.setValue("path", data.path);
        }
      } else {
        toast.error("Failed to open folder dialog.");
      }
    } catch (error) {
      toast.error("An error occurred while opening the folder dialog.");
    }
  };

  // ... onSubmit function

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* ... Name Field ... */}
        <FormField
          control={form.control}
          name="path"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Project Path</FormLabel>
              <FormControl>
                <div className="flex gap-2">
                  <Input placeholder="Enter project path..." {...field} />
                  <Button type="button" variant="outline" onClick={handleBrowse}>
                    Browse
                  </Button>
                </div>
              </FormControl>
              <FormDescription>
                The local path to the project folder.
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

- [ ] The application should build without any type errors.
- [ ] Linting should pass.

#### Manual Verification:

- [ ] Clicking the "Browse" button in the "Create Project" form should open the folder dialog.
- [ ] After selecting a folder, the "Project Path" input field should be populated with the correct absolute path.
- [ ] If the dialog is cancelled, the "Project Path" input should not change.
- [ ] The user should still be able to manually type a path into the input field.
- [ ] Creating a project with a path selected via the dialog should work correctly.

## Testing Strategy

### Manual Testing Steps:

1.  Navigate to the page with the "Create Project" form.
2.  Click the "Browse" button. Verify the folder dialog opens.
3.  Select a folder and confirm. Verify the input field is populated with the correct path.
4.  Enter a project name and submit the form. Verify the project is created successfully.
5.  Click the "Browse" button again, but this time cancel the dialog. Verify the input field's content remains unchanged.
6.  Manually clear the path input and type a path. Verify this still works.
