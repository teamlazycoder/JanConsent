import { useTranslation } from 'react-i18next';
import { useCallback } from 'react';
import { setLanguage } from '../services/storage';

const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिंदी' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
];

/**
 * Hook for language switching + helper utilities.
 */
export function useMultilingual() {
  const { i18n, t } = useTranslation();

  const switchLanguage = useCallback((code) => {
    i18n.changeLanguage(code);
    setLanguage(code);
    document.documentElement.lang = code;
  }, [i18n]);

  const currentLanguage = LANGUAGE_OPTIONS.find(l => l.code === i18n.language)
    || LANGUAGE_OPTIONS[0];

  return {
    t,
    currentLanguage,
    allLanguages: LANGUAGE_OPTIONS,
    switchLanguage,
    languageCode: i18n.language,
  };
}
