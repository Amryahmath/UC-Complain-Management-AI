import { useState } from 'react';
import { ImageIcon, X } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { cn } from '@/lib/utils';

const FALLBACK = {
  items: [
    { id: 'f1', title: 'Kinniya Main Road', category: 'Roads' },
    { id: 'f2', title: 'Town Park', category: 'Parks' },
    { id: 'f3', title: 'Garbage Collection Drive', category: 'Waste' },
    { id: 'f4', title: 'Water Supply Project', category: 'Water' },
    { id: 'f5', title: 'Council Building', category: 'Buildings' },
    { id: 'f6', title: 'Kinniya Beach', category: 'Beach' },
    { id: 'f7', title: 'Kinniya Town', category: 'Town' },
  ],
};

// Tints stay inside the Kinniya palette — laterite for the roads and earth,
// palm for green space, lagoon for water and coast, mineral for the built town.
const TINTS = {
  Roads: 'from-accent-500/25 to-accent-700/40',
  Parks: 'from-secondary-500/25 to-secondary-700/40',
  Waste: 'from-secondary-600/25 to-secondary-800/40',
  Water: 'from-primary-400/25 to-primary-700/40',
  Buildings: 'from-slate-400/25 to-slate-700/40',
  Beach: 'from-primary-300/30 to-primary-600/40',
  Town: 'from-slate-500/25 to-slate-800/40',
};

function Tile({ item, onOpen, className }) {
  const tint = TINTS[item.category] || 'from-primary-500/30 to-primary-700/40';

  return (
    <button
      onClick={() => onOpen(item)}
      className={cn(
        'group relative overflow-hidden rounded-md border text-left',
        className,
      )}
    >
      {item.url ? (
        <img
          src={item.url}
          alt={item.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        // No image yet: a tinted panel keeps the grid intact rather than showing a broken frame.
        <div className={cn('h-full w-full bg-gradient-to-br grid place-items-center', tint)}>
          <ImageIcon className="h-8 w-8 text-white/50" aria-hidden="true" />
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/10 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />
      <div className="absolute bottom-0 inset-x-0 p-4">
        <span className="inline-block rounded-full bg-white/15 backdrop-blur px-2 py-0.5 text-[10px] font-medium text-white">
          {item.category}
        </span>
        <p className="mt-1.5 text-sm font-semibold text-white">{item.title}</p>
      </div>
    </button>
  );
}

export default function Gallery() {
  const { data } = useApi('/public/gallery', { fallback: FALLBACK });
  const [active, setActive] = useState(null);
  const items = data?.items?.length ? data.items : FALLBACK.items;

  return (
    <section id="gallery" className="py-24 bg-(--surface-muted) border-y">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="eyebrow">Gallery</span>
          <h2 className="display mt-3 text-[clamp(1.9rem,3.4vw,2.6rem)]">Kinniya at work</h2>
          <p className="mt-4 text-muted">
            Public projects, services and places around the town.
          </p>
        </div>

        {/* First tile spans two columns and rows on desktop to break up the grid. */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 auto-rows-[180px] gap-4">
          {items.map((item, i) => (
            <Tile
              key={item.id}
              item={item}
              onOpen={setActive}
              className={i === 0 ? 'col-span-2 row-span-2' : ''}
            />
          ))}
        </div>
      </div>

      {active && (
        <div
          className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/80 backdrop-blur-sm p-4"
          onClick={() => setActive(null)}
          role="dialog"
          aria-modal="true"
          aria-label={active.title}
        >
          <button
            className="absolute top-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            onClick={() => setActive(null)}
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <figure className="max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            {active.url ? (
              <img src={active.url} alt={active.title} className="w-full rounded-md" />
            ) : (
              <div
                className={cn(
                  'aspect-video w-full rounded-md bg-gradient-to-br grid place-items-center',
                  TINTS[active.category] || 'from-primary-500/30 to-primary-700/40',
                )}
              >
                <ImageIcon className="h-12 w-12 text-white/40" aria-hidden="true" />
              </div>
            )}
            <figcaption className="mt-3 text-center text-white">
              <p className="font-semibold">{active.title}</p>
              <p className="text-sm text-white/60">{active.category}</p>
            </figcaption>
          </figure>
        </div>
      )}
    </section>
  );
}
