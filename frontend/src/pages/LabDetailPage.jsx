import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Circle, Clock, Lightbulb, Server, Target } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { MarkdownRenderer } from '../components/MarkdownRenderer';

export function LabDetailPage() {
  const { slug } = useParams();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [answers, setAnswers] = useState({});
  const [feedback, setFeedback] = useState({});
  const [busyTask, setBusyTask] = useState(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['lab', slug],
    queryFn: () => api.get(`/labs/${slug}`)
  });

  if (isLoading) {
    return (
      <div className="editorial-container py-20 text-center font-mono text-xs text-ink-muted">
        // Loading lab environment...
      </div>
    );
  }

  if (error || !data?.item) {
    return (
      <div className="editorial-container py-20 text-center">
        <p className="mono-eyebrow text-burgundy">// 404 LAB NOT FOUND</p>
        <Link to="/labs" className="btn-outline mt-6">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Labs
        </Link>
      </div>
    );
  }

  const lab = data.item;
  const progress = data.progress || { completedTasks: 0, totalTasks: 0, percentage: 0 };
  const runtime = data.runtime;

  const handleComplete = async (task) => {
    if (!isAuthenticated) {
      setFeedback((prev) => ({
        ...prev,
        [task._id]: { type: 'error', message: 'Sign in to save lab progress.' }
      }));
      return;
    }
    setBusyTask(task._id);
    setFeedback((prev) => ({ ...prev, [task._id]: null }));
    try {
      await api.post(`/labs/${lab._id}/tasks/${task._id}/complete`, {
        answer: answers[task._id] || ''
      });
      setFeedback((prev) => ({
        ...prev,
        [task._id]: { type: 'success', message: 'Task completed.' }
      }));
      await queryClient.invalidateQueries({ queryKey: ['lab', slug] });
      await queryClient.invalidateQueries({ queryKey: ['labs'] });
    } catch (err) {
      setFeedback((prev) => ({
        ...prev,
        [task._id]: { type: 'error', message: err.message }
      }));
    } finally {
      setBusyTask(null);
    }
  };

  const handleRevealHint = async (task) => {
    if (!isAuthenticated) {
      setFeedback((prev) => ({
        ...prev,
        [task._id]: { type: 'error', message: 'Sign in to reveal task hints.' }
      }));
      return;
    }
    setBusyTask(task._id);
    try {
      await api.post(`/labs/${lab._id}/hints/${task._id}/reveal`, {});
      await queryClient.invalidateQueries({ queryKey: ['lab', slug] });
    } catch (err) {
      setFeedback((prev) => ({
        ...prev,
        [task._id]: { type: 'error', message: err.message }
      }));
    } finally {
      setBusyTask(null);
    }
  };

  return (
    <div className="editorial-container py-12">
      <Link
        to="/labs"
        className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-burgundy"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Lab Catalogue
      </Link>

      <header className="mt-6 border-b border-ink pb-8">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]">
          <span className="text-burgundy">// {lab.category}</span>
          <span className="border border-ink px-2 py-0.5 text-ink">{lab.difficulty}</span>
          <span className="inline-flex items-center gap-1 text-ink-muted">
            <Clock className="h-3.5 w-3.5" /> {lab.estimatedMinutes} min
          </span>
        </div>

        <h1 className="mt-3 font-serif text-4xl font-black tracking-tight text-ink sm:text-5xl">
          {lab.name}
        </h1>
        <p className="mt-3 max-w-3xl font-sans text-base leading-relaxed text-ink-soft">
          {lab.description}
        </p>

        {/* Progress Bar */}
        <div className="mt-6 max-w-xl">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider">
            <span className="text-ink-muted">
              Completion: {progress.completedTasks} / {progress.totalTasks} tasks
            </span>
            <span className="font-semibold text-burgundy">{progress.percentage}%</span>
          </div>
          <div className="h-2 w-full bg-ivory-deep">
            <div
              className="h-full bg-burgundy transition-all duration-300"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
        </div>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        {/* Tasks Column */}
        <div className="space-y-6 lg:col-span-8">
          {lab.overview && (
            <div className="border border-ivory-line bg-ivory-soft p-6">
              <p className="mono-eyebrow text-burgundy">// Scenario Brief</p>
              <div className="mt-3">
                <MarkdownRenderer content={lab.overview} />
              </div>
            </div>
          )}

          <div>
            <h2 className="font-serif text-2xl font-bold text-ink">Lab Tasks</h2>
            {!isAuthenticated && (
              <p className="mt-2 font-mono text-xs text-ink-muted">
                // <Link to="/login" className="text-burgundy underline">Sign in</Link> to submit
                tasks, reveal hints, and persist completion progress.
              </p>
            )}

            <div className="mt-4 space-y-4">
              {lab.tasks.map((task) => {
                const fb = feedback[task._id];
                return (
                  <div
                    key={task._id}
                    className={`border p-6 transition-colors ${
                      task.completed
                        ? 'border-burgundy/50 bg-ivory-soft'
                        : 'border-ivory-line bg-ivory-soft'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        {task.completed ? (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-burgundy" />
                        ) : (
                          <Circle className="mt-0.5 h-5 w-5 shrink-0 text-ink-faint" />
                        )}
                        <div>
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                            Task {task.order} · {task.points} pts
                          </span>
                          <h3 className="mt-0.5 font-serif text-xl font-bold text-ink">
                            {task.title}
                          </h3>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pl-8 text-sm">
                      <MarkdownRenderer content={task.instructions} />
                    </div>

                    {task.hasHint && (
                      <div className="mt-4 pl-8">
                        {task.hintRevealed && task.hint ? (
                          <div className="border-l-2 border-burgundy bg-ivory-deep/80 px-4 py-2.5 font-mono text-xs text-ink-soft">
                            <span className="font-semibold uppercase text-burgundy">Hint: </span>
                            {task.hint}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRevealHint(task)}
                            disabled={busyTask === task._id}
                            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-muted hover:text-burgundy"
                          >
                            <Lightbulb className="h-3.5 w-3.5" /> Reveal Hint
                          </button>
                        )}
                      </div>
                    )}

                    <div className="mt-5 flex flex-col gap-3 pl-8 sm:flex-row sm:items-center">
                      {task.validationType === 'answer' && !task.completed && (
                        <input
                          type="text"
                          value={answers[task._id] || ''}
                          onChange={(e) =>
                            setAnswers((prev) => ({ ...prev, [task._id]: e.target.value }))
                          }
                          placeholder="Enter answer / flag..."
                          className="editorial-input max-w-sm font-mono text-xs"
                        />
                      )}
                      {!task.completed ? (
                        <button
                          type="button"
                          onClick={() => handleComplete(task)}
                          disabled={busyTask === task._id}
                          className="btn-primary shrink-0"
                        >
                          {busyTask === task._id
                            ? 'Saving...'
                            : task.validationType === 'answer'
                              ? 'Submit Answer'
                              : 'Mark Complete'}
                        </button>
                      ) : (
                        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-burgundy">
                          Completed
                        </span>
                      )}
                    </div>

                    {fb && (
                      <p
                        className={`mt-2 pl-8 font-mono text-xs ${
                          fb.type === 'error' ? 'text-burgundy' : 'text-ink-soft'
                        }`}
                      >
                        {fb.message}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="border border-ink bg-ink p-5 text-ivory-soft">
            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-burgundy-bright">
              <Server className="h-3.5 w-3.5" /> Sandbox Runtime
            </div>
            <p className="mt-2 font-sans text-xs leading-relaxed text-ivory-line/85">
              {runtime?.message ||
                'Guided task mode is active. No untrusted code is ever executed on the primary web server.'}
            </p>
            {lab.runtimeSpec?.mode === 'container-planned' && (
              <div className="mt-3 border-t border-ivory-line/20 pt-3 font-mono text-[10px] text-ivory-line/70">
                Future Spec: Isolated disposable container · TTL {lab.runtimeSpec.ttlMinutes}m
              </div>
            )}
          </div>

          {lab.learningObjectives?.length > 0 && (
            <div className="border border-ivory-line bg-ivory-soft p-5">
              <h3 className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-burgundy">
                <Target className="h-3.5 w-3.5" /> Learning Objectives
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-ink-soft">
                {lab.learningObjectives.map((obj, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-mono text-burgundy">&gt;</span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {lab.prerequisites?.length > 0 && (
            <div className="border border-ivory-line bg-ivory-soft p-5">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
                Prerequisites
              </h3>
              <ul className="mt-3 list-square space-y-1.5 pl-4 text-sm text-ink-soft">
                {lab.prerequisites.map((pre, idx) => (
                  <li key={idx}>{pre}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
