import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Search, User, Shield, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SearchModal } from './SearchModal';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Notes', to: '/notes' },
  { label: 'Builds', to: '/labs' },
  { label: 'Research', to: '/research' },
  { label: 'Learning', to: '/learning' },
  { label: 'News', to: '/intelligence' }
];

export function Navbar({ profile }) {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <>
      <header
        className={`relative z-30 w-full border-b ${
          isHome ? 'border-ivory-line/80 bg-ivory/85 md:bg-transparent' : 'border-ivory-line bg-ivory'
        }`}
      >
        <div className="editorial-container flex h-16 items-center justify-between gap-4">
          {/* Brand mark */}
          <Link to="/" className="flex shrink-0 items-center gap-3">
            <span className="font-serif text-[28px] font-black leading-none tracking-tight text-ink">
              {profile?.brandMark || 'VH.'}
            </span>
            <span className="hidden h-5 w-px bg-ivory-line sm:inline-block" />
            <span className="hidden font-sans text-xs font-medium tracking-wide text-ink-soft sm:inline-block">
              {profile?.fullName || 'Vishnu Hidesh'}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-4 md:flex lg:gap-6" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative whitespace-nowrap py-1 font-sans text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'text-burgundy after:absolute after:bottom-[-2px] after:left-0 after:h-[2px] after:w-full after:bg-burgundy'
                      : 'text-ink hover:text-burgundy'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open search"
              className={`p-2 transition-colors ${
                isHome ? 'text-ink md:text-ivory-soft md:hover:text-white' : 'text-ink hover:text-burgundy'
              }`}
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            {isAuthenticated ? (
              <div className="hidden items-center gap-2 sm:flex">
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 bg-burgundy px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ivory-soft hover:bg-burgundy-hover"
                    style={{ borderRadius: '2px' }}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    Admin
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 bg-ink px-3.5 py-1.5 font-sans text-xs font-semibold text-ivory-soft hover:bg-ink-soft"
                  style={{ borderRadius: '2px' }}
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="max-w-[90px] truncate">{user?.name?.split(' ')[0] || 'Account'}</span>
                </Link>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden bg-ink px-4 py-2 font-sans text-xs font-semibold tracking-wide text-ivory-soft transition-colors hover:bg-burgundy sm:inline-flex"
                style={{ borderRadius: '2px' }}
              >
                Sign In
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className={`p-2 md:hidden ${isHome ? 'text-ink' : 'text-ink'}`}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="border-t border-ivory-line bg-ivory md:hidden">
            <div className="editorial-container flex flex-col divide-y divide-ivory-line py-2">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `py-3 font-sans text-sm font-medium ${isActive ? 'text-burgundy' : 'text-ink'}`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="flex flex-wrap gap-2 py-3">
                {isAuthenticated ? (
                  <>
                    <Link to="/profile" onClick={() => setMobileOpen(false)} className="btn-dark">
                      Profile
                    </Link>
                    {isAdmin && (
                      <Link to="/admin" onClick={() => setMobileOpen(false)} className="btn-primary">
                        Admin Dashboard
                      </Link>
                    )}
                  </>
                ) : (
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-dark w-full">
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </header>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
