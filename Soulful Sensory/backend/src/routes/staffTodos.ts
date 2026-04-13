/**
 * Admin team todos under /api/staff/* — avoids "admin" in the URL so browser
 * extensions (ERR_BLOCKED_BY_CLIENT) and strict WAF rules are less likely to block requests.
 */
import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { AdminTodoCategory, AdminTodoStatus, PrismaClient, Role } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

const ADMIN_TODO_STATUSES: AdminTodoStatus[] = [
  AdminTodoStatus.ASSIGNED,
  AdminTodoStatus.PENDING,
  AdminTodoStatus.REJECTED,
  AdminTodoStatus.COMPLETED,
  AdminTodoStatus.RESOLVED,
];

const ADMIN_TODO_CATEGORIES: AdminTodoCategory[] = [
  AdminTodoCategory.GENERAL,
  AdminTodoCategory.IT_DEVELOPMENT,
  AdminTodoCategory.OPERATIONS,
  AdminTodoCategory.CLINICAL,
];

async function assertUserIsAdmin(userId: string): Promise<boolean> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  return u?.role === Role.ADMIN;
}

router.get('/todos', async (_req, res) => {
  const todos = await prisma.adminTodo.findMany({
    orderBy: { updatedAt: 'desc' },
    include: {
      assigner: { select: { id: true, email: true, firstName: true, lastName: true } },
      assignee: { select: { id: true, email: true, firstName: true, lastName: true } },
    },
  });
  res.json(todos);
});

router.post(
  '/todos',
  body('title').trim().notEmpty(),
  body('assigneeId').trim().notEmpty(),
  body('description').optional({ nullable: true }).isString(),
  body('status').optional().isIn(ADMIN_TODO_STATUSES),
  body('category').optional().isIn(ADMIN_TODO_CATEGORIES),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const assignerId = req.user!.userId;
    const { title, description, assigneeId, status, category } = req.body as {
      title: string;
      description?: string | null;
      assigneeId: string;
      status?: AdminTodoStatus;
      category?: AdminTodoCategory;
    };

    if (!(await assertUserIsAdmin(assignerId)) || !(await assertUserIsAdmin(assigneeId))) {
      return res.status(400).json({ error: 'Assigner and assignee must be admin users' });
    }

    const todo = await prisma.adminTodo.create({
      data: {
        title: title.trim(),
        description: description != null && String(description).trim() !== '' ? String(description).trim() : null,
        assignerId,
        assigneeId,
        status: status && ADMIN_TODO_STATUSES.includes(status) ? status : AdminTodoStatus.ASSIGNED,
        category:
          category && ADMIN_TODO_CATEGORIES.includes(category) ? category : AdminTodoCategory.GENERAL,
      },
      include: {
        assigner: { select: { id: true, email: true, firstName: true, lastName: true } },
        assignee: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });
    res.status(201).json(todo);
  }
);

router.get('/todos/:todoId/messages', async (req, res) => {
  const todoId = req.params?.todoId;
  if (!todoId) {
    return res.status(400).json({ error: 'Missing todo id' });
  }
  const todo = await prisma.adminTodo.findUnique({ where: { id: todoId } });
  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }
  const messages = await prisma.adminTodoMessage.findMany({
    where: { todoId },
    orderBy: { createdAt: 'asc' },
    include: {
      author: { select: { id: true, email: true, firstName: true, lastName: true } },
    },
  });
  res.json(messages);
});

router.post(
  '/todos/:todoId/messages',
  body('content')
    .isString()
    .isLength({ max: 4000 })
    .custom((value) => String(value).trim().length > 0),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const todoId = req.params?.todoId;
    if (!todoId) {
      return res.status(400).json({ error: 'Missing todo id' });
    }
    const todo = await prisma.adminTodo.findUnique({ where: { id: todoId } });
    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }
    const authorId = req.user!.userId;
    if (!(await assertUserIsAdmin(authorId))) {
      return res.status(403).json({ error: 'Only admins can post' });
    }
    const { content } = req.body as { content: string };
    const msg = await prisma.adminTodoMessage.create({
      data: {
        todoId,
        authorId,
        content,
      },
      include: {
        author: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });
    res.status(201).json(msg);
  }
);

router.delete('/todos/:todoId/messages/:messageId', async (req, res) => {
  const todoId = req.params?.todoId;
  const messageId = req.params?.messageId;
  if (!todoId || !messageId) {
    return res.status(400).json({ error: 'Missing todo or message id' });
  }

  const todo = await prisma.adminTodo.findUnique({ where: { id: todoId } });
  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }

  const actorId = req.user!.userId;
  if (!(await assertUserIsAdmin(actorId))) {
    return res.status(403).json({ error: 'Only admins can delete messages' });
  }

  const existing = await prisma.adminTodoMessage.findFirst({
    where: { id: messageId, todoId },
    select: { id: true, authorId: true },
  });
  if (!existing) {
    return res.status(404).json({ error: 'Message not found' });
  }
  if (existing.authorId !== actorId) {
    return res.status(403).json({ error: 'You can only delete your own messages' });
  }

  await prisma.adminTodoMessage.delete({ where: { id: existing.id } });
  res.json({ success: true });
});

router.patch(
  '/todos/:id',
  body('title').optional().trim().notEmpty(),
  body('description').optional({ nullable: true }).isString(),
  body('status').optional().isIn(ADMIN_TODO_STATUSES),
  body('assigneeId').optional().trim().notEmpty(),
  body('category').optional().isIn(ADMIN_TODO_CATEGORIES),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const todoId = req.params?.id;
    if (!todoId) {
      return res.status(400).json({ error: 'Missing todo id' });
    }

    const existing = await prisma.adminTodo.findUnique({ where: { id: todoId } });
    if (!existing) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    const { title, description, status, assigneeId, category } = req.body as {
      title?: string;
      description?: string | null;
      status?: AdminTodoStatus;
      assigneeId?: string;
      category?: AdminTodoCategory;
    };

    if (assigneeId != null && !(await assertUserIsAdmin(assigneeId))) {
      return res.status(400).json({ error: 'Assignee must be an admin user' });
    }

    const data: {
      title?: string;
      description?: string | null;
      status?: AdminTodoStatus;
      assigneeId?: string;
      category?: AdminTodoCategory;
    } = {};
    if (title != null) data.title = title.trim();
    if (description !== undefined) data.description = description?.trim() || null;
    if (status != null && ADMIN_TODO_STATUSES.includes(status)) data.status = status;
    if (assigneeId != null) data.assigneeId = assigneeId;
    if (category != null && ADMIN_TODO_CATEGORIES.includes(category)) data.category = category;

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    const todo = await prisma.adminTodo.update({
      where: { id: existing.id },
      data,
      include: {
        assigner: { select: { id: true, email: true, firstName: true, lastName: true } },
        assignee: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });
    res.json(todo);
  }
);

router.delete('/todos/:id', async (req, res) => {
  const todoId = req.params?.id;
  if (!todoId) {
    return res.status(400).json({ error: 'Missing todo id' });
  }
  const existing = await prisma.adminTodo.findUnique({ where: { id: todoId } });
  if (!existing) {
    return res.status(404).json({ error: 'Todo not found' });
  }
  await prisma.adminTodo.delete({ where: { id: existing.id } });
  res.json({ success: true });
});

export { router as staffTodosRouter };
