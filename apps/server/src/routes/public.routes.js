import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { asyncHandler } from '../lib/http.js';

const router = Router();

// Everything here is unauthenticated and read-only — it feeds the landing page.

// GET /api/public/gallery
router.get(
  '/gallery',
  asyncHandler(async (req, res) => {
    const items = await prisma.gallery.findMany({
      where: { isVisible: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      select: { id: true, title: true, category: true, url: true },
    });
    res.json({ items });
  }),
);

// GET /api/public/reviews
router.get(
  '/reviews',
  asyncHandler(async (req, res) => {
    const items = await prisma.review.findMany({
      where: { isVisible: true },
      orderBy: { createdAt: 'desc' },
      take: 12,
      select: { id: true, name: true, message: true, rating: true, createdAt: true },
    });
    res.json({ items });
  }),
);

// GET /api/public/ledger — the public record shown on the landing page.
//
// Deliberately carries no free text. Titles, descriptions and locations are
// written by citizens and routinely identify a household ("leak at 42 Lane 3"),
// so publishing them would leak private information. Category, department and
// status describe how the council is performing without exposing anyone.
router.get(
  '/ledger',
  asyncHandler(async (req, res) => {
    const rows = await prisma.complaint.findMany({
      orderBy: { createdAt: 'desc' },
      take: 12,
      select: {
        reference: true,
        category: true,
        status: true,
        createdAt: true,
        resolvedAt: true,
        department: { select: { name: true } },
      },
    });

    const items = rows.map((row) => ({
      reference: row.reference,
      category: row.category,
      department: row.department?.name ?? null,
      status: row.status,
      // Whole days from filing to resolution; null while still open.
      days: row.resolvedAt
        ? Math.max(0, Math.round((row.resolvedAt - row.createdAt) / 86400000))
        : null,
      openedAt: row.createdAt,
    }));

    res.json({ items });
  }),
);

// GET /api/public/stats — counters shown on the landing page.
router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const [resolved, total, departments] = await Promise.all([
      prisma.complaint.count({ where: { status: { in: ['RESOLVED', 'CLOSED'] } } }),
      prisma.complaint.count(),
      prisma.department.count({ where: { isActive: true } }),
    ]);

    // Satisfaction is derived from resolution rate until a rating survey exists.
    const satisfaction = total > 0 ? Math.round((resolved / total) * 100) : 0;

    res.json({ resolved, total, departments, satisfaction });
  }),
);

// GET /api/public/settings — public contact details only.
router.get(
  '/settings',
  asyncHandler(async (req, res) => {
    const rows = await prisma.setting.findMany({ where: { key: { startsWith: 'site.' } } });
    res.json({ settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
  }),
);

export default router;
