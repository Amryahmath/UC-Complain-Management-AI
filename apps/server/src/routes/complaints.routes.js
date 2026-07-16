import { Router } from 'express';
import { z } from 'zod';
import { ROLES, COMPLAINT_STATUS, PRIORITY, CATEGORIES, NOTIFICATION_TYPE } from '@uc/shared';
import { prisma } from '../lib/prisma.js';
import { ApiError, asyncHandler, validate, paginate } from '../lib/http.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { uploadComplaintImages, publicUrl, removeFiles } from '../middleware/upload.js';
import { analyzeComplaint } from '../services/gemini.js';
import { notify, addHistory } from '../services/notifications.js';
import { sendMail, workerAssignmentEmail, complaintStatusEmail } from '../services/email.js';
import { generateReference, complaintInclude, scopeFor, canSetStatus } from '../services/complaints.js';

const router = Router();
router.use(authenticate);

const createSchema = z.object({
  title: z.string().trim().min(5, 'Give your complaint a short title').max(120),
  description: z.string().trim().min(20, 'Describe the problem in at least 20 characters').max(2000),
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: 'Choose a category' }) }),
  location: z.string().trim().min(3, 'Where is the problem?').max(200),
  contactNumber: z.string().trim().max(20).optional().or(z.literal('')),
});

// POST /api/complaints — citizens file a complaint, with optional photos.
router.post(
  '/',
  requireRole(ROLES.CITIZEN),
  uploadComplaintImages,
  asyncHandler(async (req, res) => {
    let data;
    try {
      data = validate(createSchema, req.body);
    } catch (err) {
      // Files already landed on disk before validation ran; don't leave them behind.
      await removeFiles(req.files);
      throw err;
    }

    const departments = await prisma.department.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
    });

    const images = (req.files || []).map((file) => ({
      url: publicUrl(file.filename),
      filename: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      path: file.path,
    }));

    // Triage before the write so department, priority and analysis land together.
    const analysis = await analyzeComplaint(data, departments, images);

    // Retry covers the reference collision two simultaneous submissions can cause.
    let complaint;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        complaint = await prisma.complaint.create({
          data: {
            reference: await generateReference(),
            title: data.title,
            description: data.description,
            category: data.category,
            location: data.location,
            contactNumber: data.contactNumber || null,
            citizenId: req.auth.id,
            departmentId: analysis.departmentId,
            priority: analysis.priority,
            status: COMPLAINT_STATUS.SUBMITTED,
            images: {
              create: images.map(({ path, ...image }) => image),
            },
            aiAnalysis: {
              create: {
                priority: analysis.priority,
                reason: analysis.reason,
                confidence: analysis.confidence,
                model: analysis.model,
                raw: analysis.raw ?? undefined,
                suggestedDepartmentId: analysis.departmentId,
              },
            },
            history: {
              create: {
                status: COMPLAINT_STATUS.SUBMITTED,
                actor: req.auth.name,
                comment: analysis.departmentId
                  ? `Submitted and routed to ${analysis.department}. ${analysis.reason}`
                  : 'Submitted. Awaiting manual routing.',
              },
            },
          },
          include: complaintInclude,
        });
        break;
      } catch (err) {
        if (err.code === 'P2002' && attempt < 2) continue;
        await removeFiles(req.files);
        throw err;
      }
    }

    await notify({
      userId: req.auth.id,
      type: NOTIFICATION_TYPE.COMPLAINT_SUBMITTED,
      title: 'Complaint submitted',
      message: `${complaint.reference} has been received${analysis.department ? ` and sent to ${analysis.department}` : ''}.`,
      link: `/complaints/${complaint.id}`,
    });

    if (complaint.departmentId) {
      await notify({
        departmentId: complaint.departmentId,
        type: NOTIFICATION_TYPE.COMPLAINT_SUBMITTED,
        title: `New ${complaint.priority.toLowerCase()} priority complaint`,
        message: `${complaint.reference}: ${complaint.title}`,
        link: `/department/complaints/${complaint.id}`,
      });
    }

    res.status(201).json({ complaint });
  }),
);

