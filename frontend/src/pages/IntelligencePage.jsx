import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  Search,
  ShieldAlert,
  Newspaper,
  Bug,
  Radar
} from 'lucide-react';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Radar },
  { id: 'news', label: 'Security News', icon: Newspaper },
  { id: 'cves', label: 'Vulnerability Watch', icon: Bug },
  { id: 'kev', label: 'Exploited (KEV)', icon: ShieldAlert }
];

const SEVERITIES = ['Critical', 'High', 'Medium', 'Low', 'Unknown'];
const PUBLISHERS = ['The Hacker News', 'BleepingComputer'];

export function SeverityBadge({ severity = 'Unknown', score = null }) {
  const styles = {
    Critical: 'bg-burgundy text-ivory-soft border-burgundy',
    High: 'bg-burgundy/10 text-burgundy border-burgundy/60',
    Medium: 'bg-ink/5 text-ink border-ink/40',
    Low: 'bg-ivory text-ink-soft border-ivory-line',
    Unknown: 'bg-ivory text-ink-muted border-ivory-line'
  };
  const cls = styles[severity] || styles.Unknown;
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] ${cls}`}
    >
      <span>{severity}</span>
      {typeof score === 'number' && <span className="opacity-85">{score.toFixed(1)}</span>}
    </span>
  );
}

function PaginationControls({ pagination, onPage }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="mt-8 flex items-center justify-between border-t border-ivory-line pt-5 font-mono text-xs">
      <button
        type="button"
        disabled={!pagination.hasPrev}
        onClick={() => onPage(pagination.page - 1)}
        className="btn-outline"
      >
        Previous
      </button>
      <span className="text-ink-muted">
        Page {pagination.page} of {pagination.totalPages} ({pagination.total} records)
      </span>
      <button
        type="button"
        disabled={!pagination.hasNext}
        onClick={() => onPage(pagination.page + 1)}
        className="btn-outline"
      >
        Next
      </button>
    </div>
  );
}

function ProviderStatusBar({ providers = [], isAdmin, onSyncAll }) {
  if (!providers.length) return null;
  const statusColor = (status) => {
    if (status === 'healthy') return 'bg-ink';
    if (status === 'degraded') return 'bg-burgundy';
    return 'bg-ivory-line';
  };

  return (
    <div className="border-b border-ivory-line bg-ivory-soft/70">
      <div className="editorial-container flex flex-wrap items-center justify-between gap-4 py-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
          <span className="font-semibold text-burgundy">// Sources</span>
          {providers.map((p) => (
            <span key={p.providerKey} className="inline-flex items-center gap-1.5" title={p.latestError || `Last sync: ${p.lastSuccessAt ? new Date(p.lastSuccessAt).toUTCString() : 'Never'}`}>
              <span className={`h-1.5 w-1.5 ${statusColor(p.status)}`} />
              <span className="text-ink">{p.label}</span>
              <span className="opacity-70">({p.status})</span>
            </span>
          ))}
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onSyncAll}
            className="inline-flex items-center gap-1.5 border border-ink/30 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink transition-colors hover:bg-ink hover:text-ivory-soft"
          >
            <RefreshCw className="h-3 w-3" /> Sync Feeds
          </button>
        )}
      </div>
    </div>
  );
}

export function IntelligencePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();

  const activeTab = TABS.some((t) => t.id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'overview';
  const q = searchParams.get('q') || '';
  const publisher = searchParams.get('publisher') || '';
  const severity = searchParams.get('severity') || '';
  const inKev = searchParams.get('inKev') === 'true';
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  useEffect(() => {
    document.title = 'News — Cybersecurity Headlines, CVEs & KEV | VH.';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'Aggregated cybersecurity news, NVD CVE vulnerability watch, and CISA Known Exploited Vulnerabilities curated on VH.'
      );
    }
  }, []);

  const updateParams = (updates, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v === '' || v === null || v === undefined || v === false) next.delete(k);
      else next.set(k, String(v));
    }
    if (resetPage) next.delete('page');
    setSearchParams(next);
  };

  const switchTab = (tabId) => {
    setSearchParams(tabId === 'overview' ? {} : { tab: tabId });
  };

  const overviewQuery = useQuery({
    queryKey: ['intel-overview'],
    queryFn: () => api.get('/intelligence/overview'),
    staleTime: 60 * 1000
  });

  const newsQs = new URLSearchParams({ page: String(page), limit: '15' });
  if (q) newsQs.set('q', q);
  if (publisher) newsQs.set('publisher', publisher);
  if (from) newsQs.set('from', from);
  if (to) newsQs.set('to', to);

  const newsQuery = useQuery({
    queryKey: ['intel-news', newsQs.toString()],
    queryFn: () => api.get(`/intelligence/news?${newsQs.toString()}`),
    enabled: activeTab === 'news',
    staleTime: 60 * 1000
  });

  const cveQs = new URLSearchParams({ page: String(page), limit: '15' });
  if (q) cveQs.set('q', q);
  if (severity) cveQs.set('severity', severity);
  if (inKev) cveQs.set('inKev', 'true');
  if (from) cveQs.set('from', from);
  if (to) cveQs.set('to', to);

  const cveQuery = useQuery({
    queryKey: ['intel-cves', cveQs.toString()],
    queryFn: () => api.get(`/intelligence/vulnerabilities?${cveQs.toString()}`),
    enabled: activeTab === 'cves',
    staleTime: 60 * 1000
  });

  const kevQs = new URLSearchParams({ page: String(page), limit: '15' });
  if (q) kevQs.set('q', q);

  const kevQuery = useQuery({
    queryKey: ['intel-kev', kevQs.toString()],
    queryFn: () => api.get(`/intelligence/kev?${kevQs.toString()}`),
    enabled: activeTab === 'kev',
    staleTime: 60 * 1000
  });

  const handleSyncAll = async () => {
    try {
      await api.post('/admin/intelligence/sync', {});
      await queryClient.invalidateQueries({ queryKey: ['intel-overview'] });
      await queryClient.invalidateQueries({ queryKey: ['intel-news'] });
      await queryClient.invalidateQueries({ queryKey: ['intel-cves'] });
      await queryClient.invalidateQueries({ queryKey: ['intel-kev'] });
    } catch {
      // Errors surfaced via source health bar
    }
  };

  const overview = overviewQuery.data;

  return (
    <div className="bg-ivory text-ink">
      {/* Masthead */}
      <section className="border-b border-ink">
        <div className="editorial-container py-12 md:py-14">
          <p className="mono-eyebrow text-burgundy">// Live Security Briefing &amp; Feeds</p>
          <div className="mt-2 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h1 className="font-serif text-4xl font-black tracking-tight text-ink sm:text-5xl">
                News
              </h1>
              <p className="mt-3 max-w-2xl font-sans text-base leading-relaxed text-ink-soft">
                Curated, source-attributed cybersecurity news, NIST NVD vulnerability tracking, and
                CISA Known Exploited Vulnerabilities — ingested directly from primary feeds.
              </p>
            </div>
            {overview?.counts && (
              <div className="flex shrink-0 gap-6 border-l border-ivory-line pl-6 font-mono text-xs">
                <div>
                  <div className="text-xl font-bold text-ink">{overview.counts.news}</div>
                  <div className="text-[10px] uppercase tracking-wider text-ink-muted">News</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-ink">{overview.counts.vulnerabilities}</div>
                  <div className="text-[10px] uppercase tracking-wider text-ink-muted">CVEs</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-burgundy">{overview.counts.kev}</div>
                  <div className="text-[10px] uppercase tracking-wider text-ink-muted">KEV</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <ProviderStatusBar
        providers={overview?.providers}
        isAdmin={isAdmin}
        onSyncAll={handleSyncAll}
      />

      {/* Tab Bar */}
      <div className="border-b border-ivory-line bg-ivory">
        <div className="editorial-container flex gap-1 overflow-x-auto">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => switchTab(id)}
              className={`relative shrink-0 px-4 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                activeTab === id
                  ? 'text-burgundy after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-burgundy'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="editorial-container py-12">
        {/* === OVERVIEW TAB === */}
        {activeTab === 'overview' && (
          <div className="space-y-16">
            {overviewQuery.isLoading ? (
              <p className="py-16 text-center font-mono text-xs text-ink-muted">
                // Loading intelligence briefing...
              </p>
            ) : (
              <>
                {/* Headlines + Recent CVEs asymmetric grid */}
                <div className="grid gap-12 lg:grid-cols-12">
                  {/* Left: Security Headlines */}
                  <section className="lg:col-span-7 lg:border-r lg:border-ivory-line lg:pr-10">
                    <div className="flex items-end justify-between border-b border-ink pb-3">
                      <h2 className="font-serif text-2xl font-black text-ink">
                        Latest Security Headlines
                      </h2>
                      <button
                        type="button"
                        onClick={() => switchTab('news')}
                        className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-burgundy hover:text-ink"
                      >
                        All News <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {!overview?.news?.length ? (
                      <p className="py-10 font-mono text-xs text-ink-muted">
                        // No news articles synchronized yet. Feed sync runs automatically after startup.
                      </p>
                    ) : (
                      <div className="divide-y divide-ivory-line">
                        {overview.news.map((item) => (
                          <article key={item._id} className="group py-5">
                            <a
                              href={item.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block"
                            >
                              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                                <span className="font-semibold text-burgundy">{item.publisher}</span>
                                <span>·</span>
                                <span>{formatDate(item.publishedAt)}</span>
                              </div>
                              <h3 className="mt-1.5 flex items-start justify-between gap-3 font-serif text-xl font-bold leading-snug text-ink group-hover:text-burgundy">
                                <span>{item.title}</span>
                                <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-ink-faint group-hover:text-burgundy" />
                              </h3>
                              {item.description && (
                                <p className="mt-1.5 line-clamp-2 font-sans text-sm leading-relaxed text-ink-soft">
                                  {item.description}
                                </p>
                              )}
                            </a>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Right: Recent Vulnerabilities */}
                  <section className="lg:col-span-5">
                    <div className="flex items-end justify-between border-b border-ink pb-3">
                      <h2 className="font-serif text-2xl font-black text-ink">
                        Vulnerability Watch
                      </h2>
                      <button
                        type="button"
                        onClick={() => switchTab('cves')}
                        className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-burgundy hover:text-ink"
                      >
                        All CVEs <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {!overview?.vulnerabilities?.length ? (
                      <p className="py-10 font-mono text-xs text-ink-muted">
                        // No NVD CVE records synchronized yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-ivory-line">
                        {overview.vulnerabilities.map((cve) => (
                          <article key={cve._id} className="py-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Link
                                to={`/intelligence/cve/${encodeURIComponent(cve.cveId)}`}
                                className="font-mono text-sm font-semibold text-ink hover:text-burgundy"
                              >
                                {cve.cveId}
                              </Link>
                              <div className="flex items-center gap-1.5">
                                {cve.isInKev && (
                                  <span className="bg-ink px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-ivory-soft">
                                    KEV
                                  </span>
                                )}
                                <SeverityBadge severity={cve.severity} score={cve.cvssScore} />
                              </div>
                            </div>
                            <p className="mt-1.5 line-clamp-2 font-sans text-xs leading-relaxed text-ink-soft">
                              {cve.description}
                            </p>
                            <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-ink-muted">
                              <span>{formatDate(cve.publishedAt)}</span>
                              <a
                                href={cve.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 hover:text-burgundy"
                              >
                                NVD <ArrowUpRight className="h-3 w-3" />
                              </a>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                {/* CISA KEV Recent Exploited Strip */}
                <section className="border-t border-ivory-line pt-12">
                  <div className="flex items-end justify-between border-b border-ink pb-3">
                    <div>
                      <p className="mono-eyebrow text-burgundy">// Active Exploitation · CISA</p>
                      <h2 className="mt-1 font-serif text-2xl font-black text-ink">
                        Recently Added to KEV Catalog
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => switchTab('kev')}
                      className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-burgundy hover:text-ink"
                    >
                      View KEV <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {!overview?.kev?.length ? (
                    <p className="py-8 font-mono text-xs text-ink-muted">
                      // No CISA KEV entries synchronized yet.
                    </p>
                  ) : (
                    <div className="mt-4 overflow-x-auto border border-ivory-line bg-ivory-soft">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-ink font-mono text-[10px] uppercase tracking-wider text-ivory-soft">
                          <tr>
                            <th className="px-4 py-3">CVE</th>
                            <th className="px-4 py-3">Vulnerability</th>
                            <th className="px-4 py-3">Vendor / Product</th>
                            <th className="px-4 py-3">Added</th>
                            <th className="px-4 py-3 text-right">Reference</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-ivory-line">
                          {overview.kev.map((item) => (
                            <tr key={item._id} className="hover:bg-ivory">
                              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold">
                                <Link
                                  to={`/intelligence/cve/${encodeURIComponent(item.cveId)}`}
                                  className="text-burgundy hover:underline"
                                >
                                  {item.cveId}
                                </Link>
                              </td>
                              <td className="px-4 py-3 font-serif font-bold text-ink">
                                {item.vulnerabilityName}
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-ink-soft">
                                {item.vendorProject} / {item.product}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink-muted">
                                {formatDate(item.dateAdded)}
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-xs">
                                <a
                                  href={item.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-ink hover:text-burgundy"
                                >
                                  CISA <ArrowUpRight className="h-3 w-3" />
                                </a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        )}

        {/* === SECURITY NEWS TAB === */}
        {activeTab === 'news' && (
          <div>
            <div className="grid gap-3 border-b border-ivory-line pb-6 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => updateParams({ q: e.target.value })}
                  placeholder="Search security headlines..."
                  className="editorial-input pl-9"
                />
              </div>
              <select
                value={publisher}
                onChange={(e) => updateParams({ publisher: e.target.value })}
                className="editorial-input md:col-span-3"
              >
                <option value="">All Publishers</option>
                {PUBLISHERS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <input
                type="date"
                value={from}
                onChange={(e) => updateParams({ from: e.target.value })}
                aria-label="From date"
                className="editorial-input font-mono text-xs md:col-span-2"
              />
              <input
                type="date"
                value={to}
                onChange={(e) => updateParams({ to: e.target.value })}
                aria-label="To date"
                className="editorial-input font-mono text-xs md:col-span-2"
              />
            </div>

            {newsQuery.isLoading ? (
              <p className="py-12 text-center font-mono text-xs text-ink-muted">// Loading news...</p>
            ) : !newsQuery.data?.items?.length ? (
              <p className="py-12 text-center font-mono text-xs text-ink-muted">
                // No news articles match the current filters.
              </p>
            ) : (
              <div className="divide-y divide-ivory-line">
                {newsQuery.data.items.map((item) => (
                  <article key={item._id} className="group py-6">
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                    >
                      <div className="flex flex-wrap items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                        <span className="font-semibold text-burgundy">{item.publisher}</span>
                        <span>·</span>
                        <span>{item.category}</span>
                        <span>·</span>
                        <span>{formatDate(item.publishedAt)}</span>
                      </div>
                      <h2 className="mt-2 flex items-start justify-between gap-4 font-serif text-2xl font-bold leading-snug text-ink group-hover:text-burgundy">
                        <span>{item.title}</span>
                        <ArrowUpRight className="mt-1.5 h-4 w-4 shrink-0 text-ink-faint group-hover:text-burgundy" />
                      </h2>
                      {item.description && (
                        <p className="mt-2 max-w-3xl font-sans text-sm leading-relaxed text-ink-soft">
                          {item.description}
                        </p>
                      )}
                      <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted group-hover:text-burgundy">
                        Read original article at {item.publisher}
                      </span>
                    </a>
                  </article>
                ))}
              </div>
            )}
            <PaginationControls
              pagination={newsQuery.data?.pagination}
              onPage={(p) => updateParams({ page: p }, false)}
            />
          </div>
        )}

        {/* === VULNERABILITY WATCH (NVD) TAB === */}
        {activeTab === 'cves' && (
          <div>
            <div className="grid gap-3 border-b border-ivory-line pb-6 md:grid-cols-12">
              <div className="relative md:col-span-4">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => updateParams({ q: e.target.value })}
                  placeholder="Search CVE ID, vendor, or keyword..."
                  className="editorial-input pl-9"
                />
              </div>
              <select
                value={severity}
                onChange={(e) => updateParams({ severity: e.target.value })}
                className="editorial-input md:col-span-2"
              >
                <option value="">All Severities</option>
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input
                type="date"
                value={from}
                onChange={(e) => updateParams({ from: e.target.value })}
                aria-label="From date"
                className="editorial-input font-mono text-xs md:col-span-2"
              />
              <input
                type="date"
                value={to}
                onChange={(e) => updateParams({ to: e.target.value })}
                aria-label="To date"
                className="editorial-input font-mono text-xs md:col-span-2"
              />
              <label className="flex items-center justify-center gap-2 border border-ivory-line bg-ivory-soft px-3 font-mono text-[11px] uppercase md:col-span-2">
                <input
                  type="checkbox"
                  checked={inKev}
                  onChange={(e) => updateParams({ inKev: e.target.checked })}
                  className="accent-burgundy"
                />
                KEV Only
              </label>
            </div>

            {cveQuery.isLoading ? (
              <p className="py-12 text-center font-mono text-xs text-ink-muted">// Loading CVEs...</p>
            ) : !cveQuery.data?.items?.length ? (
              <p className="py-12 text-center font-mono text-xs text-ink-muted">
                // No vulnerabilities match the current filters.
              </p>
            ) : (
              <div className="divide-y divide-ivory-line">
                {cveQuery.data.items.map((cve) => (
                  <article key={cve._id} className="py-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          to={`/intelligence/cve/${encodeURIComponent(cve.cveId)}`}
                          className="font-mono text-lg font-semibold text-ink hover:text-burgundy"
                        >
                          {cve.cveId}
                        </Link>
                        <SeverityBadge severity={cve.severity} score={cve.cvssScore} />
                        {cve.isInKev && (
                          <span className="bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ivory-soft">
                            In CISA KEV
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-ink-muted">
                        Published {formatDate(cve.publishedAt)}
                      </span>
                    </div>
                    <p className="mt-2.5 max-w-4xl font-sans text-sm leading-relaxed text-ink-soft">
                      {cve.description}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-1.5">
                        {(cve.affectedProducts || []).slice(0, 4).map((p, idx) => (
                          <span
                            key={idx}
                            className="border border-ivory-line bg-ivory-soft px-2 py-0.5 font-mono text-[10px] text-ink-soft"
                          >
                            {p.vendor} {p.product}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-4 font-mono text-[11px]">
                        <Link
                          to={`/intelligence/cve/${encodeURIComponent(cve.cveId)}`}
                          className="text-ink hover:text-burgundy"
                        >
                          Details
                        </Link>
                        <a
                          href={cve.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-burgundy hover:text-ink"
                        >
                          NVD Record <ArrowUpRight className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <PaginationControls
              pagination={cveQuery.data?.pagination}
              onPage={(p) => updateParams({ page: p }, false)}
            />
          </div>
        )}

        {/* === CISA KEV TAB === */}
        {activeTab === 'kev' && (
          <div>
            <div className="mb-6 flex flex-col gap-3 border-b border-ivory-line pb-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => updateParams({ q: e.target.value })}
                  placeholder="Search CVE, vendor, product, or name..."
                  className="editorial-input pl-9"
                />
              </div>
              <a
                href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-burgundy hover:text-ink"
              >
                Official CISA KEV Catalog <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {kevQuery.isLoading ? (
              <p className="py-12 text-center font-mono text-xs text-ink-muted">// Loading KEV catalog...</p>
            ) : !kevQuery.data?.items?.length ? (
              <p className="py-12 text-center font-mono text-xs text-ink-muted">
                // No KEV entries match the current query.
              </p>
            ) : (
              <div className="space-y-4">
                {kevQuery.data.items.map((item) => (
                  <article
                    key={item._id}
                    className="border border-ivory-line bg-ivory-soft p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          <Link
                            to={`/intelligence/cve/${encodeURIComponent(item.cveId)}`}
                            className="font-semibold text-burgundy hover:underline"
                          >
                            {item.cveId}
                          </Link>
                          <span className="text-ink-muted">·</span>
                          <span className="uppercase text-ink-soft">
                            {item.vendorProject} / {item.product}
                          </span>
                        </div>
                        <h2 className="mt-1 font-serif text-xl font-bold text-ink">
                          {item.vulnerabilityName}
                        </h2>
                      </div>
                      <div className="text-right font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        <div>Added {formatDate(item.dateAdded)}</div>
                        {item.dueDate && (
                          <div className="mt-0.5 text-burgundy">Due {formatDate(item.dueDate)}</div>
                        )}
                      </div>
                    </div>
                    <p className="mt-3 font-sans text-sm leading-relaxed text-ink-soft">
                      {item.shortDescription}
                    </p>
                    <div className="mt-4 border-l-2 border-burgundy bg-ivory px-4 py-2.5 text-xs text-ink-soft">
                      <span className="font-mono font-semibold uppercase tracking-wider text-burgundy">
                        Required Action:{' '}
                      </span>
                      {item.requiredAction}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-ink-muted">
                      <span>
                        Known Ransomware Use:{' '}
                        <strong className="text-ink">{item.knownRansomwareCampaignUse}</strong>
                      </span>
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-burgundy hover:text-ink"
                      >
                        CISA Entry <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <PaginationControls
              pagination={kevQuery.data?.pagination}
              onPage={(p) => updateParams({ page: p }, false)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
