import { Router } from 'express';
import { ROLES, COMPLAINT_STATUS, PRIORITY } from '@uc/shared';
import { prisma } from '../lib/prisma.js';
import { asyncHandler } from '../lib/http.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { scopeFor } from '../services/complaints.js';

const router = Router();
router.use(authenticate);

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const monthsAgo = (n) => {
  const d = new Date();
  d.setMonth(d.getMonth() - n, 1);
  d.setHours(0, 0, 0, 0);
  return d;
};

/** Counts complaints per enum value in one grouped query rather than N counts. */
async function countBy(field, where) {
  const rows = await prisma.complaint.groupBy({ by: [field], where, _count: { _all: true } });
  return Object.fromEntries(rows.map((row) => [row[field], row._count._all]));
}

// GET /api/dashboard — cards for whichever role is asking.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const where = scopeFor(req.auth);

    const [byStatus, byPriority, total, today, thisMonth] = await Promise.all([
      countBy('status', where),
      countBy('priority', where),
      prisma.complaint.count({ where }),
      prisma.complaint.count({ where: { ...where, createdAt: { gte: startOfToday() } } }),
      prisma.complaint.count({ where: { ...where, createdAt: { gte: monthsAgo(0) } } }),
    ]);

    const cards = {
      total,
      today,
      thisMonth,
      submitted: byStatus[COMPLAINT_STATUS.SUBMITTED] || 0,
      assigned: byStatus[COMPLAINT_STATUS.ASSIGNED] || 0,
      inProgress: byStatus[COMPLAINT_STATUS.IN_PROGRESS] || 0,
      resolved: byStatus[COMPLAINT_STATUS.RESOLVED] || 0,
      closed: byStatus[COMPLAINT_STATUS.CLOSED] || 0,
      rejected: byStatus[COMPLAINT_STATUS.REJECTED] || 0,
      // "Pending" is anything not yet finished — what a citizen means by open.
      pending:
        (byStatus[COMPLAINT_STATUS.SUBMITTED] || 0) +
        (byStatus[COMPLAINT_STATUS.ASSIGNED] || 0) +
        (byStatus[COMPLAINT_STATUS.IN_PROGRESS] || 0),
      low: byPriority[PRIORITY.LOW] || 0,
      medium: byPriority[PRIORITY.MEDIUM] || 0,
      high: byPriority[PRIORITY.HIGH] || 0,
      critical: byPriority[PRIORITY.CRITICAL] || 0,
    };

    // Role-specific extras.
    if (req.auth.role === ROLES.SUPER_ADMIN) {
      const [citizens, departments, workers] = await Promise.all([
        prisma.user.count({ where: { role: ROLES.CITIZEN } }),
        prisma.department.count(),
        prisma.worker.count(),
      ]);
      Object.assign(cards, { citizens, departments, workers });
    }

    if (req.auth.role === ROLES.DEPARTMENT) {
      cards.workers = await prisma.worker.count({
        where: { departmentId: req.auth.departmentId, isActive: true },
      });
    }

    const recent = await prisma.complaint.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: {
        id: true,
        reference: true,
        title: true,
        status: true,
        priority: true,
        createdAt: true,
        citizen: { select: { name: true } },
        department: { select: { name: true } },
      },
    });

    res.json({ cards, recent });
  }),
);