// GET /api/complaints — role-scoped list with search, filters and pagination.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, take } = paginate(req.query);
    const { status, priority, category, departmentId, search, sort } = req.query;

    const where = {
      ...scopeFor(req.auth),
      ...(status && { status }),
      ...(priority && { priority }),
      ...(category && { category }),
      // Only an admin may filter across departments; the scope already pins the others.
      ...(departmentId && req.auth.role === ROLES.SUPER_ADMIN && { departmentId }),
      ...(search && {
        OR: [
          { reference: { contains: search, mode: 'insensitive' } },
          { title: { contains: search, mode: 'insensitive' } },
          { location: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const orderBy =
      sort === 'oldest'
        ? { createdAt: 'asc' }
        : sort === 'priority'
          ? // Enum order is LOW→CRITICAL, so descending puts CRITICAL first.
            [{ priority: 'desc' }, { createdAt: 'desc' }]
          : { createdAt: 'desc' };

    const [items, total] = await Promise.all([
      prisma.complaint.findMany({
        where,
        orderBy,
        skip,
        take,
        include: {
          citizen: { select: { id: true, name: true } },
          department: { select: { id: true, name: true } },
          worker: { select: { id: true, name: true } },
          images: { select: { url: true }, take: 1 },
          _count: { select: { images: true } },
        },
      }),
      prisma.complaint.count({ where }),
    ]);

    res.json({ items, total, page, limit, pages: Math.ceil(total / limit) });
  }),
);

// GET /api/complaints/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const complaint = await prisma.complaint.findFirst({
      where: { id: req.params.id, ...scopeFor(req.auth) },
      include: complaintInclude,
    });
    // Scope is part of the lookup, so another citizen's complaint reads as
    // missing rather than forbidden — no probing for valid ids.
    if (!complaint) throw ApiError.notFound('Complaint not found');

    res.json({ complaint });
  }),
);

// PATCH /api/complaints/:id/assign — department assigns a worker.
router.patch(
  '/:id/assign',
  requireRole(ROLES.DEPARTMENT, ROLES.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const { workerId } = validate(z.object({ workerId: z.string().uuid('Choose a worker') }), req.body);

    const complaint = await prisma.complaint.findFirst({
      where: { id: req.params.id, ...scopeFor(req.auth) },
      include: { citizen: { select: { id: true, name: true, email: true } } },
    });
    if (!complaint) throw ApiError.notFound('Complaint not found');
    if (!complaint.departmentId) throw ApiError.badRequest('Assign this complaint to a department first');

    // The worker must belong to the complaint's department, not merely exist.
    const worker = await prisma.worker.findFirst({
      where: { id: workerId, departmentId: complaint.departmentId, isActive: true },
    });
    if (!worker) throw ApiError.badRequest('That worker is not in this department');

    const department = await prisma.department.findUnique({ where: { id: complaint.departmentId } });

    const updated = await prisma.$transaction(async (tx) => {
      // History is written first so the returned complaint already includes this
      // entry — otherwise the timeline the client renders is one step stale.
      await addHistory(tx, {
        complaintId: complaint.id,
        status: COMPLAINT_STATUS.ASSIGNED,
        actor: req.auth.name,
        comment: `Assigned to ${worker.name}${worker.position ? ` (${worker.position})` : ''}.`,
      });
      return tx.complaint.update({
        where: { id: complaint.id },
        data: { workerId: worker.id, status: COMPLAINT_STATUS.ASSIGNED },
        include: complaintInclude,
      });
    });

    // Email and notifications happen after the transaction commits: a mail
    // failure must not undo the assignment.
    const mail = workerAssignmentEmail(updated, worker, department);
    await sendMail({ to: worker.email, ...mail });

    await notify({
      userId: complaint.citizenId,
      type: NOTIFICATION_TYPE.COMPLAINT_ASSIGNED,
      title: 'Your complaint was assigned',
      message: `${complaint.reference} is now with ${worker.name} from ${department.name}.`,
      link: `/complaints/${complaint.id}`,
    });

    res.json({ complaint: updated });
  }),
);

// PATCH /api/complaints/:id/status
router.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const data = validate(
      z.object({
        status: z.enum(Object.values(COMPLAINT_STATUS)),
        note: z.string().trim().max(500).optional().or(z.literal('')),
      }),
      req.body,
    );

    if (!canSetStatus(req.auth.role, data.status)) {
      throw ApiError.forbidden(`You cannot set a complaint to ${data.status}`);
    }

    const complaint = await prisma.complaint.findFirst({
      where: { id: req.params.id, ...scopeFor(req.auth) },
      include: { citizen: { select: { id: true, name: true, email: true } } },
    });
    if (!complaint) throw ApiError.notFound('Complaint not found');

    // Citizens may only close what the crew has already resolved.
    if (req.auth.role === ROLES.CITIZEN && complaint.status !== COMPLAINT_STATUS.RESOLVED) {
      throw ApiError.badRequest('You can close a complaint once it has been resolved');
    }

    const isDone = data.status === COMPLAINT_STATUS.RESOLVED;

    const updated = await prisma.$transaction(async (tx) => {
      // History first, so the returned complaint carries this timeline entry.
      await addHistory(tx, {
        complaintId: complaint.id,
        status: data.status,
        actor: req.auth.name,
        comment: data.note || null,
        userId: req.auth.role === ROLES.DEPARTMENT ? null : req.auth.id,
      });
      return tx.complaint.update({
        where: { id: complaint.id },
        data: {
          status: data.status,
          ...(isDone && { resolvedAt: new Date(), resolutionNote: data.note || null }),
        },
        include: complaintInclude,
      });
    });

    if (req.auth.role !== ROLES.CITIZEN) {
      await notify({
        userId: complaint.citizenId,
        type: isDone ? NOTIFICATION_TYPE.COMPLAINT_COMPLETED : NOTIFICATION_TYPE.COMPLAINT_UPDATED,
        title: `Complaint ${data.status.toLowerCase().replace('_', ' ')}`,
        message: `${complaint.reference}: ${complaint.title}`,
        link: `/complaints/${complaint.id}`,
      });

      // Email only for the outcomes a citizen actually waits on.
      if (isDone || data.status === COMPLAINT_STATUS.REJECTED) {
        const mail = complaintStatusEmail({ ...complaint, ...updated }, data.status);
        await sendMail({ to: complaint.citizen.email, ...mail });
      }
    }

    res.json({ complaint: updated });
  }),
);

