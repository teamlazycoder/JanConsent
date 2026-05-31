const HISTORY_KEY = 'jc_history';
const LANG_KEY = 'jc_language';

export function saveToHistory(entry) {
  const history = getHistory();
  history.unshift({ ...entry, savedAt: new Date().toISOString() });
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 50)));
}

export function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

export function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
}

export function getLanguage() {
  return localStorage.getItem(LANG_KEY) || 'en';
}

export function setLanguage(lang) {
  localStorage.setItem(LANG_KEY, lang);
}
