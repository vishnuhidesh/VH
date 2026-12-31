import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, FileText, FlaskConical, Layers, BookOpen, GraduationCap, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';

export function SearchModal({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults(null);
      return;
    }
    if (query.trim().length < 2) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.get(`/search?q=${encodeURIComponent(query.trim())}`);
        setResults(data.results);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const groups = results
    ? [
        { label: 'Notes', icon: BookOpen, items: results.notes, to: (i) => `/notes/${i.slug}`, titleKey: 'title' },
        { label: 'Articles', icon: FileText, items: results.articles, to: (i) => `/articles/${i.slug}`, titleKey: 'title' },
        { label: 'Research', icon: Layers, items: results.research, to: (i) => `/research/${i.slug}`, titleKey: 'title' },
        { label: 'Builds', icon: FlaskConical, items: results.labs, to: (i) => `/labs/${i.slug}`, titleKey: 'name' },
        { label: 'Learning Paths', icon: GraduationCap, items: results.learningPaths, to: (i) => `/learning/${i.slug}`, titleKey: 'title' }
      ].filter((g) => g.items?.length)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/60 px-4 pt-20 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search platform"
    >
      <div
        className="w-full max-w-2xl border border-ink bg-ivory shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-ivory-line px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-burgundy" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, labs, research, articles, learning paths..."
            className="w-full bg-transparent font-sans text-sm text-ink placeholder:text-ink-faint focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 text-ink-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-5 py-4">
          {query.trim().length < 2 && (
            <p className="font-mono text-xs text-ink-muted">
              // Type at least 2 characters to search across the publication.
            </p>
          )}
          {loading && (
            <p className="font-mono text-xs text-ink-muted">Searching index...</p>
          )}
          {!loading && results && groups.length === 0 && (
            <p className="font-mono text-xs text-ink-muted">No published entries matched &ldquo;{query}&rdquo;.</p>
          )}
          {!loading && groups.length > 0 && (
            <div className="space-y-5">
              {groups.map(({ label, icon: Icon, items, to, titleKey }) => (
                <div key={label}>
                  <div className="mb-2 flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-burgundy">
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </div>
                  <div className="divide-y divide-ivory-line border-t border-b border-ivory-line">
                    {items.map((item) => (
                      <Link
                        key={item._id}
                        to={to(item)}
                        onClick={onClose}
                        className="group flex items-center justify-between py-2.5 transition-colors hover:bg-ivory-deep/60 px-2"
                      >
                        <div className="min-w-0 pr-3">
                          <div className="truncate font-serif text-sm font-bold text-ink group-hover:text-burgundy">
                            {item[titleKey]}
                          </div>
                          {(item.category || item.type || item.difficulty) && (
                            <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                              {item.category || item.type || item.difficulty}
                            </div>
                          )}
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-faint group-hover:text-burgundy" />
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
