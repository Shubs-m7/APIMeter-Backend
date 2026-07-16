import { z } from "zod";

export const paginationSchema = z.object({
  limit: z.coerce.number().min(1).max(100).default(50),
  cursor: z.string().optional(),
  skip: z.coerce.number().min(0).default(0), // For offset-based
});

export const analyticsQuerySchema = z.object({
  period: z.enum(["24h", "7d", "30d"]).default("7d"),
});
