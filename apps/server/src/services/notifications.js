import { prisma } from '../lib/prisma.js';

/**
 * Notifications are informational: a failure here must not roll back the action
 * that produced them, so every helper swallows its own errors.
 */
export async function notify({ userId, departmentId, type, title, message, link }) {
  try {
    await prisma.notification.create({
      data: { userId: userId ?? null, departmentId: departmentId ?? null, type, title, message, link },
    });
  } catch (err) {
    console.error('Failed to write notification:', err.message);
  }
}

export async function notifyMany(entries) {
  await Promise.all(entries.map(notify));
}

/** Appends a timeline entry. Shares the caller's transaction when given one. */
export function addHistory(tx, { complaintId, status, comment, actor, userId }) {
  return (tx ?? prisma).complaintHistory.create({
    data: { complaintId, status: status ?? null, comment: comment ?? null, actor, userId: userId ?? null },
  });
}
