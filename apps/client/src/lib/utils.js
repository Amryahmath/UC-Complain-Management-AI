import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merge conditional classes while letting later Tailwind utilities win. */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatDate(value, withTime = false) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime && { hour: '2-digit', minute: '2-digit' }),
  });
}

export function timeAgo(value) {
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

// Lagoon for in-flight work, palm for done, laterite reserved for what is
// actually urgent. Critical earns a solid fill — the only one on the page.
export const STATUS_STYLES = {
  SUBMITTED: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  ASSIGNED: 'bg-primary-100 text-primary-700 dark:bg-primary-900/50 dark:text-primary-200',
  IN_PROGRESS: 'bg-primary-600 text-white dark:bg-primary-500 dark:text-white',
  RESOLVED: 'bg-secondary-100 text-secondary-700 dark:bg-secondary-500/20 dark:text-secondary-300',
  CLOSED: 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  REJECTED: 'bg-accent-100 text-accent-700 dark:bg-accent-500/20 dark:text-accent-300',
};

export const PRIORITY_STYLES = {
  LOW: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  MEDIUM: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  HIGH: 'bg-accent-100 text-accent-700 dark:bg-accent-500/20 dark:text-accent-300',
  CRITICAL: 'bg-accent-600 text-white dark:bg-accent-500 dark:text-white',
};
