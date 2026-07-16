import { Target, Eye, Users, Trash2, Droplets, Construction, Lightbulb, HeartPulse, Building } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useInView } from '@/hooks/useInView';
import { cn } from '@/lib/utils';

const PILLARS = [
  {
    icon: Target,
    title: 'Our mission',
    body: 'To deliver clean, safe and well-maintained public spaces for every neighbourhood in Kinniya, and to answer residents quickly when something goes wrong.',
  },
  {
    icon: Eye,
    title: 'Our vision',
    body: 'A council that residents can reach from their phone, where every request is visible, tracked and closed — not lost in a paper file.',
  },
  {
    icon: Users,
    title: 'Our people',
    body: 'Six departments and a field team serving more than 50,000 residents across the Kinniya division of Trincomalee District.',
  },
];

const SERVICES = [
  { icon: Trash2, title: 'Waste Management', body: 'Household collection, street cleaning, and illegal dumping.', color: 'text-secondary-600 bg-secondary-50 dark:bg-secondary-500/10' },
  { icon: Droplets, title: 'Water & Drainage', body: 'Supply interruptions, leaks, and blocked drains.', color: 'text-primary-600 bg-primary-50 dark:bg-primary-500/10' },
  { icon: Construction, title: 'Roads & Footpaths', body: 'Potholes, damaged surfaces, and road safety works.', color: 'text-accent-600 bg-accent-50 dark:bg-accent-500/10' },
  { icon: Lightbulb, title: 'Street Lighting', body: 'Faulty lamps, dark stretches, and electrical poles.', color: 'text-amber-600 bg-amber-50 dark:bg-amber-500/10' },
  { icon: HeartPulse, title: 'Public Health', body: 'Sanitation, food safety, and health hazards.', color: 'text-rose-600 bg-rose-50 dark:bg-rose-500/10' },
  { icon: Building, title: 'Engineering', body: 'Public buildings, structures, and municipal projects.', color: 'text-violet-600 bg-violet-50 dark:bg-violet-500/10' },
];

export default function About() {
  const [ref, inView] = useInView();

  return (
    <>
      <section id="about" className="py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-sm font-semibold text-primary-600">About us</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight">
              Serving Kinniya, one request at a time
            </h2>
            <p className="mt-4 text-muted leading-relaxed">
              Urban Council Kinniya is the local authority for the town of Kinniya in Trincomalee
              District, Sri Lanka. We look after the roads you drive on, the water that reaches your
              tap, the lights on your street and the waste we take away — and this portal is how you
              tell us when any of it needs attention.
            </p>
          </div>

          <div ref={ref} className="mt-12 grid gap-6 md:grid-cols-3">
            {PILLARS.map((pillar, i) => (
              <Card
                key={pillar.title}
                hover
                className={cn('p-6', inView && 'animate-[fade-up_.6s_ease-out_both]')}
                style={{ animationDelay: `${i * 120}ms` }}
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary-50 dark:bg-primary-500/10 text-primary-600">
                  <pillar.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-semibold">{pillar.title}</h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">{pillar.body}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="services" className="py-24 bg-[var(--surface-muted)] border-y">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-sm font-semibold text-primary-600">Services</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight">
              What you can report
            </h2>
            <p className="mt-4 text-muted">
              Choose any of these when you submit a complaint. If you are not sure, describe the
              problem and our system will route it to the right department for you.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((service) => (
              <Card key={service.title} hover className="p-6 flex gap-4">
                <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl', service.color)}>
                  <service.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-semibold">{service.title}</h3>
                  <p className="mt-1 text-sm text-muted leading-relaxed">{service.body}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
