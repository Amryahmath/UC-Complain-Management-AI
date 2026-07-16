import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Sun, Moon, LayoutDashboard } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { dashboardPath } from '@/lib/roles';

const LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Reviews', href: '#reviews' },
  { label: 'Contact', href: '#contact' },
];

/** The council mark: the bay's horizon over a filed record. Drawn, not imported. */
function Seal({ className }) {
  return (
    <span
      className={cn(
        'grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-primary-600 text-white',
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75">
        <path d="M4 8h16" strokeLinecap="round" />
        <path d="M4 12h16M4 16h10" strokeLinecap="round" opacity=".55" />
        <circle cx="18" cy="16" r="2.5" />
      </svg>
    </span>
  );
}

export default function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { theme, toggle } = useTheme();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // The hero is light, so the bar only gains a rule and backdrop once it leaves it.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Anchor links only resolve on the landing page; elsewhere send them home first.
  const isLanding = pathname === '/';
  const go = (href) => {
    setOpen(false);
    if (isLanding) return;
    navigate(`/${href}`);
  };

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-shadow duration-200',
        scrolled || open ? 'glass border-b border-(--border-subtle)' : 'border-b border-transparent',
      )}
    >
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <Seal />
            <span className="leading-none">
              <span className="display block text-[13px]" style={{ letterSpacing: '0.01em' }}>
                UC KINNIYA
              </span>
              <span className="eyebrow mt-1 block text-[9px]">Urban Council</span>
            </span>
          </Link>

          <ul className="hidden items-center gap-0.5 md:flex">
            {LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={isLanding ? link.href : `/${link.href}`}
                  onClick={(e) => {
                    if (!isLanding) {
                      e.preventDefault();
                      go(link.href);
                    }
                  }}
                  className="rounded-sm px-3 py-2 text-[13px] font-medium text-muted transition-colors hover:text-(--text-strong)"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <button
              onClick={toggle}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="grid h-9 w-9 place-items-center rounded-sm text-muted transition-colors hover:bg-slate-100 hover:text-(--text-strong) dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <Button size="sm" onClick={() => navigate(dashboardPath(user.role))}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Button>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                  Sign in
                </Button>
                <Button size="sm" onClick={() => navigate('/register')}>
                  Report a problem
                </Button>
              </div>
            )}

            <button
              className="grid h-9 w-9 place-items-center rounded-sm md:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label="Toggle menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="pb-4 md:hidden">
            <ul className="space-y-0.5">
              {LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={isLanding ? link.href : `/${link.href}`}
                    onClick={(e) => {
                      if (!isLanding) e.preventDefault();
                      go(link.href);
                    }}
                    className="block rounded-sm px-3 py-2.5 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            {!user && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => navigate('/login')}>
                  Sign in
                </Button>
                <Button onClick={() => navigate('/register')}>Report a problem</Button>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
