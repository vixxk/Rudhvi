import { env } from '../config/env';

/**
 * AWS S3 Utility for Rudhvi Backend
 * Centralizes S3 URL resolution, key formatting, and upload helpers.
 */

export interface S3Config {
  region: string;
  bucketName: string;
  baseUrl: string;
  accessKeyId: string;
  secretAccessKey: string;
  isConfigured: boolean;
}

export const getS3Config = (): S3Config => {
  const region = env.AWS_REGION || 'ap-south-1';
  const bucketName = env.AWS_S3_BUCKET_NAME || 'rudhvi-assets';
  const baseUrl = env.AWS_S3_BASE_URL || `https://${bucketName}.s3.${region}.amazonaws.com`;
  const accessKeyId = env.AWS_ACCESS_KEY_ID || '';
  const secretAccessKey = env.AWS_SECRET_ACCESS_KEY || '';
  const isConfigured = Boolean(accessKeyId && secretAccessKey && bucketName);

  return {
    region,
    bucketName,
    baseUrl: baseUrl.replace(/\/+$/, ''),
    accessKeyId,
    secretAccessKey,
    isConfigured,
  };
};

/**
 * Resolves an image path or key to its full AWS S3 URL.
 * If already an absolute http/https URL, returns as-is.
 */
export const getS3ImageUrl = (keyOrPath: string): string => {
  if (!keyOrPath) return '';
  if (keyOrPath.startsWith('http://') || keyOrPath.startsWith('https://')) {
    return keyOrPath;
  }

  const { baseUrl } = getS3Config();
  const cleanKey = keyOrPath.replace(/^\/+/, '');
  return `${baseUrl}/${cleanKey}`;
};

/**
 * Builds standard S3 asset key with timestamp and slug
 */
export const buildS3Key = (folder: string, originalName: string): string => {
  const sanitized = originalName.toLowerCase().replace(/[^a-z0-9.-]/g, '-');
  const timestamp = Date.now();
  const cleanFolder = folder.replace(/^\/+|\/+$/g, '');
  return `${cleanFolder}/${timestamp}-${sanitized}`;
};