// GET /api/dashboard/analytics — chart data.
router.get(
  '/analytics',
  requireRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT),
  asyncHandler(async (req, res) => {
    const where = scopeFor(req.auth);

    const [statusRows, priorityRows, categoryRows, departments, monthly, ai] = await Promise.all([
      prisma.complaint.groupBy({ by: ['status'], where, _count: { _all: true } }),
      prisma.complaint.groupBy({ by: ['priority'], where, _count: { _all: true } }),
      prisma.complaint.groupBy({ by: ['category'], where, _count: { _all: true } }),
      req.auth.role === ROLES.SUPER_ADMIN
        ? prisma.department.findMany({
            select: { id: true, name: true, _count: { select: { complaints: true } } },
            orderBy: { name: 'asc' },
          })
        : Promise.resolve([]),
      prisma.complaint.findMany({
        where: { ...where, createdAt: { gte: monthsAgo(11) } },
        select: { createdAt: true, status: true },
      }),
      prisma.aIAnalysis.findMany({
        where: req.auth.role === ROLES.DEPARTMENT ? { complaint: where } : {},
        select: { confidence: true, overridden: true, model: true, priority: true },
      }),
    ]);

    // Bucket the last 12 months in JS: Prisma has no portable date_trunc groupBy,
    // and 12 months of rows for one council is a small set.
    const buckets = new Map();
    for (let i = 11; i >= 0; i--) {
      const d = monthsAgo(i);
      buckets.set(`${d.getFullYear()}-${d.getMonth()}`, {
        month: d.toLocaleDateString('en-GB', { month: 'short' }),
        year: d.getFullYear(),
        total: 0,
        resolved: 0,
      });
    }
    for (const row of monthly) {
      const key = `${row.createdAt.getFullYear()}-${row.createdAt.getMonth()}`;
      const bucket = buckets.get(key);
      if (!bucket) continue;
      bucket.total += 1;
      if (row.status === COMPLAINT_STATUS.RESOLVED || row.status === COMPLAINT_STATUS.CLOSED) {
        bucket.resolved += 1;
      }
    }

    const analysed = ai.length;
    const overridden = ai.filter((a) => a.overridden).length;
    const avgConfidence = analysed
      ? Number((ai.reduce((sum, a) => sum + a.confidence, 0) / analysed).toFixed(2))
      : 0;

    res.json({
      byStatus: statusRows.map((r) => ({ name: r.status, value: r._count._all })),
      byPriority: priorityRows.map((r) => ({ name: r.priority, value: r._count._all })),
      byCategory: categoryRows.map((r) => ({ name: r.category, value: r._count._all })),
      byDepartment: departments.map((d) => ({ name: d.name, value: d._count.complaints })),
      monthly: [...buckets.values()],
      ai: {
        analysed,
        overridden,
        // How often the department accepted the AI's routing as-is.
        acceptanceRate: analysed ? Math.round(((analysed - overridden) / analysed) * 100) : 0,
        avgConfidence,
      },
    });
  }),
);

const CSV_COLUMNS = [
  ['Reference', (c) => c.reference],
  ['Title', (c) => c.title],
  ['Category', (c) => c.category],
  ['Status', (c) => c.status],
  ['Priority', (c) => c.priority],
  ['Location', (c) => c.location],
  ['Citizen', (c) => c.citizen?.name],
  ['Department', (c) => c.department?.name],
  ['Worker', (c) => c.worker?.name],
  ['Submitted', (c) => c.createdAt.toISOString()],
  ['Resolved', (c) => c.resolvedAt?.toISOString()],
];

/** RFC 4180 escaping — a description with a comma or quote must not shift columns. */
function csvCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

// GET /api/dashboard/export — CSV of the caller's visible complaints.
router.get(
  '/export',
  requireRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT),
  asyncHandler(async (req, res) => {
    const { status, priority, departmentId } = req.query;

    const complaints = await prisma.complaint.findMany({
      where: {
        ...scopeFor(req.auth),
        ...(status && { status }),
        ...(priority && { priority }),
        ...(departmentId && req.auth.role === ROLES.SUPER_ADMIN && { departmentId }),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        citizen: { select: { name: true } },
        department: { select: { name: true } },
        worker: { select: { name: true } },
      },
    });

    const rows = [
      CSV_COLUMNS.map(([header]) => header).join(','),
      ...complaints.map((c) => CSV_COLUMNS.map(([, get]) => csvCell(get(c))).join(',')),
    ];

    const filename = `uc-kinniya-complaints-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    // BOM so Excel opens UTF-8 names correctly.
    res.send('﻿' + rows.join('\r\n'));
  }),
);

export default router;
