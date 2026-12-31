import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, Clock, Tag } from 'lucide-react';
import { api } from '../lib/api';
import { extractHeadings, formatDate } from '../lib/format';
import { MarkdownRenderer } from './MarkdownRenderer';

export function ContentDetailPage({ endpoint, listPath, listLabel, showType = false }) {
  const { slug } = useParams();

  const { data, isLoading, error } = useQuery({
    queryKey: [endpoint, slug],
    queryFn: () => api.get(`${endpoint}/${slug}`)
  });

  if (isLoading) {
    return (
      <div className="editorial-container py-20 text-center font-mono text-xs text-ink-muted">
        // Loading document...
      </div>
    );
  }

  if (error || !data?.item) {
    return (
      <div className="editorial-container py-20 text-center">
        <p className="mono-eyebrow text-burgundy">// 404 NOT FOUND</p>
        <h1 className="mt-2 font-serif text-3xl font-bold">Document not found.</h1>
        <Link to={listPath} className="btn-outline mt-6">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to {listLabel}
        </Link>
      </div>
    );
  }

  const item = data.item;
  const related = data.related || [];
  const headings = extractHeadings(item.content);

  return (
    <article className="editorial-container py-12">
      <Link
        to={listPath}
        className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-burgundy"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to {listLabel}
      </Link>

      <header className="mt-6 border-b border-ink pb-8">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]">
          <span className="text-burgundy">
            // {showType ? item.type : item.category}
            {item.subcategory ? ` / ${item.subcategory}` : ''}
          </span>
          {item.status === 'draft' && (
            <span className="border border-burgundy bg-burgundy/10 px-2 py-0.5 text-burgundy">
              Draft
            </span>
          )}
          {item.severity && item.severity !== 'n/a' && (
            <span className="border border-ink px-2 py-0.5 text-ink">
              Severity: {item.severity}
            </span>
          )}
        </div>

        <h1 className="mt-3 max-w-4xl font-serif text-4xl font-black leading-[1.1] tracking-tight text-ink sm:text-5xl">
          {item.title}
        </h1>

        {item.summary && (
          <p className="mt-4 max-w-3xl font-sans text-lg leading-relaxed text-ink-soft">
            {item.summary}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-5 font-mono text-xs text-ink-muted">
          <span className="font-semibold text-ink">{item.authorName || 'Vishnu Hidesh'}</span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(item.publishedAt || item.createdAt)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            {item.readingTimeMinutes} min read
          </span>
        </div>
      </header>

      {item.coverImage && (
        <div className="mt-8 aspect-[21/9] overflow-hidden border border-ivory-line bg-ink">
          <img
            src={item.coverImage}
            alt={item.title}
            className="h-full w-full object-cover grayscale contrast-[1.18]"
          />
        </div>
      )}

      <div className="mt-10 grid gap-12 lg:grid-cols-12">
        <div className={headings.length > 0 ? 'lg:col-span-9' : 'lg:col-span-10'}>
          <MarkdownRenderer content={item.content} />

          {item.tags?.length > 0 && (
            <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-ivory-line pt-6">
              <Tag className="h-3.5 w-3.5 text-burgundy" />
              {item.tags.map((t) => (
                <span
                  key={t}
                  className="border border-ivory-line bg-ivory-deep/70 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-ink-soft"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Table of Contents */}
        {headings.length > 0 && (
          <aside className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-8 border-l-2 border-burgundy pl-4">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-burgundy">
                On this page
              </p>
              <nav className="mt-3 space-y-2">
                {headings.map((h) => (
                  <a
                    key={h.id}
                    href={`#${h.id}`}
                    className={`block font-sans text-xs leading-snug text-ink-muted hover:text-burgundy ${
                      h.level === 3 ? 'pl-3' : 'font-medium text-ink-soft'
                    }`}
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </div>
          </aside>
        )}
      </div>

      {/* Related entries */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-ink pt-10">
          <h2 className="font-serif text-2xl font-bold text-ink">Related Reading</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {related.map((rel) => (
              <Link
                key={rel._id}
                to={`${listPath}/${rel.slug}`}
                className="group border border-ivory-line bg-ivory-soft p-5 hover:border-ink"
              >
                <span className="font-mono text-[10px] uppercase tracking-wider text-burgundy">
                  {rel.type || rel.category}
                </span>
                <h3 className="mt-2 font-serif text-lg font-bold text-ink group-hover:text-burgundy">
                  {rel.title}
                </h3>
                <p className="mt-1.5 font-mono text-[11px] text-ink-muted">
                  {rel.readingTimeMinutes} min read
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
