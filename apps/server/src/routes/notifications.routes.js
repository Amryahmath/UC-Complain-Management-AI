import { Router } from 'express';
import { ROLES } from '@uc/shared';
import { prisma } from '../lib/prisma.js';
import { asyncHandler, paginate } from '../lib/http.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

/** Departments read department-addressed rows; everyone else reads their own. */
const audienceFor = (auth) =>
  auth.role === ROLES.DEPARTMENT ? { departmentId: auth.departmentId } : { userId: auth.id };

// GET /api/notifications
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, take } = paginate(req.query, 15);
    const where = audienceFor(req.auth);

    const [items, total, unread] = await Promise.all([
      prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { ...where, isRead: false } }),
    ]);

    res.json({ items, total, unread, page, pages: Math.ceil(total / limit) });
  }),
);

// PATCH /api/notifications/:id/read
router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    // Scoped updateMany rather than update-by-id: a caller cannot mark someone
    // else's notification as read.
    await prisma.notification.updateMany({
      where: { id: req.params.id, ...audienceFor(req.auth) },
      data: { isRead: true },
    });
    res.json({ message: 'Marked as read' });
  }),
);

// PATCH /api/notifications/read-all
router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    const { count } = await prisma.notification.updateMany({
      where: { ...audienceFor(req.auth), isRead: false },
      data: { isRead: true },
    });
    res.json({ message: `${count} notification(s) marked as read` });
  }),
);

export default router;
