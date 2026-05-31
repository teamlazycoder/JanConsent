import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low'];

export default function RedFlagHighlighter({ redFlags = [], riskScore, riskLabel }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState({});

  const toggle = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  const getRiskColor = () => {
    if (riskScore >= 60) return 'var(--critical)';
    if (riskScore >= 30) return 'var(--high)';
    return 'var(--low)';
  };

  const sorted = [...redFlags].sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)
  );

  return (
    <div>
      {/* Risk Score Gauge */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '1rem' }}>
            <ShieldAlert size={18} color={getRiskColor()} />
            {t('risk_score')}
          </h3>
          <span style={{
            fontSize: '1.8rem', fontWeight: 800,
            fontFamily: 'var(--font-display)', color: getRiskColor(),
          }}>
            {riskScore}/100
          </span>
        </div>

        {/* Progress bar */}
        <div style={{ background: 'var(--surface2)', borderRadius: 999, height: 10, overflow: 'hidden' }}>
          <div style={{
            width: `${riskScore}%`,
            height: '100%',
            background: getRiskColor(),
            borderRadius: 999,
            transition: 'width 1s ease',
          }} />
        </div>
        <p style={{ marginTop: 8, color: getRiskColor(), fontWeight: 600, fontSize: '0.9rem' }}>
          {riskLabel}
        </p>
      </div>

      {/* Red Flags List */}
      <div className="card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, fontSize: '1rem' }}>
          <AlertTriangle size={18} color="var(--accent2)" />
          {t('red_flags')} ({redFlags.length})
        </h3>

        {sorted.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>{t('no_red_flags')}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {sorted.map((flag, i) => (
              <div
                key={`${flag.id}-${i}`}
                style={{
                  borderRadius: 10,
                  border: `1px solid var(--border)`,
                  overflow: 'hidden',
                }}
              >
                <button
                  onClick={() => toggle(flag.id + i)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    background: 'var(--surface2)',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text)',
                    fontFamily: 'var(--font-body)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className={`badge badge-${flag.severity}`}>{flag.severity}</span>
                    <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>{flag.label}</span>
                  </div>
                  {expanded[flag.id + i] ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {expanded[flag.id + i] && (
                  <div style={{ padding: '12px 16px', background: 'var(--surface)', borderTop: '1px solid var(--border)' }}>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 6 }}>Detected text:</p>
                    <code style={{
                      display: 'block',
                      padding: 10,
                      background: 'var(--bg)',
                      borderRadius: 8,
                      fontSize: '0.8rem',
                      color: 'var(--accent)',
                      wordBreak: 'break-word',
                      border: '1px solid var(--border)',
                    }}>
                      "{flag.matchedText}"
                    </code>
                    {flag.context && (
                      <p style={{ marginTop: 8, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                        ...{flag.context}...
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
