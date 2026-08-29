import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createTodoSchema, updateTodoSchema, listTodoQuerySchema } from '../validators/todo.validator';
import { Prisma } from '@prisma/client';

// Helper: calculate next due date based on recurrence
function calculateNextDueDate(currentDueDate: Date, recurrenceType: string, interval: number | null): Date {
  const next = new Date(currentDueDate);
  switch (recurrenceType) {
    case 'DAILY':
      next.setDate(next.getDate() + 1);
      break;
    case 'WEEKLY':
      next.setDate(next.getDate() + 7);
      break;
    case 'MONTHLY':
      const originalDay = next.getDate();
      next.setDate(1);
      next.setMonth(next.getMonth() + 1);
      const daysInTargetMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
      next.setDate(Math.min(originalDay, daysInTargetMonth));
      break;
    case 'CUSTOM':
      next.setDate(next.getDate() + (interval || 1));
      break;
  }
  return next;
}

async function wouldCreateCycle(todoId: string, newDependencyIds: string[], userId: string): Promise<boolean> {
  const visited = new Set<string>();
  const queue = [...newDependencyIds];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    if (currentId === todoId) {
      return true;
    }
    if (visited.has(currentId)) continue;
    visited.add(currentId);

    const currentTodo = await prisma.todo.findFirst({
      where: { id: currentId, userId, deletedAt: null },
      include: { dependsOn: true },
    });

    if (currentTodo) {
      queue.push(...currentTodo.dependsOn.map((d) => d.dependencyTodoId));
    }
  }

  return false;
}

export async function createTodo(req: AuthRequest, res: Response) {
  const parsed = createTodoSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
  }

  const { dependsOnIds, dueDate, ...rest } = parsed.data;
  const userId = req.userId!;

  if (dependsOnIds && dependsOnIds.length > 0) {
    const deps = await prisma.todo.findMany({
      where: { id: { in: dependsOnIds }, userId, deletedAt: null },
    });
    if (deps.length !== dependsOnIds.length) {
      return res.status(400).json({ error: 'One or more dependency IDs are invalid' });
    }
  }

  const todo = await prisma.todo.create({
    data: {
      ...rest,
      dueDate: dueDate ? new Date(dueDate) : null,
      userId,
      dependsOn: dependsOnIds
        ? { create: dependsOnIds.map((depId) => ({ dependencyTodoId: depId })) }
        : undefined,
    },
    include: { dependsOn: { include: { dependencyTodo: true } } },
  });

  res.status(201).json(todo);
}

export async function listTodos(req: AuthRequest, res: Response) {
  const parsed = listTodoQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid query params', details: parsed.error.flatten() });
  }

  const { status, priority, dependencyStatus, dueBefore, dueAfter, sortBy, sortOrder, page, limit } = parsed.data;
  const userId = req.userId!;

  const pageNum = page ? parseInt(page) : 1;
  const limitNum = limit ? parseInt(limit) : 50;

  const where: Prisma.TodoWhereInput = {
    userId,
    deletedAt: null,
    ...(status && { status }),
    ...(priority && { priority }),
    ...((dueBefore || dueAfter) && {
      dueDate: {
        ...(dueBefore && { lte: new Date(dueBefore) }),
        ...(dueAfter && { gte: new Date(dueAfter) }),
      },
    }),
    ...(dependencyStatus === 'unblocked' && {
      dependsOn: { every: { dependencyTodo: { status: 'COMPLETED' } } },
    }),
    ...(dependencyStatus === 'blocked' && {
      dependsOn: { some: { dependencyTodo: { status: { not: 'COMPLETED' } } } },
    }),
  };

  const orderBy: Prisma.TodoOrderByWithRelationInput = sortBy
    ? { [sortBy]: sortOrder || 'asc' }
    : { createdAt: 'desc' };

  const todos = await prisma.todo.findMany({
    where,
    orderBy,
    skip: (pageNum - 1) * limitNum,
    take: limitNum,
    include: {
      dependsOn: { include: { dependencyTodo: { select: { id: true, name: true, status: true } } } },
    },
  });

  const total = await prisma.todo.count({ where });

  res.json({
    data: todos,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
  });
}

