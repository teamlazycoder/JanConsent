import React from 'react';
import { Activity, Upload, Search, MessageSquare } from 'lucide-react';

const ACTION_ICONS = {
  document_uploaded: <Upload size={14} />,
  document_analyzed: <Search size={14} />,
  question_asked: <MessageSquare size={14} />,
};

export default function AuditLog({ entries = [] }) {
  return (
    <div className="card">
      <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, fontSize: '1rem' }}>
        <Activity size={18} color="var(--accent)" />
        Audit Log
      </h3>

      {entries.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.9rem' }}>No entries yet</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {entries.map((entry, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '8px 12px', borderRadius: 8,
              background: 'var(--surface2)', fontSize: '0.85rem',
            }}>
              <span style={{ color: 'var(--accent)' }}>
                {ACTION_ICONS[entry.action] || <Activity size={14} />}
              </span>
              <span style={{ flex: 1, color: 'var(--text)' }}>
                {entry.action.replace(/_/g, ' ')}
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                {new Date(entry.created_at).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
