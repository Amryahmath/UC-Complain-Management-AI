import { Link } from 'react-router-dom';
import { Building2, MapPin, Phone, Mail, Clock, Facebook, Twitter, Youtube } from 'lucide-react';

const SOCIALS = [
  { icon: Facebook, label: 'Facebook', href: '#' },
  { icon: Twitter, label: 'X', href: '#' },
  { icon: Youtube, label: 'YouTube', href: '#' },
];

const QUICK_LINKS = [
  { label: 'Submit a complaint', to: '/complaints/new' },
  { label: 'Track a complaint', to: '/dashboard' },
  { label: 'About the council', to: '/#about' },
  { label: 'Gallery', to: '/#gallery' },
];

export default function Footer() {
  return (
    <footer id="contact" className="border-t bg-[var(--surface-muted)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-600 text-white">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-bold">UC Kinniya</span>
            </div>
            <p className="mt-4 text-sm text-muted leading-relaxed">
              The official complaint portal of Urban Council Kinniya. Report a problem in your
              neighbourhood and follow it through to resolution.
            </p>
            <div className="mt-5 flex gap-2">
              {SOCIALS.map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="grid h-9 w-9 place-items-center rounded-lg border hover:bg-primary-600 hover:text-white hover:border-primary-600 transition-colors"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-sm">Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              <li className="flex gap-2.5">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-primary-600" aria-hidden="true" />
                <span>Urban Council Kinniya, Main Street, Kinniya, Trincomalee, Sri Lanka</span>
              </li>
              <li className="flex gap-2.5">
                <Phone className="h-4 w-4 mt-0.5 shrink-0 text-primary-600" aria-hidden="true" />
                <a href="tel:+94262236234" className="hover:text-primary-600">
                  +94 26 223 6234
                </a>
              </li>
              <li className="flex gap-2.5">
                <Mail className="h-4 w-4 mt-0.5 shrink-0 text-primary-600" aria-hidden="true" />
                <a href="mailto:info@uckinniya.lk" className="hover:text-primary-600">
                  info@uckinniya.lk
                </a>
              </li>
              <li className="flex gap-2.5">
                <Clock className="h-4 w-4 mt-0.5 shrink-0 text-primary-600" aria-hidden="true" />
                <span>Monday to Friday, 8:30 AM – 4:15 PM</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm">Quick links</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="hover:text-primary-600">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm">Find us</h3>
            {/* Placeholder for an embedded Google Map; swap in an <iframe> when a key is available. */}
            <div className="mt-4 aspect-[4/3] rounded-xl border border-dashed grid place-items-center bg-[var(--surface)] text-center px-4">
              <div>
                <MapPin className="h-6 w-6 mx-auto text-primary-600" aria-hidden="true" />
                <p className="mt-2 text-xs text-muted">
                  Google Map embed
                  <br />
                  8.4894° N, 81.1836° E
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
          <p>© {new Date().getFullYear()} Urban Council Kinniya. All rights reserved.</p>
          <p>Built for the people of Kinniya.</p>
        </div>
      </div>
    </footer>
  );
}
