import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getS3ImageUrl } from '../../utils/s3';

const API_BASE_URL: string =
  (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export function buildAdminStreamProxyUrl(rawUrl: string): string {
  const resolved = getS3ImageUrl(String(rawUrl || '').trim());
  if (!resolved) return '';
  if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
    return `${API_BASE_URL}/media/stream-video?url=${encodeURIComponent(resolved)}`;
  }
  return resolved;
}

function formatDurationBadge(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export interface AdminVideoThumbnailProps {
  videoUrl: string;
  thumbnailUrl?: string;
  title?: string;
  width?: number;
  height?: number;
  onPlay: () => void;
}

/**
 * Non-autoplaying video thumbnail preview for Admin tables/settings.
 * Loads metadata frame strictly paused; clicking triggers AdminVideoPreviewModal.
 */
export const AdminVideoThumbnail: React.FC<AdminVideoThumbnailProps> = ({
  videoUrl,
  thumbnailUrl,
  title = 'Play video',
  width = 104,
  height = 62,
  onPlay,
}) => {
  const resolvedVideoUrl = useMemo(() => getS3ImageUrl(String(videoUrl || '').trim()), [videoUrl]);
  const resolvedThumbUrl = useMemo(
    () => getS3ImageUrl(String(thumbnailUrl || '').trim()),
    [thumbnailUrl]
  );

  const [useProxyFallback, setUseProxyFallback] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [frameReady, setFrameReady] = useState(false);

  useEffect(() => {
    setUseProxyFallback(false);
    setDurationSec(0);
    setFrameReady(false);
  }, [resolvedVideoUrl]);

  const activePreviewUrl = useMemo(() => {
    if (!resolvedVideoUrl) return '';
    const base = useProxyFallback ? buildAdminStreamProxyUrl(resolvedVideoUrl) : resolvedVideoUrl;
    if ((base.startsWith('http://') || base.startsWith('https://')) && !base.includes('#')) {
      return `${base}#t=0.15`;
    }
    return base;
  }, [resolvedVideoUrl, useProxyFallback]);

  return (
    <button
      type="button"
      onClick={onPlay}
      title={`Play: ${title}`}
      aria-label={`Play ${title}`}
      style={{
        position: 'relative',
        width: `${width}px`,
        height: `${height}px`,
        minWidth: `${width}px`,
        borderRadius: '8px',
        overflow: 'hidden',
        border: '1px solid #CBD5E1',
        backgroundColor: '#0F172A',
        padding: 0,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {resolvedThumbUrl ? (
        <img
          src={resolvedThumbUrl}
          alt={title}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : activePreviewUrl ? (
        <video
          src={activePreviewUrl}
          preload="metadata"
          muted
          playsInline
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            vid.pause();
            if (Number.isFinite(vid.duration) && vid.duration > 0) {
              setDurationSec(vid.duration);
              if (vid.currentTime < 0.05 && vid.duration > 0.25) {
                try {
                  vid.currentTime = Math.min(0.2, vid.duration * 0.1);
                } catch {
                  // Ignore preview frame seek failure
                }
              }
            }
          }}
          onLoadedData={() => setFrameReady(true)}
          onSeeked={() => setFrameReady(true)}
          onError={() => {
            if (!useProxyFallback && resolvedVideoUrl.startsWith('http')) {
              setUseProxyFallback(true);
            }
          }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            opacity: frameReady ? 1 : 0.72,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {/* Play icon badge overlay */}
      <span
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(15, 23, 42, 0.28)',
          pointerEvents: 'none',
        }}
      >
        <span
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '999px',
            background: 'rgba(158, 27, 34, 0.92)',
            border: '1.5px solid #FDE68A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(0,0,0,0.35)',
          }}
        >
          <span
            style={{
              marginLeft: '2px',
              width: 0,
              height: 0,
              borderTop: '5px solid transparent',
              borderBottom: '5px solid transparent',
              borderLeft: '9px solid #FFFFFF',
            }}
          />
        </span>
      </span>

      {durationSec > 0 && (
        <span
          style={{
            position: 'absolute',
            right: '4px',
            bottom: '4px',
            fontSize: '0.64rem',
            fontWeight: 700,
            color: '#FFFFFF',
            backgroundColor: 'rgba(15, 23, 42, 0.78)',
            padding: '1px 5px',
            borderRadius: '4px',
            lineHeight: 1.3,
            pointerEvents: 'none',
          }}
        >
          {formatDurationBadge(durationSec)}
        </span>
      )}
    </button>
  );
};

export interface AdminVideoPreviewModalProps {
  video: { url: string; title?: string } | null;
  onClose: () => void;
}

/**
 * Full-control modal video player for Admin preview with fast stream proxy fallback
 * and guaranteed unmuted audio controls (never autoplays unless user clicked Play).
 */
export const AdminVideoPreviewModal: React.FC<AdminVideoPreviewModalProps> = ({
  video,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const resolvedUrl = useMemo(() => getS3ImageUrl(String(video?.url || '').trim()), [video?.url]);

  const [useCompatibleStream, setUseCompatibleStream] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setUseCompatibleStream(false);
    setIsBuffering(Boolean(resolvedUrl));
    setIsMuted(false);
    setPlaybackRate(1);
    setErrorMsg(null);
  }, [resolvedUrl]);

  useEffect(() => {
    if (!video) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [video, onClose]);

  const activeSrc = useMemo(() => {
    if (!resolvedUrl) return '';
    return useCompatibleStream ? buildAdminStreamProxyUrl(resolvedUrl) : resolvedUrl;
  }, [resolvedUrl, useCompatibleStream]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !activeSrc) return;
    el.muted = isMuted;
    el.volume = 1.0;
    el.playbackRate = playbackRate;
  }, [activeSrc, isMuted, playbackRate]);

  if (!video || !resolvedUrl) return null;

  const handleSkip = (deltaSec: number) => {
    const el = videoRef.current;
    if (!el) return;
    const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0;
    const next = Math.max(0, el.currentTime + deltaSec);
    el.currentTime = dur > 0 ? Math.min(dur, next) : next;
  };

  const handleToggleMute = () => {
    const el = videoRef.current;
    const next = !isMuted;
    setIsMuted(next);
    if (el) {
      el.muted = next;
      if (!next) el.volume = 1.0;
    }
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackRate(speed);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(15, 23, 42, 0.78)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '780px',
          backgroundColor: '#0F172A',
          borderRadius: '14px',
          border: '1px solid rgba(255,255,255,0.14)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
          overflow: 'hidden',
          color: '#F8FAFC',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.8rem 1rem',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: '0.95rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: '1rem' }}>
            {video.title || 'Video Preview'}
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: 'none',
              color: '#FFFFFF',
              width: '32px',
              height: '32px',
              borderRadius: '999px',
              cursor: 'pointer',
              fontSize: '0.95rem',
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        {/* Viewport */}
        <div style={{ position: 'relative', backgroundColor: '#020617', display: 'flex', justifyContent: 'center' }}>
          <video
            ref={videoRef}
            key={activeSrc}
            src={activeSrc}
            controls
            playsInline
            preload="auto"
            muted={isMuted}
            onLoadStart={() => {
              setIsBuffering(true);
              setErrorMsg(null);
            }}
            onLoadedMetadata={(e) => {
              const el = e.currentTarget;
              el.muted = isMuted;
              el.volume = 1.0;
              el.playbackRate = playbackRate;
            }}
            onCanPlay={(e) => {
              setIsBuffering(false);
              setErrorMsg(null);
              const el = e.currentTarget;
              el.muted = isMuted;
              el.volume = 1.0;
              if (el.paused) {
                el.play().catch(() => {
                  // Allow manual click on play button if browser restricts audio playback
                });
              }
            }}
            onWaiting={() => setIsBuffering(true)}
            onPlaying={() => setIsBuffering(false)}
            onVolumeChange={(e) => {
              setIsMuted(e.currentTarget.muted || e.currentTarget.volume === 0);
            }}
            onError={() => {
              if (!useCompatibleStream && resolvedUrl.startsWith('http')) {
                setUseCompatibleStream(true);
                setIsBuffering(true);
                return;
              }
              setIsBuffering(false);
              setErrorMsg('Unable to play this video format directly in the browser.');
            }}
            style={{
              width: '100%',
              maxHeight: '64vh',
              backgroundColor: '#000000',
              display: 'block',
            }}
          />

          {isBuffering && !errorMsg && (
            <div
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                padding: '4px 10px',
                borderRadius: '999px',
                backgroundColor: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(255,255,255,0.2)',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#FDE68A',
                pointerEvents: 'none',
              }}
            >
              Loading video...
            </div>
          )}

          {errorMsg && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(2, 6, 23, 0.86)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.65rem',
                padding: '1.5rem',
                textAlign: 'center',
              }}
            >
              <div style={{ color: '#FCA5A5', fontSize: '0.9rem', fontWeight: 600 }}>{errorMsg}</div>
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  color: '#FDE68A',
                  textDecoration: 'underline',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                Open source video in new tab
              </a>
            </div>
          )}
        </div>

        {/* Fast Transport, Audio & Speed Bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
            padding: '0.75rem 1rem',
            backgroundColor: '#111827',
            borderTop: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleSkip(-10)}
              style={{
                padding: '0.3rem 0.6rem',
                borderRadius: '6px',
                border: '1px solid rgba(255,255,255,0.18)',
                background: 'rgba(255,255,255,0.07)',
                color: '#F8FAFC',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ↺ -10s
            </button>
            <button
              type="button"
              onClick={() => handleSkip(10)}
              style={{
                padding: '0.3rem 0.6rem',
                borderRadius: '6px',
                border: '1px solid rgba(255,255,255,0.18)',
                background: 'rgba(255,255,255,0.07)',
                color: '#F8FAFC',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              +10s ↻
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              style={{
                padding: '0.3rem 0.65rem',
                borderRadius: '6px',
                border: isMuted ? '1px solid #F87171' : '1px solid #34D399',
                background: isMuted ? 'rgba(239,68,68,0.16)' : 'rgba(16,185,129,0.16)',
                color: '#F8FAFC',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {isMuted ? '🔇 Unmute Audio' : '🔊 Audio On'}
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
            {[0.75, 1, 1.25, 1.5, 2].map((speed) => (
              <button
                key={speed}
                type="button"
                onClick={() => handleSpeedChange(speed)}
                style={{
                  padding: '0.24rem 0.48rem',
                  borderRadius: '6px',
                  border:
                    playbackRate === speed
                      ? '1px solid #D99426'
                      : '1px solid rgba(255,255,255,0.14)',
                  background: playbackRate === speed ? '#9E1B22' : 'transparent',
                  color: '#FFFFFF',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {speed}x
              </button>
            ))}

            {resolvedUrl.startsWith('http') && !useCompatibleStream && (
              <button
                type="button"
                onClick={() => setUseCompatibleStream(true)}
                title="Switch to backend-transcoded MP4/AAC compatibility stream if audio/seeking feels slow"
                style={{
                  marginLeft: '0.25rem',
                  padding: '0.24rem 0.55rem',
                  borderRadius: '6px',
                  border: '1px solid rgba(255,255,255,0.2)',
                  background: 'rgba(255,255,255,0.08)',
                  color: '#CBD5E1',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Compat Stream
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

