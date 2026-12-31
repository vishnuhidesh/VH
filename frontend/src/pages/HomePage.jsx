import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  FlaskConical,
  Layers,
  LayoutGrid,
  Clock,
  Check
} from 'lucide-react';
import { api } from '../lib/api';
import { formatDate, formatStatCount } from '../lib/format';
import { useSiteProfile } from '../components/Layout';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { SocialLinksRow } from '../components/SocialIcons';
import { SeverityBadge } from './IntelligencePage';

function HeroCrimsonBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Main diagonal crimson field sweeping up into top-right header */}
      <svg
        viewBox="0 0 1440 700"
        preserveAspectRatio="none"
        className="hidden h-full w-full md:block"
      >
        <defs>
          <filter id="vh-brush-edge" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.032 0.08"
              numOctaves="4"
              seed="17"
              result="noise"
            />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="28" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <linearGradient id="vh-crimson-grad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9B1B1F" />
            <stop offset="55%" stopColor="#861418" />
            <stop offset="100%" stopColor="#5D0D10" />
          </linearGradient>
        </defs>
        {/* Distressed dry-brush outer edge */}
        <path
          d="M 590 720 L 790 480 L 945 270 L 1060 0 L 1460 0 L 1460 720 Z"
          fill="url(#vh-crimson-grad)"
          filter="url(#vh-brush-edge)"
        />
        {/* Inner deep shadow sweep */}
        <path
          d="M 760 720 L 1020 350 L 1165 0 L 1460 0 L 1460 720 Z"
          fill="#4A090C"
          opacity="0.32"
        />
        {/* Subtle dark diagonal slash accents matching editorial texture */}
        <path d="M 655 620 L 710 555 L 718 561 L 663 626 Z" fill="#8E171B" opacity="0.65" />
        <path d="M 835 340 L 892 260 L 897 264 L 840 344 Z" fill="#8E171B" opacity="0.5" />
        <path d="M 620 695 L 650 658 L 656 662 L 626 699 Z" fill="#8E171B" opacity="0.45" />
      </svg>

      {/* Mobile simplified crimson accent band */}
      <div
        className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-tr from-burgundy-deep via-burgundy to-burgundy-hover md:hidden"
        style={{ clipPath: 'polygon(0 38%, 100% 0%, 100% 100%, 0% 100%)' }}
      />
    </div>
  );
}

const DESTINATIONS = [
  {
    title: 'Notes',
    description: 'In-depth, structured notes from fundamentals to advanced.',
    icon: BookOpen,
    to: '/notes'
  },
  {
    title: 'Labs',
    description: 'Practice real-world scenarios in an isolated environment.',
    icon: FlaskConical,
    to: '/labs'
  },
  {
    title: 'Research',
    description: 'Vulnerability analysis, CTF writeups and security experiments.',
    icon: Layers,
    to: '/research'
  },
  {
    title: 'Learning Paths',
    description: 'Curated tracks to build practical, job-ready skills.',
    icon: LayoutGrid,
    to: '/learning'
  }
];

