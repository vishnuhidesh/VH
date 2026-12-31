import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';

export function ContentListPage({
  endpoint,
  detailPrefix,
  eyebrow,
  title,
  description,
  showTypeBadge = false,
  types = []
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [page, setPage] = useState(1);

  const queryParams = new URLSearchParams();
  queryParams.set('page', String(page));
  queryParams.set('limit', '12');
  if (search.trim()) queryParams.set('q', search.trim());
  if (category) queryParams.set('category', category);
  if (selectedType) queryParams.set('type', selectedType);

  const { data, isLoading } = useQuery({
    queryKey: [endpoint, page, search, category, selectedType],
    queryFn: () => api.get(`${endpoint}?${queryParams.toString()}`)
  });

  const { data: catData } = useQuery({
    queryKey: [`${endpoint}-categories`],
    queryFn: () => api.get(`${endpoint}/categories`)
  });

  const items = data?.items || [];
  const pagination = data?.pagination;
  const categories = catData?.categories || [];

  return (
    <div className="editorial-container py-14">
      <div className="border-b border-ink pb-8">
        <p className="mono-eyebrow text-burgundy">// {eyebrow}</p>
        <h1 className="mt-2 font-serif text-4xl font-black tracking-tight text-ink sm:text-5xl">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl font-sans text-base leading-relaxed text-ink-soft">
          {description}
        </p>
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-col gap-4 border-b border-ivory-line pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={`Filter ${title.toLowerCase()}...`}
            className="editorial-input pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCategory('');
              setSelectedType('');
              setPage(1);
            }}
            className={`border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
              !category && !selectedType
                ? 'border-ink bg-ink text-ivory-soft'
                : 'border-ivory-line bg-ivory-soft text-ink hover:border-ink'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => {
                setCategory(cat.name);
                setPage(1);
              }}
              className={`border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                category === cat.name
                  ? 'border-burgundy bg-burgundy text-ivory-soft'
                  : 'border-ivory-line bg-ivory-soft text-ink hover:border-ink'
              }`}
            >
              {cat.name} ({cat.count})
            </button>
          ))}
          {types.length > 0 && (
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                setPage(1);
              }}
              className="editorial-input w-auto py-1.5 font-mono text-[11px] uppercase"
            >
              <option value="">All Types</option>
              {types.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="py-16 text-center font-mono text-xs text-ink-muted">// Loading entries...</div>
      ) : items.length === 0 ? (
        <div className="my-12 border border-ivory-line bg-ivory-soft p-12 text-center">
          <p className="font-mono text-xs text-ink-muted">
            // No published entries found matching your filter.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link
              key={item._id}
              to={`${detailPrefix}/${item.slug}`}
              className="group flex flex-col border border-ivory-line bg-ivory-soft transition-colors hover:border-ink"
            >
              {item.coverImage && (
                <div className="aspect-[16/9] overflow-hidden border-b border-ivory-line bg-ink">
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    className="h-full w-full object-cover grayscale contrast-[1.15] transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              )}
              <div className="flex flex-1 flex-col p-6">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em]">
                  <span className="text-burgundy">{showTypeBadge ? item.type : item.category}</span>
                  {item.severity && item.severity !== 'n/a' && (
                    <span className="border border-ink/30 px-1.5 py-0.5 text-ink">
                      {item.severity}
                    </span>
                  )}
                </div>
                <h2 className="mt-2.5 font-serif text-xl font-bold leading-snug text-ink group-hover:text-burgundy">
                  {item.title}
                </h2>
                <p className="mt-2 flex-1 font-sans text-sm leading-relaxed text-ink-soft">
                  {item.summary}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-ivory-line pt-3 font-mono text-[11px] text-ink-muted">
                  <span>{formatDate(item.publishedAt || item.createdAt)}</span>
                  <span className="inline-flex items-center gap-1 group-hover:text-burgundy">
                    {item.readingTimeMinutes} min
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="mt-10 flex items-center justify-between border-t border-ivory-line pt-6 font-mono text-xs">
          <button
            type="button"
            disabled={!pagination.hasPrev}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="btn-outline"
          >
            Previous
          </button>
          <span className="text-ink-muted">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={!pagination.hasNext}
            onClick={() => setPage((p) => p + 1)}
            className="btn-outline"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
