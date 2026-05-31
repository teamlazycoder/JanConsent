import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { ArrowLeft, Send } from 'lucide-react';
import RedFlagHighlighter from '../components/RedFlagHighlighter';
import LenderReputation from '../components/LenderReputation';
import AuditLog from '../components/AuditLog';
import ReportDownloader from '../components/ReportDownloader';
import VoiceRecorder from '../components/VoiceRecorder';
import { askQuestion, getAuditLog } from '../services/api';
import { saveToHistory } from '../services/storage';
import api from '../services/api';

export default function AnalysisPage() {
  const { documentId } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [asking, setAsking] = useState(false);
  const [auditLog, setAuditLog] = useState([]);
  const chatEndRef = useRef(null);

  useEffect(() => {
    async function loadAnalysis() {
      // 1. Try sessionStorage first (set by Home page after fresh analysis)
      const stored = sessionStorage.getItem(`analysis_${documentId}`);
      if (stored) {
        try {
          const data = JSON.parse(stored);
          setAnalysis(data);
          saveToHistory({ documentId, riskScore: data.riskScore, riskLabel: data.riskLabel });
          setLoading(false);
          return;
        } catch {
          sessionStorage.removeItem(`analysis_${documentId}`);
        }
      }

      // 2. Fallback: fetch from API by document ID (used when navigating from History)
      try {
        const data = await api.get(`/analysis/by-document/${documentId}`);
        setAnalysis(data);
        saveToHistory({ documentId, riskScore: data.riskScore, riskLabel: data.riskLabel });
      } catch (err) {
        setLoadError(err.message || 'Analysis not found');
      } finally {
        setLoading(false);
      }
    }

    loadAnalysis();
    getAuditLog(documentId).then(setAuditLog).catch(() => {});
  }, [documentId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const handleAsk = async () => {
    if (!question.trim()) return;
    const q = question.trim();
    setQuestion('');
    setAsking(true);

    // Optimistic add user message
    setChatHistory(prev => [...prev, { role: 'user', content: q }]);

    try {
      const { answer } = await askQuestion(documentId, q, i18n.language, chatHistory);
      setChatHistory(prev => [...prev, { role: 'assistant', content: answer }]);
    } catch (err) {
      toast.error(err.message || 'Failed to get answer');
      // Remove optimistic user message on failure
      setChatHistory(prev => prev.slice(0, -1));
    } finally {
      setAsking(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 40, height: 40, borderRadius: '50%',
            border: '3px solid var(--border)', borderTopColor: 'var(--accent)',
            animation: 'spin 1s linear infinite', margin: '0 auto 12px',
          }} />
          <p style={{ color: 'var(--text-muted)' }}>Loading analysis...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (loadError) {
    return (
      <div style={{ maxWidth: 480, margin: '80px auto', textAlign: 'center', padding: '0 24px' }}>
        <p style={{ color: 'var(--critical)', marginBottom: 16 }}>
          Could not load analysis: {loadError}
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          <ArrowLeft size={16} /> Go Home
        </button>
      </div>
    );
  }

  if (!analysis) return null;

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
      <button className="btn btn-secondary" onClick={() => navigate('/')} style={{ marginBottom: 24 }}>
        <ArrowLeft size={16} /> Back
      </button>

      <div className="analysis-grid">
        {/* Left: main content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, minWidth: 0 }}>
          <RedFlagHighlighter
            redFlags={analysis.redFlags || []}
            riskScore={analysis.riskScore}
            riskLabel={analysis.riskLabel}
          />

          {/* AI Analysis */}
          <div className="card">
            <h3 style={{ marginBottom: 16, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              🤖 {t('ai_analysis')}
            </h3>
            <div style={{
              color: 'var(--text)', lineHeight: 1.85, fontSize: '0.92rem',
              whiteSpace: 'pre-wrap', wordBreak: 'break-word',
            }}>
              {analysis.aiAnalysis}
            </div>
          </div>

          {/* Q&A Chat */}
          <div className="card">
            <h3 style={{ marginBottom: 16, fontSize: '1rem' }}>💬 {t('ask_question')}</h3>

            {chatHistory.length > 0 && (
              <div style={{ marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 400, overflowY: 'auto' }}>
                {chatHistory.map((msg, i) => (
                  <div key={i} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  }}>
                    <div style={{
                      maxWidth: '80%',
                      padding: '10px 14px',
                      borderRadius: msg.role === 'user' ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                      background: msg.role === 'user' ? 'var(--accent)' : 'var(--surface2)',
                      color: msg.role === 'user' ? '#0a0f1e' : 'var(--text)',
                      fontSize: '0.88rem', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                    }}>
                      {msg.content}
                    </div>
                  </div>
                ))}
                {asking && (
                  <div style={{ display: 'flex', gap: 4, padding: '8px 14px', alignItems: 'center' }}>
                    {[0, 1, 2].map(i => (
                      <div key={i} style={{
                        width: 6, height: 6, borderRadius: '50%', background: 'var(--text-muted)',
                        animation: `bounce 1.4s ${i * 0.16}s infinite`,
                      }} />
                    ))}
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              <VoiceRecorder onTranscript={setQuestion} />
              <input
                value={question}
                onChange={e => setQuestion(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !asking) { e.preventDefault(); handleAsk(); } }}
                placeholder={t('ask_placeholder')}
                disabled={asking}
                style={{
                  flex: 1, padding: '10px 14px', borderRadius: 10,
                  border: '1px solid var(--border)', background: 'var(--surface2)',
                  color: 'var(--text)', fontFamily: 'var(--font-body)', fontSize: '0.9rem',
                  outline: 'none', transition: 'border-color 0.2s',
                }}
                onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                onBlur={e => e.target.style.borderColor = 'var(--border)'}
              />
              <button
                className="btn btn-primary"
                onClick={handleAsk}
                disabled={asking || !question.trim()}
                style={{ padding: '10px 16px', flexShrink: 0 }}
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Right: sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {analysis.lenderInfo && <LenderReputation lender={analysis.lenderInfo} />}
          <ReportDownloader analysis={analysis} documentName={documentId} />
          <AuditLog entries={auditLog} />
        </div>
      </div>

      <style>{`
        .analysis-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 340px;
          gap: 24px;
          align-items: start;
        }
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0) scale(0.7); opacity: 0.4; }
          40% { transform: translateY(-4px) scale(1); opacity: 1; }
        }
        @media (max-width: 900px) {
          .analysis-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
