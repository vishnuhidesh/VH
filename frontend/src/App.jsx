import { BrowserRouter, Route, Routes, Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ContentListPage } from './components/ContentListPage';
import { ContentDetailPage } from './components/ContentDetailPage';
import { HomePage } from './pages/HomePage';
import { LabsPage } from './pages/LabsPage';
import { LabDetailPage } from './pages/LabDetailPage';
import { LearningPathsPage } from './pages/LearningPathsPage';
import { LearningPathDetailPage } from './pages/LearningPathDetailPage';
import { IntelligencePage } from './pages/IntelligencePage';
import { CveDetailPage } from './pages/CveDetailPage';
import { AboutPage } from './pages/AboutPage';
import {
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage
} from './pages/AuthPages';
import { ProfilePage } from './pages/ProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const RESEARCH_TYPES = [
  'Vulnerability Research',
  'Technical Investigation',
  'Malware Analysis',
  'Threat Intelligence',
  'Detection Research',
  'CTF Writeup',
  'Security Experiment'
];

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      retry: 1
    }
  }
});

function NotFoundPage() {
  return (
    <div className="editorial-container py-28 text-center">
      <p className="mono-eyebrow text-burgundy">// 404</p>
      <h1 className="mt-3 font-serif text-5xl font-black text-ink">Page not found.</h1>
      <p className="mt-3 text-sm text-ink-soft">
        The requested document or route does not exist.
      </p>
      <Link to="/" className="btn-primary mt-8">
        Return Home
      </Link>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Homepage manages its own unified Header + Crimson Hero canvas */}
            <Route path="/" element={<HomePage />} />

            {/* Notes */}
            <Route
              path="/notes"
              element={
                <Layout>
                  <ContentListPage
                    endpoint="/notes"
                    detailPrefix="/notes"
                    eyebrow="Technical Knowledge Base"
                    title="Notes"
                    description="Structured technical documentation, methodology checklists, tutorials, and quick-reference sheets."
                  />
                </Layout>
              }
            />
            <Route
              path="/notes/:slug"
              element={
                <Layout>
                  <ContentDetailPage endpoint="/notes" listPath="/notes" listLabel="Notes" />
                </Layout>
              }
            />

            {/* Articles / Lab Journal */}
            <Route
              path="/articles"
              element={
                <Layout>
                  <ContentListPage
                    endpoint="/articles"
                    detailPrefix="/articles"
                    eyebrow="Lab Journal"
                    title="Articles"
                    description="In-depth editorial writeups, walkthroughs, and dispatches from the lab."
                  />
                </Layout>
              }
            />
            <Route
              path="/articles/:slug"
              element={
                <Layout>
                  <ContentDetailPage
                    endpoint="/articles"
                    listPath="/articles"
                    listLabel="Articles"
                  />
                </Layout>
              }
            />

            {/* Research */}
            <Route
              path="/research"
              element={
                <Layout>
                  <ContentListPage
                    endpoint="/research"
                    detailPrefix="/research"
                    eyebrow="Investigations & Writeups"
                    title="Research"
                    description="Vulnerability analysis, malware triage, detection research, CTF writeups, and security experiments."
                    showTypeBadge
                    types={RESEARCH_TYPES}
                  />
                </Layout>
              }
            />
            <Route
              path="/research/:slug"
              element={
                <Layout>
                  <ContentDetailPage
                    endpoint="/research"
                    listPath="/research"
                    listLabel="Research"
                    showType
                  />
                </Layout>
              }
            />

            {/* Labs */}
            <Route path="/labs" element={<Layout><LabsPage /></Layout>} />
            <Route path="/labs/:slug" element={<Layout><LabDetailPage /></Layout>} />

            {/* Learning Paths */}
            <Route path="/learning" element={<Layout><LearningPathsPage /></Layout>} />
            <Route path="/learning/:slug" element={<Layout><LearningPathDetailPage /></Layout>} />

            {/* VH Intelligence */}
            <Route path="/intelligence" element={<Layout><IntelligencePage /></Layout>} />
            <Route path="/intelligence/cve/:cveId" element={<Layout><CveDetailPage /></Layout>} />

            {/* About */}
            <Route path="/about" element={<Layout><AboutPage /></Layout>} />

            {/* Auth */}
            <Route path="/login" element={<Layout><LoginPage /></Layout>} />
            <Route path="/register" element={<Layout><RegisterPage /></Layout>} />
            <Route path="/forgot-password" element={<Layout><ForgotPasswordPage /></Layout>} />
            <Route path="/reset-password" element={<Layout><ResetPasswordPage /></Layout>} />

            {/* Protected */}
            <Route
              path="/profile"
              element={
                <Layout>
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                </Layout>
              }
            />
            <Route
              path="/admin"
              element={
                <Layout>
                  <ProtectedRoute requireAdmin>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                </Layout>
              }
            />

            <Route path="*" element={<Layout><NotFoundPage /></Layout>} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
