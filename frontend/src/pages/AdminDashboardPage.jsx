import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  Layers,
  FlaskConical,
  GraduationCap,
  Tags,
  Image as ImageIcon,
  UserCog,
  Users,
  Plus,
  Trash2,
  Edit3,
  Upload
} from 'lucide-react';
import { api } from '../lib/api';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'notes', label: 'Notes', icon: BookOpen },
  { id: 'articles', label: 'Articles', icon: FileText },
  { id: 'research', label: 'Research', icon: Layers },
  { id: 'labs', label: 'Builds', icon: FlaskConical },
  { id: 'learning', label: 'Learning Paths', icon: GraduationCap },
  { id: 'taxonomy', label: 'Taxonomy', icon: Tags },
  { id: 'media', label: 'Media', icon: ImageIcon },
  { id: 'profile', label: 'Site & About', icon: UserCog },
  { id: 'users', label: 'Users & Subs', icon: Users }
];

const RESEARCH_TYPES = [
  'Vulnerability Research',
  'Technical Investigation',
  'Malware Analysis',
  'Threat Intelligence',
  'Detection Research',
  'CTF Writeup',
  'Security Experiment'
];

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

function OverviewPanel() {
  const { data } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => api.get('/admin/overview')
  });
  const s = data?.stats;
  const cards = s
    ? [
        { label: 'Technical Notes', value: `${s.notes.published} / ${s.notes.total}`, sub: 'Published / Total' },
        { label: 'Articles', value: s.articles, sub: 'Journal entries' },
        { label: 'Research', value: s.research, sub: 'Writeups & studies' },
        { label: 'Builds', value: s.labs, sub: `${s.labCompletions} learner completions` },
        { label: 'Learning Paths', value: s.learningPaths, sub: `${s.pathCompletions} completions` },
        { label: 'Registered Users', value: s.users, sub: `${s.subscribers} newsletter subscribers` }
      ]
    : [];

  return (
    <div>
      <h2 className="font-serif text-2xl font-bold text-ink">Platform Overview</h2>
      <p className="mt-1 font-mono text-xs text-ink-muted">// Live metrics queried from MongoDB</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="border border-ivory-line bg-ivory-soft p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-burgundy">
              {c.label}
            </p>
            <p className="mt-2 font-serif text-3xl font-black text-ink">{c.value}</p>
            <p className="mt-1 font-mono text-[11px] text-ink-muted">{c.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ContentCrudPanel({ kind }) {
  const queryClient = useQueryClient();
  const isNote = kind === 'notes';
  const isArticle = kind === 'articles';
  const isResearch = kind === 'research';

  const endpoint = `/${kind}`;
  const adminEndpoint = `/admin/${kind}`;

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    title: '',
    summary: '',
    content: '',
    category: 'Active Directory',
    subcategory: '',
    type: 'Technical Investigation',
    severity: 'n/a',
    tags: '',
    coverImage: '',
    featured: false,
    status: 'draft'
  });

  const { data } = useQuery({
    queryKey: ['admin-list', kind],
    queryFn: () => api.get(`${endpoint}?limit=50`)
  });

  const resetForm = () => {
    setEditingId(null);
    setForm({
      title: '',
      summary: '',
      content: '',
      category: 'Active Directory',
      subcategory: '',
      type: 'Technical Investigation',
      severity: 'n/a',
      tags: '',
      coverImage: '',
      featured: false,
      status: 'draft'
    });
    setShowForm(false);
  };

  const startEdit = async (id) => {
    const res = await api.get(`${adminEndpoint}/${id}`);
    const item = res.item;
    setEditingId(item._id);
    setForm({
      title: item.title || '',
      summary: item.summary || '',
      content: item.content || '',
      category: item.category || 'Fundamentals',
      subcategory: item.subcategory || '',
      type: item.type || 'Technical Investigation',
      severity: item.severity || 'n/a',
      tags: (item.tags || []).join(', '),
      coverImage: item.coverImage || '',
      featured: Boolean(item.featured),
      status: item.status || 'draft'
    });
    setShowForm(true);
    setMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg('');
    const payload = {
      title: form.title,
      summary: form.summary,
      content: form.content,
      category: form.category,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      coverImage: form.coverImage,
      status: form.status
    };
    if (isArticle) {
      payload.subcategory = form.subcategory;
      payload.featured = form.featured;
    }
    if (isResearch) {
      payload.type = form.type;
      payload.severity = form.severity;
      payload.featured = form.featured;
    }

    try {
      if (editingId) {
        await api.put(`${adminEndpoint}/${editingId}`, payload);
        setMsg('Updated successfully.');
      } else {
        await api.post(adminEndpoint, payload);
        setMsg('Created successfully.');
      }
      await queryClient.invalidateQueries({ queryKey: ['admin-list', kind] });
      await queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      resetForm();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this entry permanently?')) return;
    await api.delete(`${adminEndpoint}/${id}`);
    await queryClient.invalidateQueries({ queryKey: ['admin-list', kind] });
    await queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
  };

  const items = data?.items || [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-2xl font-bold capitalize text-ink">Manage {kind}</h2>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm((v) => !v);
          }}
          className="btn-primary"
        >
          <Plus className="h-3.5 w-3.5" /> New {kind.slice(0, -1) || kind}
        </button>
      </div>

      {msg && <p className="mt-3 font-mono text-xs text-burgundy">{msg}</p>}

      {showForm && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4 border border-ink bg-ivory-soft p-6">
          <h3 className="font-serif text-xl font-bold text-ink">
            {editingId ? 'Edit Entry' : 'Create Entry'}
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="editorial-label">Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="editorial-input"
              />
            </div>
            <div>
              <label className="editorial-label">Category</label>
              <input
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="editorial-input"
              />
            </div>
            {isArticle && (
              <div>
                <label className="editorial-label">Subcategory</label>
                <input
                  value={form.subcategory}
                  onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                  className="editorial-input"
                />
              </div>
            )}
            {isResearch && (
              <>
                <div>
                  <label className="editorial-label">Research Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="editorial-input"
                  >
                    {RESEARCH_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="editorial-label">Severity</label>
                  <select
                    value={form.severity}
                    onChange={(e) => setForm({ ...form, severity: e.target.value })}
                    className="editorial-input"
                  >
                    {['n/a', 'info', 'low', 'medium', 'high', 'critical'].map((s) => (
                      <option key={s} value={s}>{s.toUpperCase()}</option>
                    ))}
                  </select>
                </div>
              </>
            )}
            <div>
              <label className="editorial-label">Cover Image URL</label>
              <input
                value={form.coverImage}
                onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                placeholder="/uploads/... or /images/..."
                className="editorial-input font-mono text-xs"
              />
            </div>
            <div>
              <label className="editorial-label">Tags (comma-separated)</label>
              <input
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="kerberos, active-directory"
                className="editorial-input"
              />
            </div>
            <div>
              <label className="editorial-label">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="editorial-input"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            {!isNote && (
              <label className="flex items-center gap-2 pt-6 font-mono text-xs">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="accent-burgundy"
                />
                Feature on homepage
              </label>
            )}
          </div>
          <div>
            <label className="editorial-label">Summary</label>
            <textarea
              rows={2}
              required={!isNote}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="editorial-input"
            />
          </div>
          <div>
            <label className="editorial-label">Markdown Content</label>
            <textarea
              rows={10}
              required
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="editorial-input font-mono text-xs"
            />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary">
              {editingId ? 'Save Changes' : 'Create Entry'}
            </button>
            <button type="button" onClick={resetForm} className="btn-outline">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mt-6 overflow-x-auto border border-ivory-line bg-ivory-soft">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink bg-ink font-mono text-[10px] uppercase tracking-wider text-ivory-soft">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ivory-line">
            {items.map((item) => (
              <tr key={item._id}>
                <td className="px-4 py-3 font-serif font-bold text-ink">{item.title}</td>
                <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                  {isResearch ? item.type : item.category}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                      item.status === 'published'
                        ? 'border-burgundy bg-burgundy/10 text-burgundy'
                        : 'border-ivory-line text-ink-muted'
                    }`}
                  >
                    {item.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => startEdit(item._id)}
                    className="mr-3 text-ink-muted hover:text-ink"
                    aria-label="Edit"
                  >
                    <Edit3 className="inline h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item._id)}
                    className="text-ink-muted hover:text-burgundy"
                    aria-label="Delete"
                  >
                    <Trash2 className="inline h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LabsAdminPanel() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    name: '',
    description: '',
    overview: '',
    category: 'Active Directory',
    difficulty: 'Intermediate',
    estimatedMinutes: 45,
    status: 'draft',
    tasks: [{ order: 1, title: '', instructions: '', hint: '', validationType: 'acknowledgement', expectedAnswer: '', points: 20 }]
  });

  const { data } = useQuery({
    queryKey: ['admin-labs'],
    queryFn: () => api.get('/labs?limit=50')
  });

  const editLab = async (id) => {
    const res = await api.get(`/admin/labs/${id}`);
    const lab = res.item;
    setEditingId(lab._id);
    setForm({
      name: lab.name,
      description: lab.description,
      overview: lab.overview || '',
      category: lab.category,
      difficulty: lab.difficulty,
      estimatedMinutes: lab.estimatedMinutes,
      status: lab.status,
      tasks: (lab.tasks || []).map((t) => ({
        _id: t._id,
        order: t.order,
        title: t.title,
        instructions: t.instructions,
        hint: t.hint || '',
        validationType: t.validationType || 'acknowledgement',
        expectedAnswer: '',
        points: t.points ?? 10
      }))
    });
    setShowForm(true);
  };

  const saveLab = async (e) => {
    e.preventDefault();
    setMsg('');
    const payload = {
      ...form,
      estimatedMinutes: Number(form.estimatedMinutes),
      tasks: form.tasks.map((t, idx) => ({ ...t, order: idx + 1, points: Number(t.points) }))
    };
    try {
      if (editingId) await api.put(`/admin/labs/${editingId}`, payload);
      else await api.post('/admin/labs', payload);
      await queryClient.invalidateQueries({ queryKey: ['admin-labs'] });
      setShowForm(false);
      setEditingId(null);
      setMsg('Lab saved.');
    } catch (err) {
      setMsg(err.message);
    }
  };

  const deleteLab = async (id) => {
    if (!window.confirm('Delete lab and learner progress?')) return;
    await api.delete(`/admin/labs/${id}`);
    await queryClient.invalidateQueries({ queryKey: ['admin-labs'] });
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-2xl font-bold text-ink">Manage Builds &amp; Tasks</h2>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setShowForm((v) => !v);
          }}
          className="btn-primary"
        >
          <Plus className="h-3.5 w-3.5" /> New Build
        </button>
      </div>
      {msg && <p className="mt-2 font-mono text-xs text-burgundy">{msg}</p>}

      {showForm && (
        <form onSubmit={saveLab} className="mt-6 space-y-4 border border-ink bg-ivory-soft p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="editorial-label">Lab Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="editorial-input" />
            </div>
            <div>
              <label className="editorial-label">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="editorial-input">
                {LAB_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="editorial-label">Difficulty</label>
              <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="editorial-input">
                {['Beginner', 'Intermediate', 'Advanced', 'Expert'].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="editorial-label">Minutes</label>
                <input type="number" min={5} value={form.estimatedMinutes} onChange={(e) => setForm({ ...form, estimatedMinutes: e.target.value })} className="editorial-input" />
              </div>
              <div>
                <label className="editorial-label">Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="editorial-input">
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>
          </div>
          <div>
            <label className="editorial-label">Description</label>
            <textarea rows={2} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="editorial-input" />
          </div>
          <div className="border-t border-ivory-line pt-4">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-xs font-semibold uppercase text-burgundy">Lab Tasks</h3>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    tasks: [
                      ...form.tasks,
                      { order: form.tasks.length + 1, title: '', instructions: '', hint: '', validationType: 'acknowledgement', expectedAnswer: '', points: 20 }
                    ]
                  })
                }
                className="btn-outline py-1 text-[11px]"
              >
                + Add Task
              </button>
            </div>
            <div className="mt-3 space-y-4">
              {form.tasks.map((task, idx) => (
                <div key={idx} className="space-y-2 border border-ivory-line bg-ivory p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase text-ink-muted">Task {idx + 1}</span>
                    {form.tasks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, tasks: form.tasks.filter((_, i) => i !== idx) })}
                        className="font-mono text-[10px] text-burgundy"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    required
                    placeholder="Task title"
                    value={task.title}
                    onChange={(e) => {
                      const next = [...form.tasks];
                      next[idx] = { ...task, title: e.target.value };
                      setForm({ ...form, tasks: next });
                    }}
                    className="editorial-input"
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Task instructions (Markdown supported)"
                    value={task.instructions}
                    onChange={(e) => {
                      const next = [...form.tasks];
                      next[idx] = { ...task, instructions: e.target.value };
                      setForm({ ...form, tasks: next });
                    }}
                    className="editorial-input text-xs"
                  />
                  <input
                    placeholder="Optional hint"
                    value={task.hint}
                    onChange={(e) => {
                      const next = [...form.tasks];
                      next[idx] = { ...task, hint: e.target.value };
                      setForm({ ...form, tasks: next });
                    }}
                    className="editorial-input text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
          <button type="submit" className="btn-primary">Save Lab</button>
        </form>
      )}

      <div className="mt-6 space-y-2">
        {(data?.items || []).map((lab) => (
          <div key={lab._id} className="flex items-center justify-between border border-ivory-line bg-ivory-soft p-4">
            <div>
              <div className="font-serif font-bold text-ink">{lab.name}</div>
              <div className="font-mono text-[11px] text-ink-muted">
                {lab.category} · {lab.difficulty} · {lab.tasks?.length || 0} tasks · {lab.status}
              </div>
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => editLab(lab._id)} className="text-ink-muted hover:text-ink"><Edit3 className="h-4 w-4" /></button>
              <button type="button" onClick={() => deleteLab(lab._id)} className="text-ink-muted hover:text-burgundy"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LearningAdminPanel() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState('Beginner');
  const [category, setCategory] = useState('Active Directory');
  const [status, setStatus] = useState('draft');
  const [moduleTitle, setModuleTitle] = useState('');
  const [msg, setMsg] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-paths'],
    queryFn: () => api.get('/learning-paths?limit=50')
  });

  const createPath = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api.post('/admin/learning-paths', {
        title,
        description,
        difficulty,
        category,
        status,
        modules: moduleTitle ? [{ order: 1, title: moduleTitle, estimatedMinutes: 45 }] : []
      });
      setTitle('');
      setDescription('');
      setModuleTitle('');
      setMsg('Learning path created.');
      await queryClient.invalidateQueries({ queryKey: ['admin-paths'] });
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <div>
      <h2 className="font-serif text-2xl font-bold text-ink">Manage Learning Paths</h2>
      <form onSubmit={createPath} className="mt-5 grid gap-4 border border-ink bg-ivory-soft p-6 md:grid-cols-2">
        <input required placeholder="Path title" value={title} onChange={(e) => setTitle(e.target.value)} className="editorial-input" />
        <input placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="editorial-input" />
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="editorial-input">
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="editorial-input">
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>
        <textarea required rows={2} placeholder="Path description" value={description} onChange={(e) => setDescription(e.target.value)} className="editorial-input md:col-span-2" />
        <input placeholder="First module title (optional)" value={moduleTitle} onChange={(e) => setModuleTitle(e.target.value)} className="editorial-input md:col-span-2" />
        <div className="md:col-span-2 flex items-center gap-4">
          <button type="submit" className="btn-primary">Create Learning Path</button>
          {msg && <span className="font-mono text-xs text-burgundy">{msg}</span>}
        </div>
      </form>

      <div className="mt-6 space-y-2">
        {(data?.items || []).map((p) => (
          <div key={p._id} className="flex items-center justify-between border border-ivory-line bg-ivory-soft p-4">
            <div>
              <div className="font-serif font-bold text-ink">{p.title}</div>
              <div className="font-mono text-[11px] text-ink-muted">
                {p.difficulty} · {p.moduleCount ?? p.modules?.length ?? 0} modules · {p.status}
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm('Delete learning path?')) return;
                await api.delete(`/admin/learning-paths/${p._id}`);
                await queryClient.invalidateQueries({ queryKey: ['admin-paths'] });
              }}
              className="text-ink-muted hover:text-burgundy"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function TaxonomyPanel() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [kind, setKind] = useState('category');
  const { data } = useQuery({ queryKey: ['taxonomy'], queryFn: () => api.get('/taxonomy') });

  const add = async (e) => {
    e.preventDefault();
    await api.post('/admin/taxonomy', { name, kind });
    setName('');
    await queryClient.invalidateQueries({ queryKey: ['taxonomy'] });
  };

  return (
    <div>
      <h2 className="font-serif text-2xl font-bold text-ink">Categories &amp; Tags</h2>
      <form onSubmit={add} className="mt-5 flex flex-wrap gap-3">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Name..." className="editorial-input max-w-xs" />
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="editorial-input w-40">
          <option value="category">Category</option>
          <option value="tag">Tag</option>
        </select>
        <button type="submit" className="btn-primary">Add</button>
      </form>
      <div className="mt-6 flex flex-wrap gap-2">
        {(data?.items || []).map((t) => (
          <div key={t._id} className="inline-flex items-center gap-2 border border-ivory-line bg-ivory-soft px-3 py-1.5 font-mono text-xs">
            <span className="text-[10px] uppercase text-burgundy">{t.kind}</span>
            <span>{t.name}</span>
            <button
              type="button"
              onClick={async () => {
                await api.delete(`/admin/taxonomy/${t._id}`);
                await queryClient.invalidateQueries({ queryKey: ['taxonomy'] });
              }}
              className="text-ink-faint hover:text-burgundy"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function MediaPanel() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const { data } = useQuery({ queryKey: ['admin-uploads'], queryFn: () => api.get('/admin/uploads') });

  const onUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    setStatus('Uploading...');
    try {
      const res = await api.upload('/admin/uploads/image', fd);
      setStatus(`Uploaded: ${res.file.url}`);
      await queryClient.invalidateQueries({ queryKey: ['admin-uploads'] });
    } catch (err) {
      setStatus(err.message);
    }
  };

  return (
    <div>
      <h2 className="font-serif text-2xl font-bold text-ink">Media Library</h2>
      <p className="mt-1 font-mono text-xs text-ink-muted">// PNG, JPEG, or WebP only (SVG blocked for security)</p>
      <label className="btn-primary mt-5 cursor-pointer">
        <Upload className="h-3.5 w-3.5" /> Upload Image
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onUpload} className="hidden" />
      </label>
      {status && <p className="mt-3 font-mono text-xs text-burgundy">{status}</p>}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(data?.files || []).map((f) => (
          <div key={f.filename} className="border border-ivory-line bg-ivory-soft p-3">
            <img src={f.url} alt={f.filename} className="aspect-video w-full object-cover grayscale" />
            <input readOnly value={f.url} className="editorial-input mt-2 py-1 font-mono text-[10px]" />
            <button
              type="button"
              onClick={async () => {
                await api.delete(`/admin/uploads/${encodeURIComponent(f.filename)}`);
                await queryClient.invalidateQueries({ queryKey: ['admin-uploads'] });
              }}
              className="mt-2 font-mono text-[10px] uppercase text-burgundy hover:underline"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function SiteProfilePanel() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ['site-profile'], queryFn: async () => (await api.get('/profile')).profile });
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');

  const current = form || {
    fullName: data?.fullName || '',
    designation: data?.designation || '',
    heroEyebrow: data?.heroEyebrow || '',
    heroDescription: data?.heroDescription || '',
    heroPortraitUrl: data?.heroPortraitUrl || '',
    aboutLead: data?.aboutLead || '',
    aboutQuote: data?.aboutQuote || '',
    aboutBioMarkdown: data?.aboutBioMarkdown || '',
    heroDossierLines: (data?.heroDossierLines || []).join('\n'),
    technicalInterests: (data?.technicalInterests || []).join(', ')
  };

  const save = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api.put('/admin/profile', {
        fullName: current.fullName,
        designation: current.designation,
        heroEyebrow: current.heroEyebrow,
        heroDescription: current.heroDescription,
        heroPortraitUrl: current.heroPortraitUrl,
        aboutLead: current.aboutLead,
        aboutQuote: current.aboutQuote,
        aboutBioMarkdown: current.aboutBioMarkdown,
        heroDossierLines: current.heroDossierLines.split('\n').map((s) => s.trim()).filter(Boolean),
        technicalInterests: current.technicalInterests.split(',').map((s) => s.trim()).filter(Boolean)
      });
      await queryClient.invalidateQueries({ queryKey: ['site-profile'] });
      setMsg('Site identity & About profile saved.');
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <h2 className="font-serif text-2xl font-bold text-ink">Site Identity &amp; About Profile</h2>
      <p className="font-mono text-xs text-ink-muted">// Update hero portrait URL, biography, and designation directly in MongoDB.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="editorial-label">Full Name</label>
          <input value={current.fullName} onChange={(e) => setForm({ ...current, fullName: e.target.value })} className="editorial-input" />
        </div>
        <div>
          <label className="editorial-label">Designation</label>
          <input value={current.designation} onChange={(e) => setForm({ ...current, designation: e.target.value })} className="editorial-input" />
        </div>
        <div>
          <label className="editorial-label">Hero Eyebrow</label>
          <input value={current.heroEyebrow} onChange={(e) => setForm({ ...current, heroEyebrow: e.target.value })} className="editorial-input font-mono text-xs" />
        </div>
        <div>
          <label className="editorial-label">Hero Portrait URL</label>
          <input value={current.heroPortraitUrl} onChange={(e) => setForm({ ...current, heroPortraitUrl: e.target.value })} className="editorial-input font-mono text-xs" />
        </div>
      </div>
      <div>
        <label className="editorial-label">Hero Description</label>
        <textarea rows={2} value={current.heroDescription} onChange={(e) => setForm({ ...current, heroDescription: e.target.value })} className="editorial-input" />
      </div>
      <div>
        <label className="editorial-label">Hero Dossier Lines (one per line)</label>
        <textarea rows={4} value={current.heroDossierLines} onChange={(e) => setForm({ ...current, heroDossierLines: e.target.value })} className="editorial-input font-mono text-xs" />
      </div>
      <div>
        <label className="editorial-label">About Lead</label>
        <textarea rows={2} value={current.aboutLead} onChange={(e) => setForm({ ...current, aboutLead: e.target.value })} className="editorial-input" />
      </div>
      <div>
        <label className="editorial-label">About Pull Quote</label>
        <input value={current.aboutQuote} onChange={(e) => setForm({ ...form, aboutQuote: e.target.value })} className="editorial-input" />
      </div>
      <div>
        <label className="editorial-label">About Biography (Markdown)</label>
        <textarea rows={6} value={current.aboutBioMarkdown} onChange={(e) => setForm({ ...current, aboutBioMarkdown: e.target.value })} className="editorial-input font-mono text-xs" />
      </div>
      <div>
        <label className="editorial-label">Technical Interests (comma-separated)</label>
        <input value={current.technicalInterests} onChange={(e) => setForm({ ...current, technicalInterests: e.target.value })} className="editorial-input" />
      </div>
      <div className="flex items-center gap-4">
        <button type="submit" className="btn-primary">Save Profile</button>
        {msg && <span className="font-mono text-xs text-burgundy">{msg}</span>}
      </div>
    </form>
  );
}

function UsersPanel() {
  const queryClient = useQueryClient();
  const { data: usersData } = useQuery({ queryKey: ['admin-users'], queryFn: () => api.get('/admin/users') });
  const { data: subsData } = useQuery({ queryKey: ['admin-subs'], queryFn: () => api.get('/admin/subscribers') });

  const toggleRole = async (u) => {
    await api.patch(`/admin/users/${u.id}`, { role: u.role === 'admin' ? 'user' : 'admin' });
    await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
  };

  return (
    <div className="space-y-10">
      <div>
        <h2 className="font-serif text-2xl font-bold text-ink">Users</h2>
        <div className="mt-4 overflow-x-auto border border-ivory-line bg-ivory-soft">
          <table className="w-full text-left text-sm">
            <thead className="bg-ink font-mono text-[10px] uppercase tracking-wider text-ivory-soft">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-line">
              {(usersData?.items || []).map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium text-ink">{u.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-muted">{u.email}</td>
                  <td className="px-4 py-3 font-mono text-[11px] uppercase text-burgundy">{u.role}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => toggleRole(u)} className="btn-outline py-1 text-[11px]">
                      Make {u.role === 'admin' ? 'User' : 'Admin'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h2 className="font-serif text-2xl font-bold text-ink">
          Newsletter Subscribers ({subsData?.total || 0})
        </h2>
        <div className="mt-4 divide-y divide-ivory-line border border-ivory-line bg-ivory-soft">
          {(subsData?.items || []).map((s) => (
            <div key={s._id} className="flex items-center justify-between px-4 py-2.5 font-mono text-xs">
              <span>{s.email}</span>
              <span className="uppercase text-burgundy">{s.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="editorial-container py-12">
      <div className="border-b border-ink pb-6">
        <p className="mono-eyebrow text-burgundy">// Administrator Console</p>
        <h1 className="mt-2 font-serif text-4xl font-black text-ink">VH. Publishing &amp; Lab Admin</h1>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="flex flex-row gap-1 overflow-x-auto pb-2 lg:flex-col lg:pb-0">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex shrink-0 items-center gap-2.5 border px-3.5 py-2.5 text-left font-mono text-xs transition-colors ${
                  activeTab === id
                    ? 'border-ink bg-ink text-ivory-soft'
                    : 'border-transparent text-ink-soft hover:border-ivory-line hover:bg-ivory-soft'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </nav>
        </aside>

        <div className="lg:col-span-9">
          {activeTab === 'overview' && <OverviewPanel />}
          {activeTab === 'notes' && <ContentCrudPanel kind="notes" />}
          {activeTab === 'articles' && <ContentCrudPanel kind="articles" />}
          {activeTab === 'research' && <ContentCrudPanel kind="research" />}
          {activeTab === 'labs' && <LabsAdminPanel />}
          {activeTab === 'learning' && <LearningAdminPanel />}
          {activeTab === 'taxonomy' && <TaxonomyPanel />}
          {activeTab === 'media' && <MediaPanel />}
          {activeTab === 'profile' && <SiteProfilePanel />}
          {activeTab === 'users' && <UsersPanel />}
        </div>
      </div>
    </div>
  );
}
