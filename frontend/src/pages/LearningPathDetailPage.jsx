import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, BookOpen, CheckCircle2, FileText, FlaskConical } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export function LearningPathDetailPage() {
  const { slug } = useParams();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizResult, setQuizResult] = useState({});
  const [notice, setNotice] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['learning-path', slug],
    queryFn: () => api.get(`/learning-paths/${slug}`)
  });

  if (isLoading) {
    return (
      <div className="editorial-container py-20 text-center font-mono text-xs text-ink-muted">
        // Loading learning path...
      </div>
    );
  }
  if (error || !data?.item) {
    return (
      <div className="editorial-container py-20 text-center">
        <p className="mono-eyebrow text-burgundy">// 404 NOT FOUND</p>
        <Link to="/learning" className="btn-outline mt-6">Back to Learning Paths</Link>
      </div>
    );
  }

  const path = data.item;
  const progress = data.progress || { completedModules: 0, totalModules: 0, percentage: 0 };

  const toggleComplete = async (mod) => {
    if (!isAuthenticated) {
      setNotice('Sign in to save your learning path progress.');
      return;
    }
    setNotice('');
    try {
      await api.post(`/learning-paths/${path._id}/modules/${mod._id}/complete`, {
        completed: !mod.completed
      });
      await queryClient.invalidateQueries({ queryKey: ['learning-path', slug] });
      await queryClient.invalidateQueries({ queryKey: ['learning-paths'] });
    } catch (err) {
      setNotice(err.message);
    }
  };

  const submitAssessment = async (mod) => {
    if (!isAuthenticated) {
      setNotice('Sign in to submit module assessments.');
      return;
    }
    const answers = mod.assessment.map((_, idx) => selectedAnswers[`${mod._id}-${idx}`] ?? -1);
    try {
      const res = await api.post(`/learning-paths/${path._id}/assessments/${mod._id}/submit`, {
        answers
      });
      setQuizResult((prev) => ({ ...prev, [mod._id]: res }));
      await queryClient.invalidateQueries({ queryKey: ['learning-path', slug] });
    } catch (err) {
      setNotice(err.message);
    }
  };

  return (
    <div className="editorial-container py-12">
      <Link
        to="/learning"
        className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-burgundy"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Learning Paths
      </Link>

      <header className="mt-6 border-b border-ink pb-8">
        <p className="mono-eyebrow text-burgundy">
          // {path.category} · {path.difficulty} · {path.estimatedHours} hrs
        </p>
        <h1 className="mt-2 font-serif text-4xl font-black tracking-tight text-ink sm:text-5xl">
          {path.title}
        </h1>
        <p className="mt-3 max-w-3xl font-sans text-base leading-relaxed text-ink-soft">
          {path.description}
        </p>
        <div className="mt-6 max-w-xl">
          <div className="mb-1.5 flex justify-between font-mono text-[11px] uppercase">
            <span className="text-ink-muted">
              {progress.completedModules} / {progress.totalModules} modules completed
            </span>
            <span className="font-semibold text-burgundy">{progress.percentage}%</span>
          </div>
          <div className="h-2 bg-ivory-deep">
            <div className="h-full bg-burgundy transition-all" style={{ width: `${progress.percentage}%` }} />
          </div>
        </div>
        {notice && <p className="mt-3 font-mono text-xs text-burgundy">{notice}</p>}
      </header>

      <div className="mt-10 space-y-6">
        {path.modules.map((mod) => {
          const qr = quizResult[mod._id];
          return (
            <section key={mod._id} className="border border-ivory-line bg-ivory-soft p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ivory-line pb-4">
                <div>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-burgundy">
                    Module {String(mod.order).padStart(2, '0')} · {mod.estimatedMinutes} min
                  </span>
                  <h2 className="mt-1 font-serif text-2xl font-bold text-ink">{mod.title}</h2>
                  {mod.description && (
                    <p className="mt-1 text-sm text-ink-soft">{mod.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => toggleComplete(mod)}
                  className={mod.completed ? 'btn-dark' : 'btn-outline'}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {mod.completed ? 'Completed' : 'Mark Complete'}
                </button>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {mod.noteIds?.map((n) => (
                  <Link
                    key={n._id}
                    to={`/notes/${n.slug}`}
                    className="border border-ivory-line bg-ivory p-4 hover:border-ink"
                  >
                    <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-burgundy">
                      <BookOpen className="h-3 w-3" /> Note
                    </span>
                    <div className="mt-1.5 font-serif text-base font-bold text-ink">{n.title}</div>
                  </Link>
                ))}
                {mod.articleIds?.map((a) => (
                  <Link
                    key={a._id}
                    to={`/articles/${a.slug}`}
                    className="border border-ivory-line bg-ivory p-4 hover:border-ink"
                  >
                    <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-burgundy">
                      <FileText className="h-3 w-3" /> Article
                    </span>
                    <div className="mt-1.5 font-serif text-base font-bold text-ink">{a.title}</div>
                  </Link>
                ))}
                {mod.labIds?.map((l) => (
                  <Link
                    key={l._id}
                    to={`/labs/${l.slug}`}
                    className="border border-ivory-line bg-ivory p-4 hover:border-ink"
                  >
                    <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-burgundy">
                      <FlaskConical className="h-3 w-3" /> Lab
                    </span>
                    <div className="mt-1.5 font-serif text-base font-bold text-ink">{l.name}</div>
                  </Link>
                ))}
              </div>

              {mod.assessment?.length > 0 && (
                <div className="mt-6 border-t border-ivory-line pt-5">
                  <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-burgundy">
                    // Module Assessment
                  </h3>
                  <div className="mt-4 space-y-5">
                    {mod.assessment.map((q, qIdx) => (
                      <div key={q._id || qIdx}>
                        <p className="font-sans text-sm font-semibold text-ink">
                          {qIdx + 1}. {q.prompt}
                        </p>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {q.options.map((opt, optIdx) => {
                            const key = `${mod._id}-${qIdx}`;
                            const checked = selectedAnswers[key] === optIdx;
                            return (
                              <label
                                key={optIdx}
                                className={`flex cursor-pointer items-center gap-2.5 border px-3 py-2 text-xs transition-colors ${
                                  checked
                                    ? 'border-burgundy bg-burgundy/10 font-medium text-ink'
                                    : 'border-ivory-line bg-ivory text-ink-soft hover:border-ink'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={key}
                                  checked={checked}
                                  onChange={() =>
                                    setSelectedAnswers((prev) => ({ ...prev, [key]: optIdx }))
                                  }
                                  className="accent-burgundy"
                                />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => submitAssessment(mod)}
                      className="btn-primary"
                    >
                      Submit Assessment
                    </button>
                    {qr && (
                      <span className="font-mono text-xs font-semibold text-ink">
                        Score: {qr.score}/{qr.total} —{' '}
                        <span className={qr.passed ? 'text-burgundy' : 'text-ink-muted'}>
                          {qr.passed ? 'Passed (module completed)' : 'Review and retry (70% required)'}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
