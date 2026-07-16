import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useApi } from '@/hooks/useApi';
import { dashboardPath } from '@/lib/roles';
import Ledger from './Ledger';

export default function Hero() {
  const { user } = useAuth();
  const { data, loading } = useApi('/public/ledger', { fallback: { items: [] } });

  return (
    <section id="home" className="relative overflow-hidden border-b border-(--border-subtle)">
      {/* The bay, abstracted: a single horizon band low on the page. The one
          atmospheric gesture — everything else on this page is record. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2"
        style={{
          background:
            'linear-gradient(to top, color-mix(in srgb, var(--color-primary-600) 9%, transparent), transparent)',
        }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-7xl px-4 pb-20 pt-32 sm:px-6 lg:px-8 lg:pb-28 lg:pt-40">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <p className="eyebrow">Urban Council Kinniya</p>

            <h1 className="display mt-5 text-[clamp(2.75rem,7vw,4.75rem)]">
              Report it.
              <br />
              Watch it
              <br />
              <span className="text-primary-600 dark:text-primary-300">get fixed.</span>
            </h1>

            <p className="mt-7 max-w-md text-[15px] leading-relaxed text-muted">
              A pothole, a dead street lamp, uncollected waste. Every problem you report gets a
              number the day you file it, a department the same hour, and a record you can follow
              until it is closed.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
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
                      Report a problem
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button size="lg" variant="outline" className="w-full sm:w-auto">
                      Track a complaint
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* The thesis: not a marketing card, the actual public record. */}
          <div className="lg:col-span-6">
            <Ledger items={data?.items} loading={loading} />
          </div>
        </div>
      </div>
    </section>
  );
}
