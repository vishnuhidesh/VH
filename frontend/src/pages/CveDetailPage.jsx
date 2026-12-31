import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, ShieldAlert } from 'lucide-react';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import { SeverityBadge } from './IntelligencePage';

export function CveDetailPage() {
  const { cveId } = useParams();
  const normalizedId = String(cveId || '').toUpperCase();

  const { data, isLoading, error } = useQuery({
    queryKey: ['intel-cve-detail', normalizedId],
    queryFn: () => api.get(`/intelligence/vulnerabilities/${encodeURIComponent(normalizedId)}`)
  });

  useEffect(() => {
    document.title = `${normalizedId} — News & Vulnerability Watch | VH.`;
  }, [normalizedId]);

  if (isLoading) {
    return (
      <div className="editorial-container py-20 text-center font-mono text-xs text-ink-muted">
        // Loading record for {normalizedId}...
      </div>
    );
  }

  if (error || (!data?.vulnerability && !data?.kev)) {
    return (
      <div className="editorial-container py-20 text-center">
        <p className="mono-eyebrow text-burgundy">// 404 NOT INDEXED</p>
        <h1 className="mt-2 font-serif text-3xl font-bold">{normalizedId} not found.</h1>
        <p className="mt-2 text-sm text-ink-soft">
          This CVE may fall outside the recent synchronization window.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/intelligence?tab=cves" className="btn-outline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Vulnerability Watch
          </Link>
          <a
            href={`https://nvd.nist.gov/vuln/detail/${encodeURIComponent(normalizedId)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
          >
            View on NVD <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    );
  }

  const vuln = data.vulnerability;
  const kev = data.kev;

  return (
    <article className="editorial-container py-12">
      <Link
        to="/intelligence?tab=cves"
        className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-burgundy"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to News
      </Link>

      <header className="mt-6 border-b border-ink pb-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="mono-eyebrow text-burgundy">// Vulnerability Record</span>
          {vuln && <SeverityBadge severity={vuln.severity} score={vuln.cvssScore} />}
          {kev && (
            <span className="inline-flex items-center gap-1 bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ivory-soft">
              <ShieldAlert className="h-3 w-3 text-burgundy-bright" /> Actively Exploited (CISA KEV)
            </span>
          )}
        </div>

        <h1 className="mt-3 font-mono text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          {normalizedId}
        </h1>

        {kev?.vulnerabilityName && (
          <p className="mt-2 font-serif text-2xl font-bold text-ink-soft">
            {kev.vulnerabilityName}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-6 font-mono text-xs text-ink-muted">
          {vuln?.publishedAt && <span>Published: {formatDate(vuln.publishedAt)}</span>}
          {vuln?.modifiedAt && <span>Modified: {formatDate(vuln.modifiedAt)}</span>}
          {vuln?.cvssVersion && <span>CVSS v{vuln.cvssVersion}</span>}
        </div>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <section>
            <h2 className="font-serif text-2xl font-bold text-ink">Description</h2>
            <p className="mt-3 font-sans text-base leading-relaxed text-ink-soft">
              {vuln?.description || kev?.shortDescription}
            </p>
          </section>

          {kev && (
            <section className="border border-ink bg-ivory-soft p-6">
              <p className="mono-eyebrow text-burgundy">// CISA Known Exploited Vulnerability</p>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Vendor / Product</dt>
                  <dd className="mt-1 font-medium text-ink">{kev.vendorProject} — {kev.product}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Date Added / Due</dt>
                  <dd className="mt-1 font-mono text-xs text-ink">
                    {formatDate(kev.dateAdded)}{kev.dueDate ? ` · Due ${formatDate(kev.dueDate)}` : ''}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Required Remediation Action</dt>
                  <dd className="mt-1 leading-relaxed text-ink-soft">{kev.requiredAction}</dd>
                </div>
              </dl>
              <a
                href={kev.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-dark mt-5"
              >
                Official CISA Advisory <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </section>
          )}

          {vuln?.affectedProducts?.length > 0 && (
            <section>
              <h2 className="font-serif text-2xl font-bold text-ink">Affected Products (CPE)</h2>
              <div className="mt-4 overflow-x-auto border border-ivory-line bg-ivory-soft">
                <table className="w-full text-left text-xs">
                  <thead className="bg-ink font-mono text-[10px] uppercase text-ivory-soft">
                    <tr>
                      <th className="px-4 py-2.5">Vendor</th>
                      <th className="px-4 py-2.5">Product</th>
                      <th className="px-4 py-2.5">CPE Criteria</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-line font-mono">
                    {vuln.affectedProducts.map((p, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-2.5 text-ink">{p.vendor}</td>
                        <td className="px-4 py-2.5 text-ink">{p.product}</td>
                        <td className="px-4 py-2.5 text-ink-muted">{p.criteria}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-6 lg:col-span-4">
          {vuln?.vectorString && (
            <div className="border border-ivory-line bg-ivory-soft p-5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-burgundy">CVSS Vector</p>
              <code className="mt-2 block break-all font-mono text-[11px] text-ink">
                {vuln.vectorString}
              </code>
            </div>
          )}

          <div className="border border-ivory-line bg-ivory-soft p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink">
              Primary Sources
            </p>
            <div className="mt-3 space-y-2 font-mono text-xs">
              <a
                href={`https://nvd.nist.gov/vuln/detail/${encodeURIComponent(normalizedId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between border border-ivory-line bg-ivory px-3 py-2 text-burgundy hover:border-ink"
              >
                NIST NVD Record <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              {(vuln?.references || []).slice(0, 5).map((url, idx) => (
                <a
                  key={idx}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate border border-ivory-line bg-ivory px-3 py-2 text-ink-soft hover:border-ink hover:text-ink"
                  title={url}
                >
                  {url}
                </a>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
}
