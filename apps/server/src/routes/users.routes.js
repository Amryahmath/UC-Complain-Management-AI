import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '@uc/shared';
import { prisma } from '../lib/prisma.js';
import { ApiError, asyncHandler, validate, paginate } from '../lib/http.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireRole(ROLES.SUPER_ADMIN));

// GET /api/users
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, take } = paginate(req.query);
    const { search, role } = req.query;

    const where = {
      ...(role && { role }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        // Never select passwordHash or the reset token.
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          role: true,
          isActive: true,
          createdAt: true,
          _count: { select: { complaints: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ items, total, page, pages: Math.ceil(total / limit) });
  }),
);

// PATCH /api/users/:id/active — deactivate rather than delete, so complaint
// history keeps its author.
router.patch(
  '/:id/active',
  asyncHandler(async (req, res) => {
    const { isActive } = validate(z.object({ isActive: z.boolean() }), req.body);

    // Locking yourself out of the only admin account is unrecoverable from the UI.
    if (req.params.id === req.auth.id) {
      throw ApiError.badRequest('You cannot deactivate your own account');
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive },
      select: { id: true, name: true, email: true, isActive: true },
    });

    res.json({ user });
  }),
);

export default router;
