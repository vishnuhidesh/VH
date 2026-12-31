import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LogOut, Shield, CheckCircle2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
  const { user, isAdmin, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [profileMsg, setProfileMsg] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  const { data: progress } = useQuery({
    queryKey: ['my-progress'],
    queryFn: () => api.get('/auth/progress')
  });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      await api.patch('/auth/profile', { name, bio });
      await refreshUser();
      setProfileMsg('Profile saved.');
    } catch (err) {
      setProfileMsg(err.message);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwMsg('');
    try {
      const data = await api.post('/auth/change-password', { currentPassword, newPassword });
      setPwMsg(data.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwMsg(err.message);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="editorial-container py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
        <div>
          <p className="mono-eyebrow text-burgundy">// Learner Account</p>
          <h1 className="mt-2 font-serif text-4xl font-black text-ink">{user?.name}</h1>
          <p className="mt-1 font-mono text-xs text-ink-muted">
            {user?.email} · Role: <span className="uppercase text-burgundy">{user?.role}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <Link to="/admin" className="btn-primary">
              <Shield className="h-3.5 w-3.5" /> Open Admin Console
            </Link>
          )}
          <button type="button" onClick={handleLogout} className="btn-outline">
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        {/* Progress Overview */}
        <div className="space-y-8 lg:col-span-7">
          <section>
            <h2 className="font-serif text-2xl font-bold text-ink">Build Progress</h2>
            {!progress?.labs?.length ? (
              <p className="mt-3 font-mono text-xs text-ink-muted">
                // No lab tasks completed yet.{' '}
                <Link to="/labs" className="text-burgundy underline">Explore labs</Link>.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {progress.labs.map((l) => {
                  const pct = l.totalTasks ? Math.round((l.completedTasks / l.totalTasks) * 100) : 0;
                  return (
                    <Link
                      key={l.labId}
                      to={`/labs/${l.slug}`}
                      className="block border border-ivory-line bg-ivory-soft p-4 hover:border-ink"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-lg font-bold text-ink">{l.name}</span>
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-burgundy">
                          {pct === 100 && <CheckCircle2 className="h-3.5 w-3.5" />}
                          {l.completedTasks}/{l.totalTasks} tasks ({pct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 bg-ivory-deep">
                        <div className="h-full bg-burgundy" style={{ width: `${pct}%` }} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold text-ink">Learning Paths</h2>
            {!progress?.learningPaths?.length ? (
              <p className="mt-3 font-mono text-xs text-ink-muted">
                // No learning path activity yet.{' '}
                <Link to="/learning" className="text-burgundy underline">Browse paths</Link>.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {progress.learningPaths.map((p) => {
                  const pct = p.totalModules
                    ? Math.round((p.completedModules / p.totalModules) * 100)
                    : 0;
                  return (
                    <Link
                      key={p.pathId}
                      to={`/learning/${p.slug}`}
                      className="block border border-ivory-line bg-ivory-soft p-4 hover:border-ink"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-lg font-bold text-ink">{p.title}</span>
                        <span className="font-mono text-xs text-burgundy">
                          {p.completedModules}/{p.totalModules} modules ({pct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 bg-ivory-deep">
                        <div className="h-full bg-burgundy" style={{ width: `${pct}%` }} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Account Settings */}
        <div className="space-y-8 lg:col-span-5">
          <form onSubmit={handleSaveProfile} className="border border-ivory-line bg-ivory-soft p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-ink">Profile Details</h2>
            <div>
              <label className="editorial-label">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="editorial-input"
              />
            </div>
            <div>
              <label className="editorial-label">Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="editorial-input"
              />
            </div>
            {profileMsg && <p className="font-mono text-xs text-burgundy">{profileMsg}</p>}
            <button type="submit" className="btn-dark">Save Profile</button>
          </form>

          <form onSubmit={handlePasswordChange} className="border border-ivory-line bg-ivory-soft p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-ink">Change Password</h2>
            <div>
              <label className="editorial-label">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="editorial-input"
              />
            </div>
            <div>
              <label className="editorial-label">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="editorial-input"
              />
            </div>
            {pwMsg && <p className="font-mono text-xs text-burgundy">{pwMsg}</p>}
            <button type="submit" className="btn-outline">Update Password</button>
          </form>
        </div>
      </div>
    </div>
  );
}
