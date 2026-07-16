import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '@uc/shared';
import { prisma } from '../lib/prisma.js';
import { asyncHandler, validate } from '../lib/http.js';
import { authenticate, requireRole } from '../middleware/auth.js';

/**
 * Site content the Super Admin curates: reviews, gallery and settings.
 * Public reads live in public.routes.js; everything here is authenticated.
 */
const reviews = Router();
reviews.use(authenticate);

const reviewSchema = z.object({
  message: z.string().trim().min(10, 'Tell us a little more').max(500),
  rating: z.number().int().min(1).max(5),
});

// POST /api/reviews — a citizen leaves feedback.
reviews.post(
  '/',
  requireRole(ROLES.CITIZEN),
  asyncHandler(async (req, res) => {
    const data = validate(reviewSchema, req.body);

    const review = await prisma.review.create({
      data: {
        name: req.auth.name,
        message: data.message,
        rating: data.rating,
        userId: req.auth.id,
        // Held back until an admin publishes it, so the landing page cannot be
        // defaced by anyone with an account.
        isVisible: false,
      },
    });

    res.status(201).json({ review, message: 'Thank you — your review will appear once approved.' });
  }),
);

// GET /api/reviews — admin moderation queue.
reviews.get(
  '/',
  requireRole(ROLES.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const items = await prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, email: true } } },
    });
    res.json({ items });
  }),
);

// PATCH /api/reviews/:id — publish or hide.
reviews.patch(
  '/:id',
  requireRole(ROLES.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const { isVisible } = validate(z.object({ isVisible: z.boolean() }), req.body);
    const review = await prisma.review.update({
      where: { id: req.params.id },
      data: { isVisible },
    });
    res.json({ review });
  }),
);

reviews.delete(
  '/:id',
  requireRole(ROLES.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    await prisma.review.delete({ where: { id: req.params.id } });
    res.json({ message: 'Review deleted' });
  }),
);

const gallery = Router();
gallery.use(authenticate, requireRole(ROLES.SUPER_ADMIN));

const gallerySchema = z.object({
  title: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(40),
  url: z.string().trim().min(1, 'An image URL is required').max(500),
  sortOrder: z.number().int().min(0).optional(),
  isVisible: z.boolean().optional(),
});

gallery.get(
  '/',
  asyncHandler(async (req, res) => {
    const items = await prisma.gallery.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }] });
    res.json({ items });
  }),
);

gallery.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = validate(gallerySchema, req.body);
    const item = await prisma.gallery.create({ data });
    res.status(201).json({ item });
  }),
);

gallery.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = validate(gallerySchema.partial(), req.body);
    const item = await prisma.gallery.update({ where: { id: req.params.id }, data });
    res.json({ item });
  }),
);

gallery.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await prisma.gallery.delete({ where: { id: req.params.id } });
    res.json({ message: 'Image removed' });
  }),
);

const settings = Router();
settings.use(authenticate, requireRole(ROLES.SUPER_ADMIN));

settings.get(
  '/',
  asyncHandler(async (req, res) => {
    const rows = await prisma.setting.findMany({ orderBy: { key: 'asc' } });
    res.json({ settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
  }),
);

// PUT /api/settings — upsert a flat key/value map.
settings.put(
  '/',
  asyncHandler(async (req, res) => {
    const data = validate(z.record(z.string().max(500)), req.body);

    await prisma.$transaction(
      Object.entries(data).map(([key, value]) =>
        prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } }),
      ),
    );

    res.json({ message: 'Settings saved' });
  }),
);

export { reviews as reviewRoutes, gallery as galleryRoutes, settings as settingsRoutes };
