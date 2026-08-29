import { z } from 'zod';

export const createTodoSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  dueDate: z.string().datetime().optional().or(z.literal('')),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  recurrenceType: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM']).nullable().optional(),
  recurrenceInterval: z.number().int().positive().nullable().optional(),
  dependsOnIds: z.array(z.string().uuid()).optional(),
});

export const updateTodoSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  dueDate: z.string().datetime().optional().or(z.literal('')),
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  recurrenceType: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM']).nullable().optional(),
  recurrenceInterval: z.number().int().positive().nullable().optional(),
  dependsOnIds: z.array(z.string().uuid()).optional(),
});

export const listTodoQuerySchema = z.object({
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  dependencyStatus: z.enum(['blocked', 'unblocked']).optional(),
  dueBefore: z.string().datetime().optional(),
  dueAfter: z.string().datetime().optional(),
  sortBy: z.enum(['dueDate', 'priority', 'status', 'name']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
});