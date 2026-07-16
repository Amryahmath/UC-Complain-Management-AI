import { ROLES, COMPLAINT_STATUS } from '@uc/shared';
import { prisma } from '../lib/prisma.js';

/**
 * Builds a per-year reference like UCK-2026-000123.
 *
 * Two citizens submitting at the same instant can compute the same sequence, so
 * the caller retries on the unique-constraint violation rather than locking the
 * table for what is a cosmetic identifier.
 */
export async function generateReference() {
  const year = new Date().getFullYear();
  const startOfYear = new Date(year, 0, 1);

  const countThisYear = await prisma.complaint.count({
    where: { createdAt: { gte: startOfYear } },
  });

  return `UCK-${year}-${String(countThisYear + 1).padStart(6, '0')}`;
}

/** Detail shape shared by every complaint read. */
export const complaintInclude = {
  citizen: { select: { id: true, name: true, email: true, phone: true } },
  department: { select: { id: true, name: true } },
  worker: { select: { id: true, name: true, email: true, phone: true, position: true } },
  images: { select: { id: true, url: true, filename: true } },
  aiAnalysis: {
    include: { suggestedDepartment: { select: { id: true, name: true } } },
  },
  history: {
    orderBy: { createdAt: 'asc' },
    select: { id: true, status: true, comment: true, actor: true, createdAt: true },
  },
};

/**
 * Restricts a query to what the caller is allowed to see:
 * citizens see their own, departments see their queue, admins see everything.
 */
export function scopeFor(auth) {
  switch (auth.role) {
    case ROLES.CITIZEN:
      return { citizenId: auth.id };
    case ROLES.DEPARTMENT:
      return { departmentId: auth.departmentId };
    default:
      return {};
  }
}

/** Which status changes each role may make. */
const ALLOWED_TRANSITIONS = {
  [ROLES.DEPARTMENT]: [
    COMPLAINT_STATUS.ASSIGNED,
    COMPLAINT_STATUS.IN_PROGRESS,
    COMPLAINT_STATUS.RESOLVED,
    COMPLAINT_STATUS.REJECTED,
  ],
  [ROLES.SUPER_ADMIN]: Object.values(COMPLAINT_STATUS),
  // A citizen may close their own complaint once the crew reports it resolved.
  [ROLES.CITIZEN]: [COMPLAINT_STATUS.CLOSED],
};

export function canSetStatus(role, status) {
  return (ALLOWED_TRANSITIONS[role] || []).includes(status);
}
