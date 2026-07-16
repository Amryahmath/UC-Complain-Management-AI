import { Star, Quote } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { initials } from '@/lib/utils';

const FALLBACK = {
  items: [
    { id: 'r1', name: 'Fathima Rizana', rating: 5, message: 'Reported a broken street light near the bridge and it was fixed within two days. The tracking page kept me updated the whole time.' },
    { id: 'r2', name: 'Mohamed Aslam', rating: 5, message: 'Garbage was piling up on our lane for weeks. One complaint through the portal and the Waste Management team cleared it the next morning.' },
    { id: 'r3', name: 'Kumari Perera', rating: 4, message: 'Very easy to use, even for someone who is not good with computers. I liked being able to attach a photo of the water leak.' },
    { id: 'r4', name: 'Ahamed Nazeer', rating: 5, message: 'The status timeline is excellent. I could see exactly which officer was handling my road complaint.' },
    { id: 'r5', name: 'Sithara Jayawardena', rating: 4, message: 'Submitted a drainage complaint during the rains and got a response the same day. A big improvement over visiting the office.' },
    { id: 'r6', name: 'Rizwan Hameed', rating: 5, message: 'Transparent and fast. This is what local government service should look like.' },
  ],
};

function ReviewCard({ review }) {
  return (
    <figure className="surface-card w-[340px] shrink-0 p-6">
      <Quote className="h-6 w-6 text-primary-200 dark:text-primary-900" aria-hidden="true" />
      <blockquote className="mt-3 text-sm leading-relaxed">{review.message}</blockquote>
      <figcaption className="mt-5 flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-primary-600 text-xs font-semibold text-white">
          {initials(review.name)}
        </span>
        <div>
          <p className="text-sm font-medium">{review.name}</p>
          <div className="flex gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                className={
                  i < review.rating
                    ? 'h-3 w-3 fill-accent-500 text-accent-500'
                    : 'h-3 w-3 text-slate-300 dark:text-slate-600'
                }
                aria-hidden="true"
              />
            ))}
          </div>
        </div>
      </figcaption>
    </figure>
  );
}

export default function Reviews() {
  const { data } = useApi('/public/reviews', { fallback: FALLBACK });
  const items = data?.items?.length ? data.items : FALLBACK.items;

  return (
    <section id="reviews" className="py-24 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-sm font-semibold text-primary-600">Reviews</span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight">
            What residents say
          </h2>
          <p className="mt-4 text-muted">
            Feedback from citizens who have used the portal. Hover to pause.
          </p>
        </div>
      </div>

      {/* The track holds two copies of the list; the marquee keyframe shifts it
          exactly -50%, so the second copy lands where the first began — a seamless loop. */}
      <div
        className="relative mt-12"
        style={{
          maskImage: 'linear-gradient(90deg, transparent, black 6%, black 94%, transparent)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent, black 6%, black 94%, transparent)',
        }}
      >
        <div className="marquee-track flex gap-5 w-max animate-[marquee_45s_linear_infinite]">
          {[...items, ...items].map((review, i) => (
            <ReviewCard key={`${review.id}-${i}`} review={review} />
          ))}
        </div>
      </div>
    </section>
  );
}
