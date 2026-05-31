import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Home, Clock, Shield } from 'lucide-react';
import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';

import en from './i18n/en.json';
import hi from './i18n/hi.json';
import mr from './i18n/mr.json';
import ta from './i18n/ta.json';
import { getLanguage } from './services/storage';

import HomePage from './pages/Home';
import AnalysisPage from './pages/Analysis';
import HistoryPage from './pages/History';
import LanguageSelector from './components/LanguageSelector';
import ErrorBoundary from './components/ErrorBoundary';

// Initialize i18n once at module level (NOT inside the component)
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
      mr: { translation: mr },
      ta: { translation: ta },
    },
    lng: getLanguage(),
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
}

export default function App() {
  const { t } = useTranslation();

  return (
    <BrowserRouter>
      <div className="app">
        <header className="header">
          <div className="header-brand">
            <Shield size={24} className="brand-icon" />
            <span className="brand-name">{t('app_name')}</span>
          </div>
          <nav className="header-nav">
            <NavLink to="/" end className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              <Home size={16} /> {t('home')}
            </NavLink>
            <NavLink to="/history" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              <Clock size={16} /> {t('history')}
            </NavLink>
          </nav>
          <LanguageSelector />
        </header>

        <main className="main">
          <ErrorBoundary>
            <Suspense fallback={<div className="loading">Loading...</div>}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/analysis/:documentId" element={<AnalysisPage />} />
                <Route path="/history" element={<HistoryPage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </main>

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'var(--surface)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
            },
          }}
        />
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Nunito:wght@400;500;600;700&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --bg: #0a0f1e;
          --surface: #111827;
          --surface2: #1a2235;
          --border: #1e2d45;
          --accent: #f59e0b;
          --accent2: #ef4444;
          --accent3: #10b981;
          --text: #f1f5f9;
          --text-muted: #64748b;
          --critical: #ef4444;
          --high: #f97316;
          --medium: #eab308;
          --low: #22c55e;
          --radius: 12px;
          --font-display: 'Playfair Display', Georgia, serif;
          --font-body: 'Nunito', system-ui, sans-serif;
        }

        body {
          font-family: var(--font-body);
          background: var(--bg);
          color: var(--text);
          min-height: 100vh;
          -webkit-font-smoothing: antialiased;
        }

        .app { min-height: 100vh; display: flex; flex-direction: column; }

        .header {
          display: flex;
          align-items: center;
          gap: 24px;
          padding: 16px 32px;
          background: var(--surface);
          border-bottom: 1px solid var(--border);
          position: sticky;
          top: 0;
          z-index: 100;
          flex-wrap: wrap;
          gap: 12px;
        }

        .header-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: var(--text);
        }

        .brand-icon { color: var(--accent); flex-shrink: 0; }

        .brand-name {
          font-family: var(--font-display);
          font-size: 1.4rem;
          font-weight: 700;
          color: var(--accent);
          letter-spacing: -0.5px;
          white-space: nowrap;
        }

        .header-nav {
          display: flex;
          gap: 8px;
          flex: 1;
        }

        .nav-link {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          border-radius: 8px;
          text-decoration: none;
          color: var(--text-muted);
          font-size: 0.9rem;
          font-weight: 500;
          transition: all 0.2s;
          white-space: nowrap;
        }

        .nav-link:hover { color: var(--text); background: var(--surface2); }
        .nav-link.active { color: var(--accent); background: rgba(245,158,11,0.1); }

        .main { flex: 1; }
        .loading { display: flex; justify-content: center; padding: 48px; color: var(--text-muted); }

        /* ── Global component styles ── */
        .btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 12px 24px;
          border-radius: 10px;
          font-family: var(--font-body);
          font-size: 0.95rem;
          font-weight: 600;
          cursor: pointer;
          border: none;
          transition: all 0.2s;
          text-decoration: none;
        }

        .btn-primary { background: var(--accent); color: #0a0f1e; }
        .btn-primary:hover:not(:disabled) { background: #d97706; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(245,158,11,0.3); }
        .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

        .btn-secondary { background: var(--surface2); color: var(--text); border: 1px solid var(--border); }
        .btn-secondary:hover { border-color: var(--accent); color: var(--accent); }

        .card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 24px;
        }

        .badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 10px;
          border-radius: 99px;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }

        .badge-critical { background: rgba(239,68,68,0.15); color: var(--critical); border: 1px solid rgba(239,68,68,0.3); }
        .badge-high     { background: rgba(249,115,22,0.15); color: var(--high);     border: 1px solid rgba(249,115,22,0.3); }
        .badge-medium   { background: rgba(234,179,8,0.15);  color: var(--medium);   border: 1px solid rgba(234,179,8,0.3); }
        .badge-low      { background: rgba(34,197,94,0.15);  color: var(--low);      border: 1px solid rgba(34,197,94,0.3); }

        /* ── Responsive ── */
        @media (max-width: 640px) {
          .header { padding: 12px 16px; }
          .brand-name { font-size: 1.1rem; }
          .card { padding: 16px; }
          .btn { padding: 10px 18px; font-size: 0.88rem; }
        }
      `}</style>
    </BrowserRouter>
  );
}
