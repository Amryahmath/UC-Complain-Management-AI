import { ROLES } from '@uc/shared';

/** Single source of truth for where each role lands after signing in. */
export function dashboardPath(role) {
  switch (role) {
    case ROLES.SUPER_ADMIN:
      return '/admin';
    case ROLES.DEPARTMENT:
      return '/department';
    case ROLES.CITIZEN:
      return '/dashboard';
    default:
      return '/';
  }
}
