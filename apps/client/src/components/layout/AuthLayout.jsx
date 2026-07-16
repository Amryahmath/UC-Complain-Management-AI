import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/**
 * Every counter form carries a code. These are the real thing the slip is for,
 * not decoration — the code names which form you are holding.
 */
const FORM_CODES = {
  '/login': 'UC/CMS/01',
  '/register': 'UC/CMS/02',
  '/forgot-password': 'UC/CMS/03',
  '/reset-password': 'UC/CMS/04',
};

/**
 * A single centred slip on ruled paper. No split panel and no marketing column:
 * the job here is to get someone through the form, so the page is the form.
 */
export default function AuthLayout({ title, subtitle, children, footer }) {
  const { pathname } = useLocation();
  const code = FORM_CODES[pathname] ?? 'UC/CMS';

  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-10">
      {/* Ledger rule — the same device the record uses, at a whisper. */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.5] dark:opacity-[0.35]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, var(--border-subtle) 0 1px, transparent 1px 34px)',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 40%, black, transparent)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 60% at 50% 40%, black, transparent)',
        }}
        aria-hidden="true"
      />

      <div className="mx-auto w-full max-w-[26rem]">
        <Link
          to="/"
          className="mb-5 inline-flex items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-(--text-strong)"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to home
        </Link>

        <div className="overflow-hidden rounded-md border border-(--border-subtle) bg-(--surface-raised) shadow-(--shadow-lift)">
          {/* The slip header: who issued this form, and which form it is. */}
          <div className="flex items-center justify-between gap-3 bg-primary-800 px-5 py-3">
            <span className="flex items-center gap-2.5 text-white">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                aria-hidden="true"
              >
                <path d="M4 8h16" strokeLinecap="round" />
                <path d="M4 12h16M4 16h10" strokeLinecap="round" opacity=".55" />
                <circle cx="18" cy="16" r="2.5" />
              </svg>
              <span className="display text-[12px]">UC KINNIYA</span>
            </span>
            <span className="record text-[10px] tracking-wider text-white/55">{code}</span>
          </div>

          <div className="px-6 py-7 sm:px-7">
            <h1 className="display text-[1.75rem]">{title}</h1>
            {subtitle && <p className="mt-2 text-[13px] leading-relaxed text-muted">{subtitle}</p>}

            <div className="mt-7">{children}</div>
          </div>

          {footer && (
            <div className="border-t border-(--border-subtle) bg-(--surface-muted) px-6 py-3.5 text-center text-[13px] text-muted sm:px-7">
              {footer}
            </div>
          )}
        </div>

        <p className="record mt-5 text-center text-[10px] tracking-wider text-muted">
          URBAN COUNCIL KINNIYA · TRINCOMALEE
        </p>
      </div>
    </div>
  );
}
