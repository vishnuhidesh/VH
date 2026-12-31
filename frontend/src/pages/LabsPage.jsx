import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Clock, CheckCircle2, Search, ArrowRight, Server } from 'lucide-react';
import { api } from '../lib/api';

const LAB_CATEGORIES = [
  'Active Directory',
  'Web Application Security',
  'Linux',
  'Windows',
  'Network Security',
  'Digital Forensics',
  'Detection Engineering',
  'Privilege Escalation'
];

const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

export function LabsPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');

  const params = new URLSearchParams();
  if (search.trim()) params.set('q', search.trim());
  if (category) params.set('category', category);
  if (difficulty) params.set('difficulty', difficulty);

  const { data, isLoading } = useQuery({
    queryKey: ['labs', search, category, difficulty],
    queryFn: () => api.get(`/labs?${params.toString()}`)
  });

  const labs = data?.items || [];

  return (
    <div className="editorial-container py-14">
      <div className="border-b border-ink pb-8">
        <p className="mono-eyebrow text-burgundy">// Practical Security Environments</p>
        <h1 className="mt-2 font-serif text-4xl font-black tracking-tight text-ink sm:text-5xl">
          Hands-on Labs
        </h1>
        <p className="mt-3 max-w-2xl font-sans text-base leading-relaxed text-ink-soft">
          Task-driven cybersecurity exercises across Active Directory, web security, Linux, Windows,
          forensics, and detection engineering. Architected for future isolated container sandboxes.
        </p>
        <div className="mt-5 inline-flex items-center gap-2 border border-ivory-line bg-ivory-deep/70 px-3 py-1.5 font-mono text-[11px] text-ink-soft">
          <Server className="h-3.5 w-3.5 text-burgundy" />
          Mode: Guided Task Labs · Disposable container orchestration planned on dedicated isolated runner
        </div>
      </div>

      {/* Filters */}
      <div className="mt-8 space-y-4 border-b border-ivory-line pb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search labs by topic, skill, or tag..."
              className="editorial-input pl-9"
            />
          </div>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="editorial-input w-full py-2 font-mono text-xs uppercase sm:w-48"
          >
            <option value="">All Difficulties</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory('')}
            className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider ${
              !category
                ? 'border-ink bg-ink text-ivory-soft'
                : 'border-ivory-line bg-ivory-soft text-ink hover:border-ink'
            }`}
          >
            All Categories
          </button>
          {LAB_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                category === cat
                  ? 'border-burgundy bg-burgundy text-ivory-soft'
                  : 'border-ivory-line bg-ivory-soft text-ink hover:border-ink'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Catalogue */}
      {isLoading ? (
        <div className="py-16 text-center font-mono text-xs text-ink-muted">// Loading labs...</div>
      ) : labs.length === 0 ? (
        <div className="my-12 border border-ivory-line bg-ivory-soft p-12 text-center">
          <p className="font-mono text-xs text-ink-muted">
            // No labs match the current selection.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {labs.map((lab) => {
            const pct = lab.progress?.percentage || 0;
            return (
              <Link
                key={lab._id}
                to={`/labs/${lab.slug}`}
                className="group flex flex-col justify-between border border-ivory-line bg-ivory-soft p-6 transition-colors hover:border-ink"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em]">
                    <span className="font-semibold text-burgundy">{lab.category}</span>
                    <span className="border border-ink/30 px-2 py-0.5 text-ink">
                      {lab.difficulty}
                    </span>
                  </div>
                  <h2 className="mt-3 font-serif text-2xl font-bold text-ink group-hover:text-burgundy">
                    {lab.name}
                  </h2>
                  <p className="mt-2 font-sans text-sm leading-relaxed text-ink-soft">
                    {lab.description}
                  </p>
                </div>

                <div className="mt-6">
                  {pct > 0 && (
                    <div className="mb-3">
                      <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          {pct === 100 && <CheckCircle2 className="h-3.5 w-3.5 text-burgundy" />}
                          Progress
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-ivory-deep">
                        <div className="h-full bg-burgundy transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-ivory-line pt-3 font-mono text-[11px] text-ink-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      {lab.estimatedMinutes} min · {lab.tasks?.length || 0} tasks
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-ink group-hover:text-burgundy">
                      Open Lab <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
