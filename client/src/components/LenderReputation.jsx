import React from 'react';
import { useTranslation } from 'react-i18next';
import { Building2, CheckCircle, XCircle, AlertCircle, TrendingUp } from 'lucide-react';

export default function LenderReputation({ lender }) {
  const { t } = useTranslation();

  if (!lender) return null;

  const scoreColor = lender.reputation_score >= 70
    ? 'var(--low)'
    : lender.reputation_score >= 40
    ? 'var(--medium)'
    : 'var(--critical)';

  return (
    <div className="card">
      <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, fontSize: '1rem' }}>
        <Building2 size={18} color="var(--accent)" />
        {t('lender_info')}
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Lender name + RBI status */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontWeight: 700, fontSize: '1.05rem' }}>{lender.name}</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', textTransform: 'capitalize' }}>
              {lender.type}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {lender.rbi_registered
              ? <CheckCircle size={16} color="var(--low)" />
              : <XCircle size={16} color="var(--critical)" />
            }
            <span style={{
              fontSize: '0.78rem', fontWeight: 600,
              color: lender.rbi_registered ? 'var(--low)' : 'var(--critical)',
            }}>
              {lender.rbi_registered ? t('rbi_registered') : t('not_rbi_registered')}
            </span>
          </div>
        </div>

        {/* Reputation score */}
        <div style={{ background: 'var(--surface2)', borderRadius: 10, padding: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Reputation Score</span>
            <span style={{ fontWeight: 700, color: scoreColor }}>{lender.reputation_score}/100</span>
          </div>
          <div style={{ background: 'var(--border)', borderRadius: 999, height: 6 }}>
            <div style={{
              width: `${lender.reputation_score}%`, height: '100%',
              background: scoreColor, borderRadius: 999,
            }} />
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: 10 }}>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('complaint_count')}</p>
            <p style={{ fontWeight: 700, fontSize: '1.1rem', color: lender.complaint_count > 1000 ? 'var(--high)' : 'var(--text)' }}>
              {lender.complaint_count?.toLocaleString()}
            </p>
          </div>
          <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: 10 }}>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('avg_interest')}</p>
            <p style={{ fontWeight: 700, fontSize: '1.1rem', color: lender.avg_interest_rate > 24 ? 'var(--high)' : 'var(--text)' }}>
              {lender.avg_interest_rate}% p.a.
            </p>
          </div>
        </div>

        {/* Known red flags */}
        {lender.known_red_flags?.length > 0 && (
          <div style={{ borderRadius: 8, border: '1px solid rgba(249,115,22,0.3)', padding: 12 }}>
            <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--high)', marginBottom: 6 }}>
              <AlertCircle size={12} style={{ marginRight: 4 }} />
              Known Issues
            </p>
            {lender.known_red_flags.map((flag, i) => (
              <p key={i} style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                • {flag}
              </p>
            ))}
          </div>
        )}

        {lender.rbi_action_history && (
          <div style={{ borderRadius: 8, background: 'rgba(239,68,68,0.08)', padding: 12 }}>
            <p style={{ fontSize: '0.82rem', color: 'var(--critical)' }}>
              ⚠️ {lender.rbi_action_history}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
