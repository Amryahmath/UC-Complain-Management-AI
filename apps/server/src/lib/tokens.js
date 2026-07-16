import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from './env.js';

/**
 * Signs an access token. `role` is SUPER_ADMIN / CITIZEN (User table) or
 * DEPARTMENT (Department table), so `sub` is resolved against the right table.
 */
export function signToken({ id, role, name }) {
  return jwt.sign({ sub: id, role, name }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

/** Returns the raw token for the email link plus the hash we persist. */
export function createResetToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, hash: hashResetToken(token) };
}

export function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
