import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().min(1, "Project name cannot be empty"),
  path: z.string().min(1, "Project path cannot be empty"),
});
