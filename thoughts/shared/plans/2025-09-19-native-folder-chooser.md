# Native Folder Chooser Implementation Plan (Without Tauri)

## Overview

This plan outlines the steps to implement a native-feeling folder chooser for creating a new project. It acknowledges the security constraints of web browsers that prevent access to a folder's absolute path and proposes a solution using standard web technologies.

## Current State Analysis

The "Create Project" form has a text input for the project path and a non-functional "Browse" button. The previous approach incorrectly assumed a Tauri environment, which is not in use.

## Desired End State

When a user clicks the "Browse" button, their browser's native file/folder selection UI will open. The user will be able to select a directory. Upon selection, the name of the chosen directory will be used to populate the "Project Path" input field.

### Key Constraints:

- **No Absolute Path:** Due to browser security, we cannot obtain the absolute path of the selected folder (e.g., `/Users/me/projects/my-app`).
- **Path Value:** The value stored in the database for `path` will be the name of the selected folder itself (e.g., `my-app`).

## What We're NOT Doing

- We are not using any desktop-specific frameworks like Tauri or Electron.
- We are not attempting to read or upload the contents of the selected folder at this time.

## Implementation Approach

The implementation will be done entirely on the frontend, modifying the `CreateProjectForm` component. We will use a hidden `<input type="file" webkitdirectory />` element. A new "Browse" button will trigger this hidden input, and an `onChange` event handler will extract the directory name from the selected files.

---

## Phase 1: Frontend Implementation

### Overview

This phase involves updating the `CreateProjectForm` to use a directory picker and correctly handle the result.

### Changes Required:

#### 1. Update Create Project Form

**File**: `apps/web/app/projects/_components/create-project-form.tsx`
**Changes**:

1.  Add a `useRef` to hold a reference to the hidden file input element.
2.  Create a click handler for the "Browse" button that programmatically clicks the hidden input.
3.  Create an `onChange` handler for the file input that processes the selected files to determine the directory name.
4.  Update the form's `path` value with the extracted directory name.

```typescript
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { z } from "zod";
import { useRef } from "react"; // Import useRef

import { Button } from "@workspace/ui/components/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@workspace/ui/components/form";
import { Input } from "@workspace/ui/components/input";
import { createProjectSchema } from "@workspace/database/schemas";

export function CreateProjectForm() {
  const router = useRouter();
  const directoryInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<z.infer<typeof createProjectSchema>>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: "",
      path: "",
    },
  });

  const onSubmit = async (data: z.infer<typeof createProjectSchema>) => {
    // ... (existing onSubmit logic remains the same)
  };

  const handleDirectoryChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      // Extract directory name from the relative path of the first file
      const firstFile = files[0];
      const relativePath = firstFile.webkitRelativePath;
      const directoryName = relativePath.split('/')[0];
      form.setValue("path", directoryName);
    }
  };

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
                  <Input placeholder="Enter project path or browse..." {...field} />
                  <input
                    type="file"
                    ref={directoryInputRef}
                    onChange={handleDirectoryChange}
                    className="hidden"
                    // @ts-expect-error - webkitdirectory is a non-standard attribute
                    webkitdirectory="true"
                    directory="true"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => directoryInputRef.current?.click()}
                  >
                    Browse
                  </Button>
                </div>
              </FormControl>
              <FormDescription>
                The local path to the project folder. The folder name will be used.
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

- [ ] The application should build without any type errors (note the `@ts-expect-error` for the non-standard `webkitdirectory` attribute).
- [ ] Linting should pass.

#### Manual Verification:

- [ ] Clicking the "Browse" button should open a native folder selection dialog.
- [ ] After selecting a folder (e.g., `my-cool-project`), the "Project Path" input field should be populated with the folder's name (`my-cool-project`).
- [ ] The user should still be able to manually type a path into the input field.
- [ ] Creating a project with a path selected via the dialog should save the folder name correctly.

## Testing Strategy

### Manual Testing Steps:

1.  Navigate to the "Create Project" page.
2.  Click the "Browse" button. Verify the folder dialog opens.
3.  Select a folder and confirm. Verify the input field is populated with the folder's name.
4.  Enter a project name and submit the form. Verify the project is created successfully with the correct folder name as the path.
5.  Manually clear the path input and type a different name. Verify this still works and the project is created correctly.