// PATCH /api/complaints/:id/route — override the AI's department or priority.
router.patch(
  '/:id/route',
  requireRole(ROLES.DEPARTMENT, ROLES.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const data = validate(
      z.object({
        departmentId: z.string().uuid().optional(),
        priority: z.enum(Object.values(PRIORITY)).optional(),
        note: z.string().trim().max(500).optional().or(z.literal('')),
      }),
      req.body,
    );
    if (!data.departmentId && !data.priority) {
      throw ApiError.badRequest('Choose a department or a priority to change');
    }

    const complaint = await prisma.complaint.findFirst({
      where: { id: req.params.id, ...scopeFor(req.auth) },
    });
    if (!complaint) throw ApiError.notFound('Complaint not found');

    const parts = [];
    if (data.departmentId && data.departmentId !== complaint.departmentId) {
      const department = await prisma.department.findUnique({ where: { id: data.departmentId } });
      if (!department) throw ApiError.badRequest('That department does not exist');
      parts.push(`department changed to ${department.name}`);
    }
    if (data.priority && data.priority !== complaint.priority) {
      parts.push(`priority changed to ${data.priority}`);
    }

    const movingDepartment = data.departmentId && data.departmentId !== complaint.departmentId;

    const updated = await prisma.$transaction(async (tx) => {
      // Record that a human overrode the AI, so the analytics can measure it.
      await tx.aIAnalysis.updateMany({
        where: { complaintId: complaint.id },
        data: { overridden: true },
      });

      // History first, so the returned complaint carries this timeline entry.
      await addHistory(tx, {
        complaintId: complaint.id,
        actor: req.auth.name,
        comment: `${parts.join(' and ') || 'Routing reviewed'}${data.note ? `. ${data.note}` : ''}`,
      });

      return tx.complaint.update({
        where: { id: complaint.id },
        data: {
          ...(data.departmentId && { departmentId: data.departmentId }),
          ...(data.priority && { priority: data.priority }),
          // A worker belongs to the old department, so re-routing must drop them.
          ...(movingDepartment && { workerId: null, status: COMPLAINT_STATUS.SUBMITTED }),
        },
        include: complaintInclude,
      });
    });

    res.json({ complaint: updated });
  }),
);

// POST /api/complaints/:id/comments — a timeline note without a status change.
router.post(
  '/:id/comments',
  asyncHandler(async (req, res) => {
    const { comment } = validate(
      z.object({ comment: z.string().trim().min(1, 'Write a comment').max(500) }),
      req.body,
    );

    const complaint = await prisma.complaint.findFirst({
      where: { id: req.params.id, ...scopeFor(req.auth) },
      select: { id: true, reference: true, citizenId: true, departmentId: true },
    });
    if (!complaint) throw ApiError.notFound('Complaint not found');

    const entry = await addHistory(null, {
      complaintId: complaint.id,
      actor: req.auth.name,
      comment,
      userId: req.auth.role === ROLES.DEPARTMENT ? null : req.auth.id,
    });

    // Tell the other side of the conversation, never the author.
    if (req.auth.role === ROLES.CITIZEN && complaint.departmentId) {
      await notify({
        departmentId: complaint.departmentId,
        type: NOTIFICATION_TYPE.COMPLAINT_UPDATED,
        title: 'New comment from a citizen',
        message: `${complaint.reference}: ${comment.slice(0, 80)}`,
        link: `/department/complaints/${complaint.id}`,
      });
    } else if (req.auth.role !== ROLES.CITIZEN) {
      await notify({
        userId: complaint.citizenId,
        type: NOTIFICATION_TYPE.COMPLAINT_UPDATED,
        title: 'New update on your complaint',
        message: `${complaint.reference}: ${comment.slice(0, 80)}`,
        link: `/complaints/${complaint.id}`,
      });
    }

    res.status(201).json({ entry });
  }),
);

export default router;
