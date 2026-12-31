import { Link } from 'react-router-dom';
import { SocialLinksRow } from './SocialIcons';

export function Footer({ profile }) {
  return (
    <footer className="border-t border-ink bg-ink text-ivory-soft">
      <div className="editorial-container py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-baseline gap-3">
              <span className="font-serif text-3xl font-black tracking-tight text-ivory-soft">
                {profile?.brandMark || 'VH.'}
              </span>
              <span className="font-sans text-sm text-ivory-line">
                {profile?.fullName || 'Vishnu Hidesh'}
              </span>
            </div>
            <p className="mt-3 max-w-sm font-mono text-[11px] uppercase tracking-[0.12em] text-ivory-line/80">
              {profile?.designation || 'Cybersecurity Researcher · Trainer · Educator'}
            </p>
            <p className="mt-4 max-w-md font-sans text-sm leading-relaxed text-ivory-line/80">
              An independent cybersecurity publication combining technical documentation, practical labs,
              security research writeups, and structured learning paths.
            </p>
            <SocialLinksRow
              links={profile?.socialLinks}
              className="mt-6 [&_a]:text-ivory-line [&_a:hover]:text-burgundy-bright"
            />
          </div>

          <div className="md:col-span-2 md:col-start-7">
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-burgundy-bright">
              // Explore
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-ivory-line">
              <li><Link to="/notes" className="hover:text-white">Technical Notes</Link></li>
              <li><Link to="/labs" className="hover:text-white">Hands-on Labs</Link></li>
              <li><Link to="/research" className="hover:text-white">Research</Link></li>
              <li><Link to="/learning" className="hover:text-white">Learning Paths</Link></li>
              <li><Link to="/intelligence" className="hover:text-white">News</Link></li>
              <li><Link to="/articles" className="hover:text-white">Lab Journal</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-burgundy-bright">
              // Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-ivory-line">
              <li><Link to="/about" className="hover:text-white">About</Link></li>
              <li><Link to="/login" className="hover:text-white">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white">Create Account</Link></li>
              <li><Link to="/profile" className="hover:text-white">Learner Progress</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-burgundy-bright">
              // Ethics
            </h4>
            <p className="mt-4 font-sans text-xs leading-relaxed text-ivory-line/75">
              All technical material, techniques, and labs are published strictly for authorized
              testing, defensive engineering, and educational study.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-ivory-line/20 pt-6 font-mono text-[11px] text-ivory-line/70 sm:flex-row sm:items-center">
          <span>
            &copy; {new Date().getFullYear()} {profile?.fullName || 'Vishnu Hidesh'} · vishnuhidesh.in
          </span>
          <span className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 bg-burgundy-bright" />
            Break. Analyze. Understand. Secure.
          </span>
        </div>
      </div>
    </footer>
  );
}
