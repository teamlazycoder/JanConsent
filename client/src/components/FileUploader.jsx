import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useTranslation } from 'react-i18next';
import { Upload, FileText, Image, X } from 'lucide-react';

export default function FileUploader({ onFileSelect, disabled }) {
  const { t } = useTranslation();
  const [selectedFile, setSelectedFile] = useState(null);

  const onDrop = useCallback((accepted) => {
    const file = accepted[0];
    if (file) {
      setSelectedFile(file);
      onFileSelect(file);
    }
  }, [onFileSelect]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
    },
    maxSize: 10 * 1024 * 1024,
    multiple: false,
    disabled,
  });

  const clearFile = (e) => {
    e.stopPropagation();
    setSelectedFile(null);
    onFileSelect(null);
  };

  const getFileIcon = (file) => {
    if (file.type === 'application/pdf') return <FileText size={32} color="var(--accent)" />;
    return <Image size={32} color="var(--accent)" />;
  };

  return (
    <div
      {...getRootProps()}
      style={{
        border: `2px dashed ${isDragActive ? 'var(--accent)' : selectedFile ? 'var(--accent3)' : 'var(--border)'}`,
        borderRadius: 'var(--radius)',
        padding: 40,
        textAlign: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        background: isDragActive ? 'rgba(245,158,11,0.05)' : selectedFile ? 'rgba(16,185,129,0.05)' : 'var(--surface2)',
        transition: 'all 0.3s',
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <input {...getInputProps()} />

      {selectedFile ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          {getFileIcon(selectedFile)}
          <div>
            <p style={{ fontWeight: 600, color: 'var(--text)' }}>{selectedFile.name}</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
          <button
            onClick={clearFile}
            style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '4px 12px', borderRadius: 6,
              border: '1px solid var(--border)', background: 'transparent',
              color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem',
            }}
          >
            <X size={12} /> Remove
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <Upload size={36} color={isDragActive ? 'var(--accent)' : 'var(--text-muted)'} />
          <div>
            <p style={{ color: isDragActive ? 'var(--accent)' : 'var(--text)', fontWeight: 500 }}>
              {isDragActive ? 'Drop it here!' : t('drag_drop')}
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: 4 }}>
              {t('supported_formats')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