function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      const data = await api.post('/newsletter/subscribe', { email: email.trim(), source: 'homepage' });
      setStatus({ type: 'success', message: data.message });
      setEmail('');
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Unable to subscribe right now.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="border-t border-ivory-line bg-ivory-deep/65 py-16">
      <div className="editorial-container">
        <div className="grid items-center gap-8 border border-ink bg-ink px-7 py-10 text-ivory-soft md:grid-cols-12 md:px-12">
          <div className="md:col-span-7">
            <p className="mono-eyebrow text-burgundy-bright">// Dispatches</p>
            <h2 className="mt-2 font-serif text-3xl font-bold leading-tight text-ivory-soft">
              Receive new lab notes &amp; research writeups.
            </h2>
            <p className="mt-2 max-w-lg font-sans text-sm text-ivory-line/80">
              Concise technical publications on offensive security, detection engineering, and lab design.
              No marketing noise. Unsubscribe anytime.
            </p>
          </div>
          <div className="md:col-span-5">
            <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full border border-ivory-line/40 bg-ink-soft px-3.5 py-2.5 font-mono text-xs text-ivory-soft placeholder:text-ivory-line/50 focus:border-ivory-soft focus:outline-none"
                style={{ borderRadius: '2px' }}
              />
              <button type="submit" disabled={submitting} className="btn-primary shrink-0 px-6 py-2.5">
                {submitting ? 'Joining...' : 'Subscribe'}
              </button>
            </form>
            {status.message && (
              <p
                className={`mt-2.5 flex items-center gap-1.5 font-mono text-[11px] ${
                  status.type === 'success' ? 'text-ivory-soft' : 'text-burgundy-bright'
                }`}
              >
                {status.type === 'success' && <Check className="h-3.5 w-3.5 text-burgundy-bright" />}
                {status.message}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  const { data: profile } = useSiteProfile();

  const { data: stats } = useQuery({
    queryKey: ['public-stats'],
    queryFn: () => api.get('/stats')
  });

  const { data: articlesData } = useQuery({
    queryKey: ['home-articles'],
    queryFn: () => api.get('/articles?limit=4')
  });

  const { data: researchData } = useQuery({
    queryKey: ['home-research'],
    queryFn: () => api.get('/research?limit=3')
  });

  const { data: labsData } = useQuery({
    queryKey: ['home-labs'],
    queryFn: () => api.get('/labs?limit=4')
  });

  const { data: pathsData } = useQuery({
    queryKey: ['home-paths'],
    queryFn: () => api.get('/learning-paths?limit=3')
  });

  const { data: intelData } = useQuery({
    queryKey: ['home-intelligence'],
    queryFn: () => api.get('/intelligence/overview'),
    staleTime: 60 * 1000
  });

  const intelNews = (intelData?.news || []).slice(0, 3);
  const intelCves = (intelData?.vulnerabilities || []).slice(0, 2);

  const articles = articlesData?.items || [];
  const featuredArticle = articles[0] || null;
  const secondaryArticles = articles.slice(1, 4);
  const researchItems = researchData?.items || [];
  const labs = labsData?.items || [];
  const learningPaths = pathsData?.items || [];

  const headlineLines = profile?.heroHeadlineLines?.length
    ? profile.heroHeadlineLines
    : ['Break.', 'Analyze.', 'Understand.', 'Secure.'];

  const dossierLines = profile?.heroDossierLines?.length
    ? profile.heroDossierLines
    : ['CYBERSECURITY', 'OFFENSIVE SECURITY', 'DETECTION ENGINEERING', 'TRAINING & EDUCATION'];

  const statItems = [
    { value: formatStatCount(stats?.notes), label: 'Technical Notes' },
    { value: formatStatCount(stats?.labs), label: 'Hands-on Labs' },
    { value: formatStatCount(stats?.learningPaths), label: 'Learning Paths' },
    { value: formatStatCount(stats?.learners), label: 'Learners' }
  ];

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-ink">
      {/* Shared Header + Hero Surface with Sweeping Crimson Backdrop */}
      <div className="relative overflow-hidden bg-ivory">
        <HeroCrimsonBackdrop />
        <Navbar profile={profile} />

        <section className="relative z-10">
          <div className="editorial-container grid items-end gap-8 pt-10 md:grid-cols-12 md:pt-8">
            {/* Left Editorial Column */}
            <div className="pb-10 md:col-span-6 md:pb-14 lg:col-span-5">
              <p className="mono-eyebrow text-ink-soft">
                <span className="mr-2 font-bold text-burgundy">//</span>
                {profile?.heroEyebrow || 'CYBERSECURITY / RESEARCH / EDUCATION'}
              </p>

              <h1 className="mt-5 font-serif text-[52px] font-black leading-[0.96] tracking-[-0.025em] text-ink sm:text-[64px] lg:text-[72px]">
                {headlineLines.map((line, idx) => {
                  const isLast = idx === headlineLines.length - 1;
                  return (
                    <span
                      key={`${line}-${idx}`}
                      className={`block ${isLast ? 'text-burgundy' : 'text-ink'}`}
                    >
                      {line}
                      {isLast && (
                        <span className="vh-cursor ml-1 inline-block font-mono font-normal text-burgundy">
                          _
                        </span>
                      )}
                    </span>
                  );
                })}
              </h1>

              <p className="mt-6 font-mono text-[13px] font-semibold tracking-tight text-ink">
                {profile?.designation || 'Cybersecurity Researcher · Trainer · Educator'}
              </p>

              <p className="mt-3 max-w-md font-mono text-[13px] leading-[1.7] text-ink-soft">
                {profile?.heroDescription ||
                  'I build, break and analyze systems to understand security at a deeper level. Technical notes, hands-on labs, research writeups and learning paths — all in one place.'}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to="/labs" className="btn-primary px-6 py-3">
                  Explore Labs
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link to="/research" className="btn-outline px-6 py-3">
                  Read My Research
                </Link>
              </div>

              <SocialLinksRow links={profile?.socialLinks} className="mt-7" />
            </div>

            {/* Right Portrait + Viewfinder Dossier Column */}
            <div className="relative flex min-h-[420px] items-end justify-center md:col-span-6 md:min-h-[560px] lg:col-span-7 lg:min-h-[600px]">
              {/* Editorial Viewfinder Brackets */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-8 hidden h-5 w-5 border-l border-t border-ink/40 md:block"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 top-8 hidden h-5 w-5 border-r border-t border-ivory-soft/50 md:block"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-6 right-2 hidden h-5 w-5 border-b border-r border-ivory-soft/50 md:block"
              />

              {/* Monochrome Portrait — replaceable via Admin Profile */}
              <div className="relative z-10 flex w-full items-end justify-center md:justify-start md:pl-2 lg:pl-6">
                <img
                  src={profile?.heroPortraitUrl || '/images/vishnu.png'}
                  alt={profile?.fullName || 'Vishnu Hidesh'}
                  className="h-[420px] w-auto max-w-full object-contain object-bottom grayscale contrast-[1.12] sm:h-[490px] md:h-[560px] lg:h-[620px]"
                />
              </div>

              {/* Right Dossier Overlay */}
              <div className="absolute right-3 top-24 z-20 hidden text-left md:block lg:right-6">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-ivory-soft">
                  {profile?.fullName || 'Vishnu Hidesh'}
                </p>
                <div className="mt-2.5 space-y-1 font-mono text-[10px] tracking-[0.12em] text-ivory-soft/85">
                  {dossierLines.map((item, idx) => (
                    <div key={`${item}-${idx}`} className="flex items-center gap-1.5">
                      <span className="text-ivory-soft/60">&gt;</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
                <span className="mt-4 block h-[2px] w-4 bg-ivory-soft/80" />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Live Database Statistics Strip */}
      <section className="relative z-20 bg-ink text-ivory-soft">
        <div className="editorial-container relative py-7">
          {/* Angled Crimson Slash Accents */}
          <span
            aria-hidden="true"
            className="hidden h-9 w-[3px] rotate-[22deg] bg-burgundy-bright sm:absolute sm:left-5 sm:top-1/2 sm:block sm:-translate-y-1/2"
          />
          <span
            aria-hidden="true"
            className="hidden h-9 w-[3px] rotate-[22deg] bg-burgundy-bright sm:absolute sm:right-5 sm:top-1/2 sm:block sm:-translate-y-1/2"
          />

          <div className="grid grid-cols-2 divide-ivory-line/25 sm:grid-cols-4 sm:divide-x">
            {statItems.map((stat) => (
              <div key={stat.label} className="px-4 py-2 text-center">
                <div className="font-sans text-3xl font-bold tracking-tight text-ivory-soft sm:text-[34px]">
                  {stat.value}
                </div>
                <div className="mt-1 font-sans text-xs tracking-wide text-ivory-line/85">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Four Primary Destination Sections */}
      <section className="border-b border-ivory-line bg-ivory-soft/60">
        <div className="editorial-container py-12">
          <div className="grid divide-y divide-ivory-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {DESTINATIONS.map((dest) => {
              const Icon = dest.icon;
              return (
                <Link
                  key={dest.title}
                  to={dest.to}
                  className="group flex flex-col px-0 py-6 transition-colors first:pl-0 last:pr-0 sm:px-6 lg:py-2"
                >
                  <Icon className="h-7 w-7 stroke-[1.5] text-burgundy transition-transform group-hover:-translate-y-0.5" />
                  <h2 className="mt-3 font-serif text-[23px] font-bold tracking-tight text-ink group-hover:text-burgundy">
                    {dest.title}
                  </h2>
                  <p className="mt-1.5 font-sans text-[13px] leading-relaxed text-ink-soft">
                    {dest.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Latest from the Lab */}
      <section className="py-16">
        <div className="editorial-container">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ivory-line pb-4">
            <h2 className="flex items-center gap-2.5 font-serif text-3xl font-black tracking-tight text-ink sm:text-[34px]">
              <span className="font-mono text-2xl font-bold text-burgundy">//</span>
              Latest from the Lab
            </h2>
            <Link
              to="/articles"
              className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-burgundy hover:text-ink"
            >
              View All Articles
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {articles.length === 0 ? (
            <div className="mt-8 border border-ivory-line bg-ivory-soft p-10 text-center">
              <p className="font-mono text-xs text-ink-muted">
                // No articles published yet. Administrators can publish articles from the Admin Dashboard.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid gap-10 lg:grid-cols-12">
              {/* Large Featured Article */}
              {featuredArticle && (
                <article className="group lg:col-span-7 lg:border-r lg:border-ivory-line lg:pr-10">
                  <Link to={`/articles/${featuredArticle.slug}`} className="block">
                    <div className="aspect-[16/8.8] overflow-hidden border border-ivory-line bg-ink">
                      {featuredArticle.coverImage ? (
                        <img
                          src={featuredArticle.coverImage}
                          alt={featuredArticle.title}
                          className="h-full w-full object-cover grayscale contrast-[1.18] transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center font-mono text-xs text-ivory-line/60">
                          // EDITORIAL COVER
                        </div>
                      )}
                    </div>
                    <p className="mono-eyebrow mt-4 text-ink-muted">
                      {featuredArticle.category}
                      {featuredArticle.subcategory ? ` / ${featuredArticle.subcategory}` : ''}
                    </p>
                    <h3 className="mt-2 font-serif text-[28px] font-black leading-[1.18] tracking-tight text-ink group-hover:text-burgundy">
                      {featuredArticle.title}
                    </h3>
                    <p className="mt-2.5 font-sans text-sm leading-relaxed text-ink-soft">
                      {featuredArticle.summary}
                    </p>
                    <div className="mt-4 flex items-center gap-3 font-mono text-[11px] text-ink-muted">
                      <img
                        src={featuredArticle.authorAvatar || profile?.heroPortraitUrl || '/images/vishnu.png'}
                        alt={featuredArticle.authorName || 'Vishnu Hidesh'}
                        className="h-7 w-7 rounded-full border border-ivory-line bg-ivory-deep object-cover object-top grayscale"
                      />
                      <span className="font-semibold text-ink">
                        {featuredArticle.authorName || 'Vishnu Hidesh'}
                      </span>
                      <span>·</span>
                      <span>{formatDate(featuredArticle.publishedAt || featuredArticle.createdAt)}</span>
                      <span>·</span>
                      <span>{featuredArticle.readingTimeMinutes} min read</span>
                    </div>
                  </Link>
                </article>
              )}

              {/* Compact Secondary Articles */}
              <div className="divide-y divide-ivory-line lg:col-span-5">
                {secondaryArticles.map((art) => (
                  <article key={art._id} className="group py-6 first:pt-0 last:pb-0">
                    <Link to={`/articles/${art.slug}`} className="grid grid-cols-12 items-start gap-4">
                      <div className="col-span-5 overflow-hidden border border-ivory-line bg-ink">
                        <div className="aspect-[16/10]">
                          {art.coverImage ? (
                            <img
                              src={art.coverImage}
                              alt={art.title}
                              className="h-full w-full object-cover grayscale contrast-[1.15] transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center font-mono text-[10px] text-ivory-line/60">
                              VH.
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="col-span-7">
                        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                          {art.category}
                          {art.subcategory ? ` / ${art.subcategory}` : ''}
                        </p>
                        <h3 className="mt-1.5 font-serif text-[19px] font-bold leading-[1.22] text-ink group-hover:text-burgundy">
                          {art.title}
                        </h3>
                        <p className="mt-2 font-mono text-[11px] text-ink-muted">
                          {formatDate(art.publishedAt || art.createdAt)} · {art.readingTimeMinutes} min read
                        </p>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* VH Intelligence Preview (3 headlines + 2 CVEs) */}
      {(intelNews.length > 0 || intelCves.length > 0) && (
        <section className="border-t border-ivory-line bg-ivory-soft/75 py-14">
          <div className="editorial-container">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
              <div>
                <p className="mono-eyebrow text-burgundy">// Live Security Briefing</p>
                <h2 className="mt-1 font-serif text-3xl font-black tracking-tight text-ink">
                  News
                </h2>
              </div>
              <Link
                to="/intelligence"
                className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-burgundy hover:text-ink"
              >
                Explore All News <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-7 grid gap-10 lg:grid-cols-12">
              <div className="divide-y divide-ivory-line lg:col-span-7 lg:border-r lg:border-ivory-line lg:pr-10">
                {intelNews.map((item) => (
                  <a
                    key={item._id}
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                        <span className="font-semibold text-burgundy">{item.publisher}</span> ·{' '}
                        {formatDate(item.publishedAt)}
                      </p>
                      <h3 className="mt-1 font-serif text-lg font-bold leading-snug text-ink group-hover:text-burgundy">
                        {item.title}
                      </h3>
                    </div>
                    <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-ink-faint group-hover:text-burgundy" />
                  </a>
                ))}
              </div>

              <div className="divide-y divide-ivory-line lg:col-span-5">
                {intelCves.map((cve) => (
                  <div key={cve._id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/intelligence/cve/${encodeURIComponent(cve.cveId)}`}
                        className="font-mono text-sm font-semibold text-ink hover:text-burgundy"
                      >
                        {cve.cveId}
                      </Link>
                      <SeverityBadge severity={cve.severity} score={cve.cvssScore} />
                    </div>
                    <p className="mt-1.5 line-clamp-2 font-sans text-xs leading-relaxed text-ink-soft">
                      {cve.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Featured Research */}
      <section className="border-t border-ivory-line bg-ivory-deep/45 py-16">
        <div className="editorial-container">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ivory-line pb-4">
            <div>
              <p className="mono-eyebrow text-burgundy">// Investigations &amp; Writeups</p>
              <h2 className="mt-1 font-serif text-3xl font-black tracking-tight text-ink">
                Featured Research
              </h2>
            </div>
            <Link
              to="/research"
              className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-burgundy hover:text-ink"
            >
              Browse All Research <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {researchItems.length === 0 ? (
            <p className="mt-8 font-mono text-xs text-ink-muted">
              // No research writeups published yet.
            </p>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {researchItems.map((item) => (
                <Link
                  key={item._id}
                  to={`/research/${item.slug}`}
                  className="group flex flex-col border border-ivory-line bg-ivory-soft p-6 transition-colors hover:border-ink"
                >
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-burgundy">
                    {item.type}
                  </span>
                  <h3 className="mt-3 font-serif text-xl font-bold leading-snug text-ink group-hover:text-burgundy">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 flex-1 font-sans text-sm leading-relaxed text-ink-soft">
                    {item.summary}
                  </p>
                  <div className="mt-5 flex items-center justify-between border-t border-ivory-line pt-3 font-mono text-[11px] text-ink-muted">
                    <span>{formatDate(item.publishedAt || item.createdAt)}</span>
                    <span>{item.readingTimeMinutes} min</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured Lab Environments */}
      <section className="border-t border-ivory-line py-16">
        <div className="editorial-container">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ivory-line pb-4">
            <div>
              <p className="mono-eyebrow text-burgundy">// Hands-on Practice</p>
              <h2 className="mt-1 font-serif text-3xl font-black tracking-tight text-ink">
                Featured Lab Environments
              </h2>
            </div>
            <Link
              to="/labs"
              className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-burgundy hover:text-ink"
            >
              View Lab Catalogue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {labs.length === 0 ? (
            <p className="mt-8 font-mono text-xs text-ink-muted">// No labs published yet.</p>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {labs.map((lab) => (
                <Link
                  key={lab._id}
                  to={`/labs/${lab.slug}`}
                  className="group flex flex-col justify-between border border-ivory-line bg-ivory-soft p-6 transition-colors hover:border-ink"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em]">
                      <span className="text-burgundy">{lab.category}</span>
                      <span className="border border-ink/25 px-2 py-0.5 text-ink">
                        {lab.difficulty}
                      </span>
                    </div>
                    <h3 className="mt-3 font-serif text-2xl font-bold text-ink group-hover:text-burgundy">
                      {lab.name}
                    </h3>
                    <p className="mt-2 font-sans text-sm leading-relaxed text-ink-soft">
                      {lab.description}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-ivory-line pt-3 font-mono text-[11px] text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {lab.estimatedMinutes} min
                    </span>
                    <span>{lab.tasks?.length || 0} tasks</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Learning Paths */}
      <section className="border-t border-ivory-line bg-ivory-deep/45 py-16">
        <div className="editorial-container">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ivory-line pb-4">
            <div>
              <p className="mono-eyebrow text-burgundy">// Structured Curriculum</p>
              <h2 className="mt-1 font-serif text-3xl font-black tracking-tight text-ink">
                Learning Paths
              </h2>
            </div>
            <Link
              to="/learning"
              className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-burgundy hover:text-ink"
            >
              Explore All Paths <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {learningPaths.length === 0 ? (
            <p className="mt-8 font-mono text-xs text-ink-muted">
              // No learning paths published yet.
            </p>
          ) : (
            <div className="mt-8 divide-y divide-ivory-line border-b border-ivory-line">
              {learningPaths.map((path, idx) => (
                <Link
                  key={path._id}
                  to={`/learning/${path.slug}`}
                  className="group grid items-center gap-4 py-6 transition-colors hover:bg-ivory-soft/60 md:grid-cols-12 md:px-4"
                >
                  <div className="font-mono text-2xl font-semibold text-burgundy md:col-span-1">
                    {String(idx + 1).padStart(2, '0')}
                  </div>
                  <div className="md:col-span-7">
                    <h3 className="font-serif text-2xl font-bold text-ink group-hover:text-burgundy">
                      {path.title}
                    </h3>
                    <p className="mt-1 font-sans text-sm text-ink-soft">{path.description}</p>
                  </div>
                  <div className="flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-wider text-ink-muted md:col-span-4 md:justify-end">
                    <span>{path.difficulty}</span>
                    <span>·</span>
                    <span>{path.moduleCount ?? path.modules?.length ?? 0} modules</span>
                    <span>·</span>
                    <span>{path.estimatedHours}h</span>
                    <ArrowRight className="h-4 w-4 text-ink group-hover:translate-x-1 group-hover:text-burgundy" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* About Vishnu Teaser */}
      <section className="border-t border-ivory-line py-16">
        <div className="editorial-container">
          <div className="grid items-center gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <div className="aspect-[4/4.2] overflow-hidden border border-ink bg-ivory-deep">
                <img
                  src={profile?.heroPortraitUrl || '/images/vishnu.png'}
                  alt={profile?.fullName || 'Vishnu Hidesh'}
                  className="h-full w-full object-cover object-top grayscale contrast-125"
                />
              </div>
            </div>
            <div className="md:col-span-8">
              <p className="mono-eyebrow text-burgundy">// About the Author</p>
              <h2 className="mt-2 font-serif text-4xl font-black tracking-tight text-ink">
                {profile?.fullName || 'Vishnu Hidesh'}
              </h2>
              <p className="mt-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                {profile?.designation || 'Cybersecurity Researcher · Trainer · Educator'}
              </p>
              <p className="mt-5 max-w-2xl font-sans text-base leading-relaxed text-ink-soft">
                {profile?.aboutLead ||
                  'Independent cybersecurity publication, structured technical knowledge base, and hands-on lab platform maintained by Vishnu Hidesh.'}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/about" className="btn-outline">
                  Read Full Profile <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <NewsletterSection />
      <Footer profile={profile} />
    </div>
  );
}
