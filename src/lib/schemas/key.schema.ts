import { z } from "zod";

export const generateKeySchema = z.object({
  name: z.string().min(3, "Key name must be at least 3 characters").max(50, "Key name cannot exceed 50 characters"),
});
