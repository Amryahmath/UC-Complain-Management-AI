import { ROLES } from '@uc/shared';
import { ApiError } from '../lib/http.js';
import { prisma } from '../lib/prisma.js';
import { verifyToken } from '../lib/tokens.js';

function readToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

/**
 * Populates req.auth with { id, role, name, departmentId }. The account is
 * re-read on every request so a deactivated user loses access immediately
 * rather than at token expiry.
 */
export const authenticate = async (req, res, next) => {
  try {
    const token = readToken(req);
    if (!token) throw ApiError.unauthorized();

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      throw ApiError.unauthorized('Session expired, please sign in again');
    }

    if (payload.role === ROLES.DEPARTMENT) {
      const department = await prisma.department.findUnique({
        where: { id: payload.sub },
        select: { id: true, name: true, isActive: true },
      });
      if (!department?.isActive) throw ApiError.unauthorized('Department account is inactive');
      req.auth = {
        id: department.id,
        role: ROLES.DEPARTMENT,
        name: department.name,
        departmentId: department.id,
      };
    } else {
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, name: true, role: true, isActive: true },
      });
      if (!user?.isActive) throw ApiError.unauthorized('Account is inactive');
      req.auth = { id: user.id, role: user.role, name: user.name, departmentId: null };
    }

    next();
  } catch (err) {
    next(err);
  }
};

/** Route guard: requireRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT) */
export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.auth) return next(ApiError.unauthorized());
    if (!roles.includes(req.auth.role)) return next(ApiError.forbidden());
    next();
  };

/** Attaches req.auth when a token is present but never rejects. */
export const optionalAuth = async (req, res, next) => {
  if (!readToken(req)) return next();
  return authenticate(req, res, (err) => next(err instanceof Error ? null : err));
};
