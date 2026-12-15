import {
  API_BASE_URL,
  AWS_REGION,
  AWS_S3_BUCKET_NAME,
  AWS_S3_BASE_URL,
} from '../config/env';
import {
  fetchWithTimeout,
  getSessionToken,
  LONG_API_TIMEOUT_MS,
  VIDEO_UPLOAD_TIMEOUT_MS,
} from '../api/apiClient';

export const MAX_REVIEW_VIDEO_BYTES = 60 * 1024 * 1024; // 60 MB

/**
 * AWS S3 Media Utilities for Rudhvi Mobile App (React Native / Expo)
 * Resolves remote image/video paths to AWS S3 bucket assets and uploads media to AWS S3.
 */

export const getS3ImageUrl = (keyOrPath: string): string => {
  if (!keyOrPath) return '';
  if (
    keyOrPath.startsWith('http://') ||
    keyOrPath.startsWith('https://') ||
    keyOrPath.startsWith('data:') ||
    keyOrPath.startsWith('file:')
  ) {
    return keyOrPath;
  }

  const region = AWS_REGION || 'ap-south-1';
  const bucketName = AWS_S3_BUCKET_NAME || '';
  const explicitBaseUrl = AWS_S3_BASE_URL || '';

  const baseUrl = explicitBaseUrl
    ? explicitBaseUrl.replace(/\/+$/, '')
    : bucketName
    ? `https://${bucketName}.s3.${region}.amazonaws.com`
    : '';

  const cleanKey = keyOrPath.replace(/^\/+/, '');

  if (baseUrl) {
    return `${baseUrl}/${cleanKey}`;
  }

  return keyOrPath;
};

/**
 * Uploads an image, video, or PDF from React Native to AWS S3 via backend /media/upload.
 */
export const uploadMediaToS3 = async (params: {
  uri: string;
  fileName: string;
  mimeType?: string;
  folder?: string;
}): Promise<{ url: string; key: string; name: string }> => {
  const formData = new FormData();
  formData.append('file', {
    uri: params.uri,
    name: params.fileName || `media-${Date.now()}`,
    type: params.mimeType || 'application/octet-stream',
  } as any);
  formData.append('folder', params.folder || 'mobile-uploads');

  const token = getSessionToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const isVideo = String(params.mimeType || '').toLowerCase().startsWith('video/');
  const response = await fetchWithTimeout(
    `${API_BASE_URL}/media/upload`,
    {
      method: 'POST',
      headers,
      body: formData,
    },
    isVideo ? VIDEO_UPLOAD_TIMEOUT_MS : LONG_API_TIMEOUT_MS
  );

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success || !payload?.data?.url) {
    throw new Error(payload?.message || 'Failed to upload media to AWS S3');
  }

  return {
    url: payload.data.url,
    key: payload.data.key,
    name: payload.data.name || params.fileName,
  };
};
