import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Sun, Moon, Building2, LayoutDashboard } from 'lucide-react';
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

export default function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { theme, toggle } = useTheme();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // The hero is dark, so the bar only gains a background once it leaves it.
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
        'fixed top-0 inset-x-0 z-50 transition-all duration-300',
        scrolled || open ? 'glass border-b shadow-sm' : 'bg-transparent border-transparent',
      )}
    >
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-600 text-white">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span
                className={cn(
                  'block text-sm font-bold transition-colors',
                  scrolled || open ? '' : 'text-white',
                )}
              >
                UC Kinniya
              </span>
              <span
                className={cn(
                  'block text-[10px] uppercase tracking-wider transition-colors',
                  scrolled || open ? 'text-muted' : 'text-white/70',
                )}
              >
                Urban Council
              </span>
            </span>
          </Link>

          <ul className="hidden md:flex items-center gap-1">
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
                  className={cn(
                    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    scrolled
                      ? 'hover:bg-slate-100 dark:hover:bg-slate-800'
                      : 'text-white/90 hover:bg-white/10 hover:text-white',
                  )}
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
              className={cn(
                'grid h-9 w-9 place-items-center rounded-lg transition-colors',
                scrolled || open
                  ? 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  : 'text-white hover:bg-white/10',
              )}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <Button size="sm" onClick={() => navigate(dashboardPath(user.role))}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Button>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Button
                  variant={scrolled || open ? 'ghost' : 'outline'}
                  size="sm"
                  className={cn(!scrolled && !open && 'border-white/30 text-white hover:bg-white/10')}
                  onClick={() => navigate('/login')}
                >
                  Login
                </Button>
                <Button size="sm" onClick={() => navigate('/register')}>
                  Register
                </Button>
              </div>
            )}

            <button
              className={cn(
                'md:hidden grid h-9 w-9 place-items-center rounded-lg',
                scrolled || open ? '' : 'text-white',
              )}
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label="Toggle menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="md:hidden pb-4">
            <ul className="space-y-1">
              {LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={isLanding ? link.href : `/${link.href}`}
                    onClick={(e) => {
                      if (!isLanding) e.preventDefault();
                      go(link.href);
                    }}
                    className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            {!user && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => navigate('/login')}>
                  Login
                </Button>
                <Button onClick={() => navigate('/register')}>Register</Button>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
