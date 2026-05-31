import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, FileText, Trash2, AlertTriangle } from 'lucide-react';
import { getHistory, clearHistory } from '../services/storage';

export default function HistoryPage() {
  const navigate = useNavigate();
  const [history, setHistory] = useState(getHistory);

  const handleClear = () => {
    if (window.confirm('Clear all analysis history? This cannot be undone.')) {
      clearHistory();
      setHistory([]);
    }
  };

  const getRiskColor = (score) => {
    if (score >= 60) return 'var(--critical)';
    if (score >= 30) return 'var(--high)';
    return 'var(--low)';
  };

  const getRiskBg = (score) => {
    if (score >= 60) return 'rgba(239,68,68,0.08)';
    if (score >= 30) return 'rgba(249,115,22,0.08)';
    return 'rgba(34,197,94,0.08)';
  };

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '40px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(1.5rem, 4vw, 1.8rem)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <Clock size={24} color="var(--accent)" />
          Analysis History
        </h1>
        {history.length > 0 && (
          <button className="btn btn-secondary" onClick={handleClear}
            style={{ fontSize: '0.82rem', padding: '8px 14px' }}>
            <Trash2 size={14} /> Clear All
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <FileText size={40} color="var(--text-muted)" style={{ marginBottom: 16 }} />
          <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>
            No analyses yet. Upload a loan document to get started.
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Analyze a Document
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 4 }}>
            {history.length} document{history.length !== 1 ? 's' : ''} analyzed
          </p>
          {history.map((entry, i) => (
            <div
              key={`${entry.documentId}-${i}`}
              className="card"
              onClick={() => navigate(`/analysis/${entry.documentId}`)}
              style={{
                cursor: 'pointer',
                transition: 'border-color 0.2s, transform 0.15s',
                background: getRiskBg(entry.riskScore),
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'var(--accent)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.transform = 'none';
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <FileText size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                    <p style={{ fontWeight: 600, fontSize: '0.92rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      Document …{entry.documentId?.slice(-8)}
                    </p>
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {new Date(entry.savedAt).toLocaleString('en-IN', {
                      day: 'numeric', month: 'short', year: 'numeric',
                      hour: '2-digit', minute: '2-digit',
                    })}
                  </p>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <p style={{
                    fontWeight: 800, fontSize: '1.6rem',
                    fontFamily: 'var(--font-display)',
                    color: getRiskColor(entry.riskScore),
                    lineHeight: 1,
                  }}>
                    {entry.riskScore ?? '—'}
                  </p>
                  <p style={{ fontSize: '0.72rem', color: getRiskColor(entry.riskScore), fontWeight: 600, marginTop: 2 }}>
                    {entry.riskLabel || ''}
                  </p>
                </div>
              </div>

              {entry.riskScore >= 60 && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  marginTop: 10, padding: '6px 10px', borderRadius: 6,
                  background: 'rgba(239,68,68,0.1)',
                  fontSize: '0.78rem', color: 'var(--critical)',
                }}>
                  <AlertTriangle size={12} />
                  High risk document — review carefully before signing
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
