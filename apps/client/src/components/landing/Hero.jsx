import { Link } from 'react-router-dom';
import { ArrowRight, FileText, ShieldCheck, Clock3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { dashboardPath } from '@/lib/roles';

const HIGHLIGHTS = [
  { icon: Clock3, text: 'Tracked end to end' },
  { icon: ShieldCheck, text: 'Routed by AI in seconds' },
  { icon: FileText, text: 'No office visit needed' },
];

export default function Hero() {
  const { user } = useAuth();

  return (
    <section id="home" className="relative min-h-[92vh] flex items-center overflow-hidden">
      {/* Layered gradients stand in for a photograph of Kinniya; drop an <img> in behind
          this block and keep the overlay to preserve text contrast. */}
      <div className="absolute inset-0 -z-20 bg-slate-900" />
      <div className="absolute inset-0 -z-20 bg-gradient-to-br from-primary-900 via-primary-800 to-slate-900" />
      <div
        className="absolute inset-0 -z-10 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(60rem 40rem at 15% 20%, rgba(37,99,235,.55), transparent 60%), radial-gradient(50rem 35rem at 85% 15%, rgba(16,185,129,.35), transparent 60%), radial-gradient(40rem 30rem at 70% 90%, rgba(249,115,22,.3), transparent 60%)',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 -z-10 opacity-[.15]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(ellipse at center, black, transparent 75%)',
        }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 animate-[fade-up_.6s_ease-out_both]">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary-300 animate-pulse" />
              Official complaint portal
            </span>

            <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.1] tracking-tight">
              Urban Council
              <span className="block bg-gradient-to-r from-secondary-300 via-primary-200 to-accent-300 bg-clip-text text-transparent">
                Kinniya
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg text-white/80 leading-relaxed">
              A pothole, a broken street lamp, uncollected garbage — report it in a minute and watch
              your council put it right. Every complaint is routed to the right department
              automatically and tracked until it is closed.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              {user ? (
                <Link to={dashboardPath(user.role)}>
                  <Button size="lg" className="w-full sm:w-auto">
                    Go to dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <Button size="lg" className="w-full sm:w-auto">
                      Register
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button
                      size="lg"
                      variant="outline"
                      className="w-full sm:w-auto border-white/30 text-white hover:bg-white/10"
                    >
                      Login
                    </Button>
                  </Link>
                </>
              )}
            </div>

            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3">
              {HIGHLIGHTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2 text-sm text-white/70">
                  <Icon className="h-4 w-4 text-secondary-300" aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 hidden lg:block">
            <div className="relative animate-[float_6s_ease-in-out_infinite]">
              <div className="glass rounded-2xl border border-white/20 p-6 shadow-2xl">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-white/60">Complaint</span>
                  <span className="rounded-full bg-accent-500/20 px-2.5 py-0.5 text-xs font-medium text-accent-300">
                    High priority
                  </span>
                </div>
                <p className="mt-3 font-semibold text-white">Garbage blocking Main Street</p>
                <p className="mt-1 text-sm text-white/60">UCK-2026-000482 · Waste Management</p>

                <div className="mt-6 space-y-4">
                  {[
                    { label: 'Submitted', done: true },
                    { label: 'Assigned to worker', done: true },
                    { label: 'In progress', done: true },
                    { label: 'Resolved', done: false },
                  ].map((step, i, arr) => (
                    <div key={step.label} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${step.done ? 'bg-secondary-300' : 'bg-white/25'}`}
                        />
                        {i < arr.length - 1 && <span className="w-px flex-1 bg-white/20 mt-1" />}
                      </div>
                      <span
                        className={`-mt-1 text-sm ${step.done ? 'text-white' : 'text-white/40'}`}
                      >
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-[var(--surface)] to-transparent" />
    </section>
  );
}
