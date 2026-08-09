import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { createTodo, listTodos, getTodo, updateTodo, deleteTodo } from '../controllers/todo.controller';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /api/todos:
 *   post:
 *     tags: [Todos]
 *     summary: Create a new todo
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               dueDate: { type: string, format: date-time }
 *               priority: { type: string, enum: [LOW, MEDIUM, HIGH] }
 *               recurrenceType: { type: string, enum: [DAILY, WEEKLY, MONTHLY, CUSTOM] }
 *               recurrenceInterval: { type: integer }
 *               dependsOnIds:
 *                 type: array
 *                 items: { type: string, format: uuid }
 *     responses:
 *       201:
 *         description: Todo created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Todo'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 */
router.post('/', asyncHandler(createTodo));

/**
 * @openapi
 * /api/todos:
 *   get:
 *     tags: [Todos]
 *     summary: List todos with filtering, sorting, and pagination
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [NOT_STARTED, IN_PROGRESS, COMPLETED, ARCHIVED] }
 *       - in: query
 *         name: priority
 *         schema: { type: string, enum: [LOW, MEDIUM, HIGH] }
 *       - in: query
 *         name: dependencyStatus
 *         schema: { type: string, enum: [blocked, unblocked] }
 *       - in: query
 *         name: dueBefore
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: dueAfter
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: sortBy
 *         schema: { type: string, enum: [dueDate, priority, status, name] }
 *       - in: query
 *         name: sortOrder
 *         schema: { type: string, enum: [asc, desc] }
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: List of todos with pagination metadata
 */
router.get('/', asyncHandler(listTodos));

/**
 * @openapi
 * /api/todos/{id}:
 *   get:
 *     tags: [Todos]
 *     summary: Get a single todo by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Todo found
 *       404:
 *         description: Todo not found
 */
router.get('/:id', asyncHandler(getTodo));

/**
 * @openapi
 * /api/todos/{id}:
 *   patch:
 *     tags: [Todos]
 *     summary: Update a todo (status, fields, or dependencies)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               dueDate: { type: string, format: date-time }
 *               status: { type: string, enum: [NOT_STARTED, IN_PROGRESS, COMPLETED, ARCHIVED] }
 *               priority: { type: string, enum: [LOW, MEDIUM, HIGH] }
 *               dependsOnIds:
 *                 type: array
 *                 items: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Todo updated. May include newRecurringTodo if a recurring task was completed.
 *       404:
 *         description: Todo not found
 *       409:
 *         description: Cannot move to IN_PROGRESS due to unfinished dependencies
 */
router.patch('/:id', asyncHandler(updateTodo));

/**
 * @openapi
 * /api/todos/{id}:
 *   delete:
 *     tags: [Todos]
 *     summary: Soft-delete a todo
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Todo deleted
 *       404:
 *         description: Todo not found
 *       409:
 *         description: Cannot delete because other todos depend on this one
 */
router.delete('/:id', asyncHandler(deleteTodo));

export default router;