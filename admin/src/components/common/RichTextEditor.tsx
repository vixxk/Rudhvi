import React, { useEffect, useRef, useState } from 'react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
  hasError?: boolean;
}

export function stripHtml(html?: string): string {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6])>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeRichHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write formatted content here...',
  minHeight = 120,
  hasError = false,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const lastEmittedRef = useRef<string>(value || '');

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const incoming = value || '';
    if (incoming !== lastEmittedRef.current && el.innerHTML !== incoming) {
      el.innerHTML = incoming;
      lastEmittedRef.current = incoming;
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const cleaned = sanitizeRichHtml(el.innerHTML);
    const normalized = stripHtml(cleaned) ? cleaned : '';
    lastEmittedRef.current = normalized;
    onChange(normalized);
  };

  const applyCommand = (command: string, commandValue?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand(command, false, commandValue);
    } catch {
      // Fallback no-op if browser blocks execCommand
    }
    emitChange();
  };

  const isEmpty = !stripHtml(value);

  return (
    <div
      style={{
        border: `1px solid ${hasError ? '#DC2626' : isFocused ? '#C2410C' : '#D5CEBF'}`,
        borderRadius: '8px',
        backgroundColor: '#FFFFFF',
        boxShadow: isFocused ? '0 0 0 3px rgba(194, 65, 12, 0.15)' : 'none',
        overflow: 'hidden',
        transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
      }}
    >
      {/* Formatting Toolbar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '0.25rem',
          padding: '0.4rem 0.6rem',
          backgroundColor: '#FAF8F5',
          borderBottom: '1px solid #E8E2D5',
        }}
      >
        {[
          { label: 'B', title: 'Bold', cmd: 'bold', style: { fontWeight: 800 } },
          { label: 'I', title: 'Italic', cmd: 'italic', style: { fontStyle: 'italic' } },
          { label: 'U', title: 'Underline', cmd: 'underline', style: { textDecoration: 'underline' } },
          { label: 'H3', title: 'Subheading', cmd: 'formatBlock', val: '<h3>', style: { fontWeight: 700 } },
          { label: '• List', title: 'Bullet List', cmd: 'insertUnorderedList', style: {} },
          { label: '1. List', title: 'Numbered List', cmd: 'insertOrderedList', style: {} },
          { label: 'Clear', title: 'Clear Formatting', cmd: 'removeFormat', style: { color: '#64748B' } },
        ].map((btn) => (
          <button
            key={btn.title}
            type="button"
            title={btn.title}
            onMouseDown={(e) => {
              e.preventDefault();
              applyCommand(btn.cmd, btn.val);
            }}
            style={{
              padding: '0.25rem 0.5rem',
              borderRadius: '5px',
              border: '1px solid #E2DDD2',
              backgroundColor: '#FFFFFF',
              color: '#334155',
              fontSize: '0.75rem',
              cursor: 'pointer',
              lineHeight: 1.2,
              ...btn.style,
            }}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Editable Surface */}
      <div style={{ position: 'relative' }}>
        {isEmpty && !isFocused && (
          <div
            style={{
              position: 'absolute',
              top: '0.65rem',
              left: '0.85rem',
              right: '0.85rem',
              color: '#94A3B8',
              fontSize: '0.88rem',
              pointerEvents: 'none',
            }}
          >
            {placeholder}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            emitChange();
          }}
          onInput={emitChange}
          style={{
            minHeight: `${minHeight}px`,
            padding: '0.65rem 0.85rem',
            fontSize: '0.88rem',
            lineHeight: 1.55,
            color: '#1E293B',
            outline: 'none',
            overflowY: 'auto',
          }}
        />
      </div>
    </div>
  );
};

export default RichTextEditor;

