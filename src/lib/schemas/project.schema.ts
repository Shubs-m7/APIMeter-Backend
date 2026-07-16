import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().min(3, "Project name must be at least 3 characters").max(50, "Project name cannot exceed 50 characters"),
  description: z.string().max(255).optional().nullable(),
});

export const updateProjectSchema = createProjectSchema.partial();