export async function getTodo(req: AuthRequest, res: Response) {
  const id = req.params.id as string;
  const userId = req.userId!;

  const todo = await prisma.todo.findFirst({
    where: { id, userId, deletedAt: null },
    include: {
      dependsOn: { include: { dependencyTodo: { select: { id: true, name: true, status: true } } } },
      dependedOnBy: { include: { dependentTodo: { select: { id: true, name: true, status: true } } } },
    },
  });

  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }

  res.json(todo);
}

export async function updateTodo(req: AuthRequest, res: Response) {
  const id = req.params.id as string;
  const userId = req.userId!;
  const parsed = updateTodoSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
  }

  const existing = await prisma.todo.findFirst({
    where: { id, userId, deletedAt: null },
    include: { dependsOn: { include: { dependencyTodo: true } } },
  });

  if (!existing) {
    return res.status(404).json({ error: 'Todo not found' });
  }

  const { dependsOnIds, dueDate, status, ...rest } = parsed.data;

  if (dependsOnIds !== undefined && dependsOnIds.length > 0) {
    if (dependsOnIds.includes(id)) {
      return res.status(400).json({ error: 'A todo cannot depend on itself' });
    }
    const wouldCycle = await wouldCreateCycle(id, dependsOnIds, userId);
    if (wouldCycle) {
      return res.status(409).json({ error: 'This dependency would create a circular dependency' });
    }
  }

  if (status === 'IN_PROGRESS') {
    const unfinishedDeps = existing.dependsOn.filter((dep) => dep.dependencyTodo.status !== 'COMPLETED');
    if (unfinishedDeps.length > 0) {
      return res.status(409).json({
        error: 'Cannot move to IN_PROGRESS: unfinished dependencies',
        blockedBy: unfinishedDeps.map((d) => ({ id: d.dependencyTodo.id, name: d.dependencyTodo.name })),
      });
    }
  }

  let newRecurringTodo = null;
  if (status === 'COMPLETED' && existing.recurrenceType && existing.dueDate) {
    const nextDueDate = calculateNextDueDate(existing.dueDate, existing.recurrenceType, existing.recurrenceInterval);
    newRecurringTodo = await prisma.todo.create({
      data: {
        name: existing.name,
        description: existing.description,
        dueDate: nextDueDate,
        priority: existing.priority,
        status: 'NOT_STARTED',
        recurrenceType: existing.recurrenceType,
        recurrenceInterval: existing.recurrenceInterval,
        recurrenceParentId: existing.recurrenceParentId || existing.id,
        userId,
      },
    });
  }

  if (dependsOnIds !== undefined) {
    await prisma.todoDependency.deleteMany({ where: { dependentTodoId: id } });
    if (dependsOnIds.length > 0) {
      const deps = await prisma.todo.findMany({
        where: { id: { in: dependsOnIds }, userId, deletedAt: null },
      });
      if (deps.length !== dependsOnIds.length) {
        return res.status(400).json({ error: 'One or more dependency IDs are invalid' });
      }
      await prisma.todoDependency.createMany({
        data: dependsOnIds.map((depId) => ({ dependentTodoId: id, dependencyTodoId: depId })),
      });
    }
  }

  const updated = await prisma.todo.update({
    where: { id },
    data: {
      ...rest,
      ...(status && { status }),
      ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
    },
    include: { dependsOn: { include: { dependencyTodo: true } } },
  });

  res.json({ todo: updated, newRecurringTodo });
}

export async function deleteTodo(req: AuthRequest, res: Response) {
  const id = req.params.id as string;
  const userId = req.userId!;

  const existing = await prisma.todo.findFirst({
    where: { id, userId, deletedAt: null },
    include: { dependedOnBy: { include: { dependentTodo: true } } },
  });

  if (!existing) {
    return res.status(404).json({ error: 'Todo not found' });
  }

  if (existing.dependedOnBy.length > 0) {
    return res.status(409).json({
      error: 'Cannot delete: other todos depend on this task',
      dependents: existing.dependedOnBy.map((d) => ({ id: d.dependentTodo.id, name: d.dependentTodo.name })),
    });
  }

  await prisma.todo.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  res.status(204).send();
}