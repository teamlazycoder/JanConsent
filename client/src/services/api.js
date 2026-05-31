import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 120000, // 2 min for OCR + AI analysis
});

// Attach JWT token if present
api.interceptors.request.use(config => {
  const token = localStorage.getItem('jc_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Unwrap response.data and normalize errors
api.interceptors.response.use(
  res => res.data,
  err => {
    const msg =
      err.response?.data?.error ||
      err.response?.data?.message ||
      err.message ||
      'Unknown error';
    return Promise.reject(new Error(msg));
  }
);

// ── Named exports (used by components) ────────────────────────────────────────

export const uploadDocument = (file, onProgress) => {
  const form = new FormData();
  form.append('document', file);
  return api.post('/documents/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => {
      if (e.total) onProgress?.(Math.round((e.loaded * 100) / e.total));
    },
  });
};

export const analyzeDocument = (documentId, language = 'en') =>
  api.post('/analysis/analyze', { documentId, language });

export const askQuestion = (documentId, question, language = 'en', history = []) =>
  api.post('/analysis/ask', { documentId, question, language, history });

export const getDocuments = (page = 1, limit = 10) =>
  api.get(`/documents?page=${page}&limit=${limit}`);

export const getLenders = (search = '', page = 1) =>
  api.get(`/lenders?search=${encodeURIComponent(search)}&page=${page}`);

export const getAuditLog = (documentId) =>
  api.get(`/audit${documentId ? `?documentId=${encodeURIComponent(documentId)}` : ''}`);

// Default export for direct usage (api.get, api.post etc.)
export default api;
