import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Clock, Layers } from 'lucide-react';
import { api } from '../lib/api';

export function LearningPathsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['learning-paths'],
    queryFn: () => api.get('/learning-paths')
  });

  const paths = data?.items || [];

  return (
    <div className="editorial-container py-14">
      <div className="border-b border-ink pb-8">
        <p className="mono-eyebrow text-burgundy">// Guided Curriculum</p>
        <h1 className="mt-2 font-serif text-4xl font-black tracking-tight text-ink sm:text-5xl">
          Learning Paths
        </h1>
        <p className="mt-3 max-w-2xl font-sans text-base leading-relaxed text-ink-soft">
          Structured learning sequences combining technical notes, research articles, hands-on labs,
          and comprehension assessments with persistent progress tracking.
        </p>
      </div>

      {isLoading ? (
        <div className="py-16 text-center font-mono text-xs text-ink-muted">// Loading paths...</div>
      ) : paths.length === 0 ? (
        <div className="my-12 border border-ivory-line bg-ivory-soft p-12 text-center font-mono text-xs text-ink-muted">
          // No learning paths published yet.
        </div>
      ) : (
        <div className="mt-8 divide-y divide-ivory-line border-b border-ivory-line">
          {paths.map((path, idx) => {
            const pct = path.progress?.percentage || 0;
            return (
              <Link
                key={path._id}
                to={`/learning/${path.slug}`}
                className="group grid items-center gap-6 py-8 transition-colors hover:bg-ivory-soft/70 md:grid-cols-12 md:px-4"
              >
                <div className="font-mono text-3xl font-bold text-burgundy md:col-span-1">
                  {String(idx + 1).padStart(2, '0')}
                </div>
                <div className="md:col-span-7">
                  <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.12em]">
                    <span className="text-burgundy">{path.category}</span>
                    <span className="border border-ink/25 px-1.5 py-0.5 text-ink">
                      {path.difficulty}
                    </span>
                  </div>
                  <h2 className="mt-2 font-serif text-3xl font-bold text-ink group-hover:text-burgundy">
                    {path.title}
                  </h2>
                  <p className="mt-2 font-sans text-sm leading-relaxed text-ink-soft">
                    {path.description}
                  </p>
                  {pct > 0 && (
                    <div className="mt-3 max-w-xs">
                      <div className="h-1.5 w-full bg-ivory-deep">
                        <div className="h-full bg-burgundy" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="mt-1 block font-mono text-[10px] text-ink-muted">
                        {pct}% complete
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-ink-muted md:col-span-4 md:justify-end">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" />
                    {path.moduleCount ?? path.modules?.length ?? 0} modules
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {path.estimatedHours} hrs
                  </span>
                  <ArrowRight className="h-4 w-4 text-ink group-hover:translate-x-1 group-hover:text-burgundy" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
