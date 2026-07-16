import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { ROLES } from '@uc/shared';
import { prisma } from '../lib/prisma.js';
import { ApiError, asyncHandler, validate } from '../lib/http.js';
import { signToken, createResetToken, hashResetToken } from '../lib/tokens.js';
import { authenticate } from '../middleware/auth.js';
import { sendMail, passwordResetEmail } from '../services/email.js';

const router = Router();

// Credential endpoints get a tighter budget than the global API limiter.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in 15 minutes.' },
});

const password = z.string().min(8, 'Password must be at least 8 characters');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  address: z.string().trim().max(200).optional().or(z.literal('')),
  password,
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  address: user.address,
  role: user.role,
  avatarUrl: user.avatarUrl,
  createdAt: user.createdAt,
});

// POST /api/auth/register — citizens only. Admin is seeded; departments are created by admin.
router.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = validate(registerSchema, req.body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw ApiError.conflict('An account with that email already exists');

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        address: data.address || null,
        passwordHash: await bcrypt.hash(data.password, 12),
        role: ROLES.CITIZEN,
      },
    });

    res.status(201).json({
      token: signToken({ id: user.id, role: user.role, name: user.name }),
      user: publicUser(user),
    });
  }),
);

// POST /api/auth/login — super admin and citizens.
router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = validate(loginSchema, req.body);

    const user = await prisma.user.findUnique({ where: { email: data.email } });
    // Same message either way so the response cannot enumerate accounts.
    if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) {
      throw ApiError.unauthorized('Incorrect email or password');
    }
    if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');

    res.json({
      token: signToken({ id: user.id, role: user.role, name: user.name }),
      user: publicUser(user),
    });
  }),
);

// POST /api/auth/department/login — departments sign in with a username.
router.post(
  '/department/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = validate(
      z.object({
        username: z.string().trim().min(1, 'Username is required'),
        password: z.string().min(1, 'Password is required'),
      }),
      req.body,
    );

    const department = await prisma.department.findUnique({ where: { username: data.username } });
    if (!department || !(await bcrypt.compare(data.password, department.passwordHash))) {
      throw ApiError.unauthorized('Incorrect username or password');
    }
    if (!department.isActive) throw ApiError.forbidden('This department account has been deactivated');

    res.json({
      token: signToken({ id: department.id, role: ROLES.DEPARTMENT, name: department.name }),
      user: {
        id: department.id,
        name: department.name,
        username: department.username,
        email: department.email,
        role: ROLES.DEPARTMENT,
      },
    });
  }),
);

// POST /api/auth/forgot-password
router.post(
  '/forgot-password',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email } = validate(z.object({ email: z.string().trim().toLowerCase().email() }), req.body);
    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      const { token, hash } = createResetToken();
      await prisma.user.update({
        where: { id: user.id },
        data: { resetTokenHash: hash, resetExpiresAt: new Date(Date.now() + 60 * 60 * 1000) },
      });
      const mail = passwordResetEmail(user, token);
      await sendMail({ to: user.email, ...mail });
    }

    // Always the same response: revealing which emails exist would leak accounts.
    res.json({ message: 'If an account exists for that email, a reset link is on its way.' });
  }),
);

// POST /api/auth/reset-password
router.post(
  '/reset-password',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = validate(z.object({ token: z.string().min(1), password }), req.body);

    const user = await prisma.user.findFirst({
      where: {
        resetTokenHash: hashResetToken(data.token),
        resetExpiresAt: { gt: new Date() },
      },
    });
    if (!user) throw ApiError.badRequest('This reset link is invalid or has expired');

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(data.password, 12),
        resetTokenHash: null,
        resetExpiresAt: null,
      },
    });

    res.json({ message: 'Password updated. You can now sign in.' });
  }),
);

// GET /api/auth/me
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.auth.role === ROLES.DEPARTMENT) {
      const department = await prisma.department.findUnique({
        where: { id: req.auth.id },
        select: { id: true, name: true, username: true, email: true, description: true },
      });
      return res.json({ user: { ...department, role: ROLES.DEPARTMENT } });
    }

    const user = await prisma.user.findUnique({ where: { id: req.auth.id } });
    if (!user) throw ApiError.notFound('Account not found');
    res.json({ user: publicUser(user) });
  }),
);

// PATCH /api/auth/profile — citizens and admins edit their own details.
router.patch(
  '/profile',
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.auth.role === ROLES.DEPARTMENT) {
      throw ApiError.forbidden('Department details are managed by the Super Admin');
    }

    const data = validate(
      z.object({
        name: z.string().trim().min(2).max(80).optional(),
        phone: z.string().trim().max(20).optional().or(z.literal('')),
        address: z.string().trim().max(200).optional().or(z.literal('')),
      }),
      req.body,
    );

    const user = await prisma.user.update({
      where: { id: req.auth.id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.phone !== undefined && { phone: data.phone || null }),
        ...(data.address !== undefined && { address: data.address || null }),
      },
    });

    res.json({ user: publicUser(user) });
  }),
);

// POST /api/auth/change-password
router.post(
  '/change-password',
  authenticate,
  asyncHandler(async (req, res) => {
    const data = validate(
      z.object({ currentPassword: z.string().min(1), newPassword: password }),
      req.body,
    );

    const isDepartment = req.auth.role === ROLES.DEPARTMENT;
    const account = isDepartment
      ? await prisma.department.findUnique({ where: { id: req.auth.id } })
      : await prisma.user.findUnique({ where: { id: req.auth.id } });

    if (!account || !(await bcrypt.compare(data.currentPassword, account.passwordHash))) {
      throw ApiError.badRequest('Your current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(data.newPassword, 12);
    if (isDepartment) {
      await prisma.department.update({ where: { id: account.id }, data: { passwordHash } });
    } else {
      await prisma.user.update({ where: { id: account.id }, data: { passwordHash } });
    }

    res.json({ message: 'Password updated' });
  }),
);

export default router;
