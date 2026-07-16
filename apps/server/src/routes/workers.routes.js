import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '@uc/shared';
import { prisma } from '../lib/prisma.js';
import { ApiError, asyncHandler, validate } from '../lib/http.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireRole(ROLES.DEPARTMENT, ROLES.SUPER_ADMIN));

const workerSchema = z.object({
  name: z.string().trim().min(2, 'Worker name is required').max(80),
  email: z.string().trim().toLowerCase().email('A valid email is required — assignments are emailed here'),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  position: z.string().trim().max(60).optional().or(z.literal('')),
});

/** A department is pinned to its own workers; an admin may target any department. */
function departmentScope(req, bodyDepartmentId) {
  if (req.auth.role === ROLES.DEPARTMENT) return req.auth.departmentId;
  const id = bodyDepartmentId || req.query.departmentId;
  if (!id) throw ApiError.badRequest('departmentId is required');
  return id;
}

// GET /api/workers
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const where =
      req.auth.role === ROLES.DEPARTMENT
        ? { departmentId: req.auth.departmentId }
        : req.query.departmentId
          ? { departmentId: req.query.departmentId }
          : {};

    const items = await prisma.worker.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        department: { select: { id: true, name: true } },
        // Open workload, so a department can see who is already busy.
        _count: { select: { complaints: { where: { status: { in: ['ASSIGNED', 'IN_PROGRESS'] } } } } },
      },
    });

    res.json({ items });
  }),
);

// POST /api/workers
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = validate(workerSchema, req.body);
    const departmentId = departmentScope(req, req.body.departmentId);

    const department = await prisma.department.findUnique({ where: { id: departmentId } });
    if (!department) throw ApiError.badRequest('That department does not exist');

    const existing = await prisma.worker.findFirst({ where: { departmentId, email: data.email } });
    if (existing) throw ApiError.conflict('A worker with that email already exists in this department');

    const worker = await prisma.worker.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        position: data.position || null,
        departmentId,
      },
      include: { department: { select: { id: true, name: true } } },
    });

    res.status(201).json({ worker });
  }),
);

// PATCH /api/workers/:id
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = validate(workerSchema.partial(), req.body);

    // Scoped lookup stops a department editing another department's worker.
    const existing = await prisma.worker.findFirst({
      where: {
        id: req.params.id,
        ...(req.auth.role === ROLES.DEPARTMENT && { departmentId: req.auth.departmentId }),
      },
    });
    if (!existing) throw ApiError.notFound('Worker not found');

    const worker = await prisma.worker.update({
      where: { id: existing.id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.email && { email: data.email }),
        ...(data.phone !== undefined && { phone: data.phone || null }),
        ...(data.position !== undefined && { position: data.position || null }),
      },
      include: { department: { select: { id: true, name: true } } },
    });

    res.json({ worker });
  }),
);

// DELETE /api/workers/:id
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const worker = await prisma.worker.findFirst({
      where: {
        id: req.params.id,
        ...(req.auth.role === ROLES.DEPARTMENT && { departmentId: req.auth.departmentId }),
      },
      include: {
        _count: { select: { complaints: { where: { status: { in: ['ASSIGNED', 'IN_PROGRESS'] } } } } },
      },
    });
    if (!worker) throw ApiError.notFound('Worker not found');

    // Removing someone mid-job would silently unassign live work.
    if (worker._count.complaints > 0) {
      throw ApiError.conflict(
        `${worker.name} has ${worker._count.complaints} open complaint(s). Reassign them first.`,
      );
    }

    await prisma.worker.delete({ where: { id: worker.id } });
    res.json({ message: `${worker.name} was removed` });
  }),
);

export default router;
