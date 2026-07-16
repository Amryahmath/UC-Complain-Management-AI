import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { ROLES } from '@uc/shared';
import { prisma } from '../lib/prisma.js';
import { ApiError, asyncHandler, validate } from '../lib/http.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

const createSchema = z.object({
  name: z.string().trim().min(2, 'Department name is required').max(60),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters')
    .max(30)
    .regex(/^[a-z0-9_]+$/, 'Use lowercase letters, numbers and underscores only'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  email: z.string().trim().toLowerCase().email('Enter a valid email').optional().or(z.literal('')),
  description: z.string().trim().max(300).optional().or(z.literal('')),
});

// GET /api/departments — admins get the full record; everyone else gets the
// minimum needed to populate a dropdown.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    if (req.auth.role !== ROLES.SUPER_ADMIN) {
      const items = await prisma.department.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, name: true },
      });
      return res.json({ items });
    }

    const items = await prisma.department.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        description: true,
        isActive: true,
        createdAt: true,
        _count: { select: { workers: true, complaints: true } },
      },
    });
    res.json({ items });
  }),
);

router.use(requireRole(ROLES.SUPER_ADMIN));

// POST /api/departments — departments never self-register.
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = validate(createSchema, req.body);

    const clash = await prisma.department.findFirst({
      where: { OR: [{ username: data.username }, { name: data.name }] },
    });
    if (clash) {
      throw ApiError.conflict(
        clash.username === data.username
          ? 'That username is already taken'
          : 'A department with that name already exists',
      );
    }

    const department = await prisma.department.create({
      data: {
        name: data.name,
        username: data.username,
        email: data.email || null,
        description: data.description || null,
        passwordHash: await bcrypt.hash(data.password, 12),
      },
      select: { id: true, name: true, username: true, email: true, description: true, isActive: true, createdAt: true },
    });

    res.status(201).json({ department });
  }),
);

// PATCH /api/departments/:id
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = validate(createSchema.partial(), req.body);

    const department = await prisma.department.update({
      where: { id: req.params.id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.username && { username: data.username }),
        ...(data.email !== undefined && { email: data.email || null }),
        ...(data.description !== undefined && { description: data.description || null }),
        // Only rehash when a new password was actually supplied.
        ...(data.password && { passwordHash: await bcrypt.hash(data.password, 12) }),
      },
      select: { id: true, name: true, username: true, email: true, description: true, isActive: true },
    });

    res.json({ department });
  }),
);

// PATCH /api/departments/:id/active — deactivate without destroying history.
router.patch(
  '/:id/active',
  asyncHandler(async (req, res) => {
    const { isActive } = validate(z.object({ isActive: z.boolean() }), req.body);
    const department = await prisma.department.update({
      where: { id: req.params.id },
      data: { isActive },
      select: { id: true, name: true, isActive: true },
    });
    res.json({ department });
  }),
);

// DELETE /api/departments/:id
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const department = await prisma.department.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { complaints: true } } },
    });
    if (!department) throw ApiError.notFound('Department not found');

    // Deleting would orphan the complaint history (departmentId is SetNull), so
    // a department with a caseload must be deactivated instead.
    if (department._count.complaints > 0) {
      throw ApiError.conflict(
        `${department.name} has ${department._count.complaints} complaint(s) on record. Deactivate it instead of deleting it.`,
      );
    }

    // Workers cascade with the department.
    await prisma.department.delete({ where: { id: department.id } });
    res.json({ message: `${department.name} was deleted` });
  }),
);

export default router;
