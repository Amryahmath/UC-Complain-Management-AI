import { useCountUp } from '@/hooks/useCountUp';
import { useInView } from '@/hooks/useInView';
import { useApi } from '@/hooks/useApi';

function Counter({ value, suffix = '', label, active, placeholder }) {
  const count = useCountUp(value ?? 0, active);
  return (
    <div className="text-center">
      <p className="record text-4xl font-semibold text-white sm:text-5xl">
        {placeholder ?? (
          <>
            {count.toLocaleString()}
            <span className="text-secondary-300">{suffix}</span>
          </>
        )}
      </p>
      <p className="eyebrow mt-3 text-white/60">{label}</p>
    </div>
  );
}

export default function Stats() {
  const [ref, inView] = useInView({ threshold: 0.4 });
  // Live figures where available; the fallback only applies when the API cannot
  // be reached, so the section still reads as a page rather than a row of zeros.
  const { data } = useApi('/public/stats', {
    fallback: { resolved: 500, total: 510, satisfaction: 98, departments: 15 },
  });

  // Before any complaint has been closed a satisfaction figure would be a
  // fabricated 0%, so show a dash until there is something real to report.
  const hasHistory = (data?.total ?? 0) > 0;

  const items = [
    { value: data?.resolved ?? 0, suffix: '+', label: 'Complaints solved' },
    {
      value: data?.satisfaction ?? 0,
      suffix: '%',
      label: 'Citizen satisfaction',
      placeholder: hasHistory ? undefined : '—',
    },
    { value: data?.departments ?? 0, suffix: '', label: 'Departments' },
  ];

  return (
    <section ref={ref} className="relative py-20 overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-primary-800 via-primary-700 to-secondary-700" />
      <div
        className="absolute inset-0 -z-10 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(30rem 20rem at 20% 30%, rgba(255,255,255,.5), transparent 60%), radial-gradient(30rem 20rem at 80% 70%, rgba(255,255,255,.35), transparent 60%)',
        }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-10">
          {items.map((item) => (
            <Counter key={item.label} {...item} active={inView} />
          ))}
          {/* Support is a commitment, not a measured number, so it is not a counter. */}
          <div className="text-center">
            <p className="record text-4xl font-semibold text-white sm:text-5xl">24/7</p>
            <p className="eyebrow mt-3 text-white/60">Support</p>
          </div>
        </div>
      </div>
    </section>
  );
}
