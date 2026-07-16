import { Link } from 'react-router-dom';
import { Building2, ArrowLeft } from 'lucide-react';

/** Split layout shared by login, register and the password flows. */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel — decorative, so it is hidden from small screens entirely. */}
      <div className="relative hidden lg:flex flex-col justify-between p-12 overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary-800 via-primary-700 to-slate-900" />
        <div
          className="absolute inset-0 -z-10 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(40rem 30rem at 20% 20%, rgba(16,185,129,.45), transparent 60%), radial-gradient(35rem 25rem at 80% 80%, rgba(249,115,22,.35), transparent 60%)',
          }}
          aria-hidden="true"
        />

        <Link to="/" className="flex items-center gap-2.5 text-white w-fit">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 backdrop-blur">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-bold">UC Kinniya</span>
        </Link>

        <div>
          <h2 className="text-3xl font-bold text-white leading-tight">
            Report it once.
            <br />
            Follow it all the way.
          </h2>
          <p className="mt-4 max-w-md text-white/70 leading-relaxed">
            Every complaint you raise is routed to the right department automatically, assigned to a
            worker, and tracked until it is closed — no phone calls, no office queues.
          </p>
        </div>

        <p className="text-xs text-white/50">
          © {new Date().getFullYear()} Urban Council Kinniya
        </p>
      </div>

      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 bg-[var(--surface)]">
        <div className="mx-auto w-full max-w-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-primary-600 mb-8"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>

          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}

          <div className="mt-8">{children}</div>

          {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
