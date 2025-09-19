import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().min(1, "Project name cannot be empty"),
  path: z.string().min(1, "Project path cannot be empty"),
});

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
