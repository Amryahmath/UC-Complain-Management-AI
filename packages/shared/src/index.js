export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  DEPARTMENT: 'DEPARTMENT',
  CITIZEN: 'CITIZEN',
};

export const COMPLAINT_STATUS = {
  SUBMITTED: 'SUBMITTED',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
  REJECTED: 'REJECTED',
};

/** Order the citizen-facing timeline renders in. REJECTED is terminal and sits outside it. */
export const STATUS_FLOW = [
  COMPLAINT_STATUS.SUBMITTED,
  COMPLAINT_STATUS.ASSIGNED,
  COMPLAINT_STATUS.IN_PROGRESS,
  COMPLAINT_STATUS.RESOLVED,
  COMPLAINT_STATUS.CLOSED,
];

export const PRIORITY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
};

export const PRIORITY_ORDER = [
  PRIORITY.CRITICAL,
  PRIORITY.HIGH,
  PRIORITY.MEDIUM,
  PRIORITY.LOW,
];

export const CATEGORIES = [
  'Waste Management',
  'Water Supply',
  'Roads',
  'Street Lighting',
  'Drainage',
  'Public Health',
  'Parks & Recreation',
  'Buildings',
  'Other',
];

export const NOTIFICATION_TYPE = {
  COMPLAINT_SUBMITTED: 'COMPLAINT_SUBMITTED',
  COMPLAINT_ASSIGNED: 'COMPLAINT_ASSIGNED',
  COMPLAINT_UPDATED: 'COMPLAINT_UPDATED',
  COMPLAINT_COMPLETED: 'COMPLAINT_COMPLETED',
};

export const STATUS_LABELS = {
  SUBMITTED: 'Submitted',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  REJECTED: 'Rejected',
};

export const PRIORITY_LABELS = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export const UPLOAD = {
  MAX_FILE_BYTES: 5 * 1024 * 1024,
  MAX_FILES: 5,
  ALLOWED_MIME: ['image/jpeg', 'image/png', 'image/webp'],
};
