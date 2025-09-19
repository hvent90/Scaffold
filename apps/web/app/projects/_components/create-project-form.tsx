"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { z } from "zod";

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

  const form = useForm<z.infer<typeof createProjectSchema>>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: "",
      path: "",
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
            ? errorData.map((e) => e.message).join(", ")
            : errorData.error || "Unknown error occurred",
        });
      }
    } catch (error) {
      toast.error("Failed to create project", {
        description: "Network error occurred",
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
        <FormField
          control={form.control}
          name="path"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Project Path</FormLabel>
              <FormControl>
                <div className="flex gap-2">
                  <Input placeholder="Enter project path..." {...field} />
                  {/* TODO: Implement folder selection dialog */}
                  <Button type="button" variant="outline">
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
