import React from 'react';
import { useTranslation } from 'react-i18next';
import { setLanguage } from '../services/storage';

const LANGUAGES = [
  { code: 'en', label: 'EN', full: 'English' },
  { code: 'hi', label: 'हि', full: 'हिंदी' },
  { code: 'mr', label: 'म', full: 'मराठी' },
  //{ code: 'ta', label: 'த', full: 'தமிழ்' },
];

export default function LanguageSelector() {
  const { i18n } = useTranslation();
  const current = i18n.language;

  const changeLanguage = (code) => {
    i18n.changeLanguage(code);
    setLanguage(code);
  };

  return (
    <div style={{ display: 'flex', gap: 3, marginLeft: 'auto' }}>
      {LANGUAGES.map(lang => (
        <button
          key={lang.code}
          onClick={() => changeLanguage(lang.code)}
          title={lang.full}
          style={{
            padding: '6px 12px',
            borderRadius: 8,
            border: current === lang.code ? '1px solid var(--accent)' : '1px solid var(--border)',
            background: current === lang.code ? 'rgba(245,158,11,0.1)' : 'transparent',
            color: current === lang.code ? 'var(--accent)' : 'var(--text-muted)',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: 600,
            fontFamily: 'var(--font-body)',
            transition: 'all 0.2s',
          }}
        >
          {lang.label}
        </button>
      ))}
    </div>
  );
}
