import { Link } from 'react-router-dom';
import { Building2, ArrowLeft } from 'lucide-react';

/** Split layout shared by login, register and the password flows. */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel — decorative, so it is hidden from small screens entirely. */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-primary-800 p-12 lg:flex">
        {/* Ruled like a ledger page — the same device the record uses elsewhere. */}
        <div
          className="absolute inset-0 -z-10 opacity-[0.07]"
          style={{
            backgroundImage: 'repeating-linear-gradient(to bottom, #fff 0 1px, transparent 1px 32px)',
          }}
          aria-hidden="true"
        />

        <Link to="/" className="flex w-fit items-center gap-2.5 text-white">
          <span className="grid h-9 w-9 place-items-center rounded-sm bg-white/15">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="display text-[13px]">UC KINNIYA</span>
        </Link>

        <div>
          <h2 className="display text-[2.75rem] text-white">
            Report it once.
            <br />
            Follow it
            <br />
            all the way.
          </h2>
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-white/60">
            Every complaint gets a number the day you file it, a department the same hour, and a
            record you can follow until it is closed.
          </p>
        </div>

        <p className="record text-[10px] text-white/40">
          © {new Date().getFullYear()} URBAN COUNCIL KINNIYA
        </p>
      </div>

      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 bg-(--surface)">
        <div className="mx-auto w-full max-w-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-primary-600 mb-8"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>

          <h1 className="display text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-[13px] text-muted">{subtitle}</p>}

          <div className="mt-8">{children}</div>

          {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
