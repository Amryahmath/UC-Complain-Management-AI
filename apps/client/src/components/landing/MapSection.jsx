import { MapPin, Navigation, Layers, Waves } from 'lucide-react';
import { useInView } from '@/hooks/useInView';
import { cn } from '@/lib/utils';

// Positions are percentages inside the tilted plane, so the pins stay put as it scales.
const PINS = [
  { label: 'Town Centre', x: 48, y: 42, tone: 'bg-primary-500' },
  { label: 'Kinniya Bridge', x: 22, y: 62, tone: 'bg-secondary-500' },
  { label: 'Hot Wells', x: 72, y: 30, tone: 'bg-accent-500' },
  { label: 'Harbour Side', x: 66, y: 70, tone: 'bg-primary-400' },
];

const HIGHLIGHTS = [
  { icon: Navigation, title: '11 Wards covered', body: 'Every ward in the Kinniya division can raise and track complaints through this portal.' },
  { icon: Layers, title: 'Mapped by location', body: 'Each complaint carries its location, so crews are sent to the right street the first time.' },
  { icon: Waves, title: 'Coast to inland', body: 'From the harbour and beach front through to the inland wards and the hot wells.' },
];

export default function MapSection() {
  const [ref, inView] = useInView({ threshold: 0.25 });

  return (
    <section className="py-24 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-14 items-center">
          <div ref={ref}>
            <span className="text-sm font-semibold text-primary-600">Explore Kinniya</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight">
              Your town, on the map
            </h2>
            <p className="mt-4 text-muted leading-relaxed">
              Kinniya sits on the southern shore of Koddiyar Bay in Trincomalee District, linked to
              the mainland by one of the longest bridges in Sri Lanka. Complaints you raise are
              pinned to their location and routed to the crew responsible for that area.
            </p>

            <div className="mt-8 space-y-4">
              {HIGHLIGHTS.map((item, i) => (
                <div
                  key={item.title}
                  className={cn(
                    'surface-card p-4 flex gap-4 transition-transform hover:-translate-y-0.5',
                    inView && 'animate-[fade-up_.6s_ease-out_both]',
                  )}
                  style={{ animationDelay: `${i * 140}ms` }}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-50 dark:bg-primary-500/10 text-primary-600">
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{item.title}</h3>
                    <p className="mt-0.5 text-sm text-muted">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Placeholder 3D map: a CSS-tilted plane. Replace the inner plane with a
              rendered map image or a GIS embed later — the pins layer still applies. */}
          <div className="relative" style={{ perspective: '1200px' }}>
            {/* Visible by default and only animated on reveal: gating visibility on
                the observer would hide the map for good if it never fires. */}
            <div
              className={cn(
                'relative aspect-square rounded-3xl border bg-[var(--surface-muted)] shadow-[var(--shadow-lift)]',
                inView && 'animate-[fade-up_.7s_ease-out_both]',
              )}
              style={{ transform: 'rotateX(52deg) rotateZ(-38deg) scale(.86)', transformStyle: 'preserve-3d' }}
              aria-hidden="true"
            >
              <div
                className="absolute inset-0 rounded-3xl opacity-60"
                style={{
                  backgroundImage:
                    'linear-gradient(var(--border-subtle) 1px, transparent 1px), linear-gradient(90deg, var(--border-subtle) 1px, transparent 1px)',
                  backgroundSize: '40px 40px',
                }}
              />
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-secondary-500/10 via-transparent to-primary-500/20" />

              {/* The bay */}
              <div className="absolute left-[8%] top-[8%] h-[38%] w-[46%] rounded-[40%_60%_55%_45%] bg-primary-400/30 border border-primary-400/40" />
              {/* Main roads */}
              <div className="absolute left-0 top-[52%] h-1.5 w-full bg-accent-400/50 rounded-full" />
              <div className="absolute left-[46%] top-0 h-full w-1.5 bg-accent-400/40 rounded-full" />
              {/* Green space */}
              <div className="absolute right-[10%] bottom-[12%] h-[26%] w-[30%] rounded-2xl bg-secondary-500/25 border border-secondary-500/40" />

              {PINS.map((pin, i) => (
                <div
                  key={pin.label}
                  className="absolute"
                  style={{
                    left: `${pin.x}%`,
                    top: `${pin.y}%`,
                    // Counter-rotate so pins stand upright out of the tilted plane.
                    transform: 'translate(-50%,-100%) rotateZ(38deg) rotateX(-52deg)',
                    transformStyle: 'preserve-3d',
                  }}
                >
                  <div
                    className="animate-[float_6s_ease-in-out_infinite]"
                    style={{ animationDelay: `${i * 700}ms` }}
                  >
                    <span className={cn('grid h-8 w-8 place-items-center rounded-full text-white shadow-lg', pin.tone)}>
                      <MapPin className="h-4 w-4" />
                    </span>
                    <span className="mt-1 block rounded-md glass border px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap">
                      {pin.label}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
