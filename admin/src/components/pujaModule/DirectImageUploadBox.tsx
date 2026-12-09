import React, { useRef, useState } from 'react';
import { uploadAdminMedia } from './mediaHelper';

interface DirectImageUploadBoxProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder: string;
  required?: boolean;
  helperText?: string;
  previewAspect?: 'square' | 'wide';
  emptyHint?: string;
  onError?: (msg: string) => void;
  onUploaded?: () => void;
}

export const DirectImageUploadBox: React.FC<DirectImageUploadBoxProps> = ({
  label,
  value,
  onChange,
  folder,
  required = false,
  helperText,
  previewAspect = 'square',
  emptyHint = 'Click or drag & drop an image file here',
  onError,
  onUploaded,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onError?.('Please choose an image file (PNG, JPG, WebP).');
      return;
    }
    try {
      setUploading(true);
      const uploaded = await uploadAdminMedia(file, folder);
      onChange(uploaded.url);
      onUploaded?.();
    } catch (err: any) {
      onError?.(err?.message || 'Image upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const previewWidth = previewAspect === 'wide' ? '220px' : '92px';
  const previewHeight = previewAspect === 'wide' ? '106px' : '72px';

  return (
    <div className="form-field-group">
      <label className="form-field-label">
        {label}
        {required ? ' *' : ''}
      </label>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {value ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            padding: '0.65rem 0.8rem',
            borderRadius: '10px',
            border: '1px solid #E2E8F0',
            backgroundColor: '#FFFDF9',
            flexWrap: 'wrap',
          }}
        >
          <img
            src={value}
            alt={label}
            style={{
              width: previewWidth,
              height: previewHeight,
              objectFit: 'cover',
              borderRadius: '8px',
              border: '1px solid #EAE5DC',
              backgroundColor: '#F8FAFC',
              flexShrink: 0,
            }}
          />
          <div style={{ flex: 1, minWidth: '140px', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#15803D' }}>
              ✓ Image ready
            </span>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.32rem 0.75rem', fontSize: '0.78rem' }}
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
              >
                {uploading ? 'Uploading...' : 'Replace Image'}
              </button>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.32rem 0.75rem', fontSize: '0.78rem', color: '#DC2626', borderColor: '#FCA5A5' }}
                disabled={uploading}
                onClick={() => onChange('')}
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onClick={() => !uploading && inputRef.current?.click()}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          style={{
            padding: '1rem',
            borderRadius: '10px',
            border: `1.5px dashed ${isDragging ? '#EA580C' : '#CBD5E1'}`,
            backgroundColor: isDragging ? '#FFF7ED' : '#FAF8F5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            cursor: uploading ? 'wait' : 'pointer',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
            <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#1E293B' }}>
              {uploading ? 'Uploading image...' : emptyHint}
            </span>
            <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
              Select PNG, JPG, or WebP from your computer
            </span>
          </div>
          <button
            type="button"
            className="secondary-outline-btn"
            style={{ whiteSpace: 'nowrap', pointerEvents: 'none' }}
          >
            {uploading ? 'Uploading...' : '+ Upload Image'}
          </button>
        </div>
      )}

      {helperText && (
        <small style={{ color: '#64748B', fontSize: '0.74rem', marginTop: '0.2rem' }}>{helperText}</small>
      )}
    </div>
  );
};

export default DirectImageUploadBox;

