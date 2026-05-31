import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Shield, ChevronRight, Zap, Globe, Eye } from 'lucide-react';
import FileUploader from '../components/FileUploader';
import { uploadDocument, analyzeDocument } from '../services/api';

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleAnalyze = async () => {
    if (!file) {
      toast.error('Please select a document first');
      return;
    }

    setUploading(true);
    try {
      toast.loading('Uploading document...', { id: 'upload' });
      const uploadResult = await uploadDocument(file, setProgress);

      toast.loading('Analyzing with AI...', { id: 'upload' });
      const analysis = await analyzeDocument(uploadResult.documentId, i18n.language);

      // Store analysis result for the Analysis page to pick up
      sessionStorage.setItem(
        `analysis_${uploadResult.documentId}`,
        JSON.stringify(analysis)
      );

      toast.success('Analysis complete!', { id: 'upload' });
      navigate(`/analysis/${uploadResult.documentId}`);
    } catch (err) {
      toast.error(err.message || t('error_generic'), { id: 'upload' });
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '48px 24px' }}>
      {/* Hero */}
      <div style={{ textAlign: 'center', marginBottom: 48 }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: 72, height: 72, borderRadius: '50%',
          background: 'rgba(245,158,11,0.1)', border: '2px solid rgba(245,158,11,0.3)',
          marginBottom: 20,
        }}>
          <Shield size={32} color="var(--accent)" />
        </div>
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(2rem, 5vw, 3rem)',
          fontWeight: 800, color: 'var(--text)', lineHeight: 1.1, marginBottom: 12,
        }}>
          {t('app_name')}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: 480, margin: '0 auto' }}>
          {t('tagline')}
        </p>
      </div>

      {/* Features strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 36 }}>
        {[
          { icon: <Eye size={18} />, label: 'AI Red Flag Detection' },
          { icon: <Globe size={18} />, label: '3 Languages' },
          { icon: <Zap size={18} />, label: 'Instant Analysis' },
        ].map((feat, i) => (
          <div key={i} style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
            padding: 14, background: 'var(--surface)',
            borderRadius: 10, border: '1px solid var(--border)',
          }}>
            <span style={{ color: 'var(--accent)' }}>{feat.icon}</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              {feat.label}
            </span>
          </div>
        ))}
      </div>

      {/* Upload zone */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ marginBottom: 16, fontSize: '1.1rem' }}>{t('upload_document')}</h2>
        <FileUploader onFileSelect={setFile} disabled={uploading} />

        {uploading && progress > 0 && (
          <div style={{ marginTop: 12 }}>
            <div style={{ background: 'var(--border)', borderRadius: 999, height: 4 }}>
              <div style={{
                width: `${progress}%`, height: '100%',
                background: 'var(--accent)', borderRadius: 999, transition: 'width 0.3s',
              }} />
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Uploading... {progress}%
            </p>
          </div>
        )}

        <button
          className="btn btn-primary"
          onClick={handleAnalyze}
          disabled={!file || uploading}
          style={{ width: '100%', justifyContent: 'center', marginTop: 16 }}
        >
          {uploading ? t('analyzing') : <>{t('analyze')} <ChevronRight size={18} /></>}
        </button>
      </div>

      <p style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
        Jan Consent is an informational tool only. Always consult a legal professional
        before signing any loan agreement. Your documents are processed securely.
      </p>
    </div>
  );
}
