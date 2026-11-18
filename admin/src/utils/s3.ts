import { getAdminToken } from '../api/client';

/**
 * AWS S3 Media Utilities for Rudhvi Admin Dashboard
 * Uploads images and videos to AWS S3 via the backend /media/upload endpoint
 * and resolves stored keys/paths to AWS S3 URLs.
 */

const API_BASE_URL: string =
  (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export interface S3ClientConfig {
  region: string;
  bucketName: string;
  baseUrl: string;
  isConfigured: boolean;
}

export const getS3Config = (): S3ClientConfig => {
  const region = import.meta.env.VITE_AWS_REGION || 'ap-south-1';
  const bucketName = import.meta.env.VITE_AWS_S3_BUCKET_NAME || '';
  const explicitBaseUrl = import.meta.env.VITE_AWS_S3_BASE_URL || '';

  const baseUrl = explicitBaseUrl
    ? explicitBaseUrl.replace(/\/+$/, '')
    : bucketName
    ? `https://${bucketName}.s3.${region}.amazonaws.com`
    : '';

  return {
    region,
    bucketName,
    baseUrl,
    isConfigured: Boolean(baseUrl || bucketName),
  };
};

/**
 * Resolves any image/video key or path into an AWS S3 URL.
 */
export const getS3ImageUrl = (keyOrPath: string): string => {
  if (!keyOrPath) return '';
  if (
    keyOrPath.startsWith('http://') ||
    keyOrPath.startsWith('https://') ||
    keyOrPath.startsWith('data:') ||
    keyOrPath.startsWith('blob:')
  ) {
    return keyOrPath;
  }

  // Preserve local static assets served from public/
  if (
    keyOrPath.startsWith('/pujas/') ||
    keyOrPath.startsWith('/banners/') ||
    keyOrPath.startsWith('/products/') ||
    keyOrPath.startsWith('/assets/') ||
    keyOrPath.startsWith('/')
  ) {
    return keyOrPath;
  }

  const { baseUrl } = getS3Config();
  const cleanKey = keyOrPath.replace(/^\/+/, '');

  if (baseUrl && (cleanKey.startsWith('uploads/') || cleanKey.startsWith('media/'))) {
    return `${baseUrl}/${cleanKey}`;
  }

  return `/${cleanKey}`;
};

/**
 * Uploads an image or video File to AWS S3 via backend /media/upload.
 * Returns the live AWS S3 URL, key, and original file name.
 */
export const uploadMediaToS3 = async (
  file: File,
  folder: string = 'uploads'
): Promise<{ url: string; key: string; name: string }> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', folder);

  const token = getAdminToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}/media/upload`, {
    method: 'POST',
    headers,
    body: formData,
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success || !payload?.data?.url) {
    throw new Error(payload?.message || `Failed to upload ${file.name} to AWS S3`);
  }

  return {
    url: payload.data.url,
    key: payload.data.key,
    name: payload.data.name || file.name,
  };
};

/**
 * Alias for image uploads to AWS S3.
 */
export const uploadImageToS3 = uploadMediaToS3;
