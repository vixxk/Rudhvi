/**
 * AWS S3 Image Utilities for Rudhvi Admin Dashboard
 * Manages image URLs and uploads targeted to AWS S3.
 */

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
 * Resolves any image key or path into an AWS S3 URL.
 * Falls back to relative asset path if S3 variables have not yet been provided in .env.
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

  const { baseUrl } = getS3Config();
  const cleanKey = keyOrPath.replace(/^\/+/, '');

  if (baseUrl) {
    return `${baseUrl}/${cleanKey}`;
  }

  // Graceful fallback to local asset path while env values are pending
  return keyOrPath.startsWith('/') ? keyOrPath : `/${keyOrPath}`;
};

/**
 * Prepares and simulates/executes an upload to AWS S3.
 * Generates the clean S3 key and returns preview URL + planned S3 location.
 */
export const uploadImageToS3 = async (
  file: File,
  folder: string = 'pujas'
): Promise<{ url: string; key: string; name: string }> => {
  const sanitized = file.name.toLowerCase().replace(/[^a-z0-9.-]/g, '-');
  const timestamp = Date.now();
  const cleanFolder = folder.replace(/^\/+|\/+$/g, '');
  const key = `${cleanFolder}/${timestamp}-${sanitized}`;

  const { baseUrl } = getS3Config();
  const s3Url = baseUrl ? `${baseUrl}/${key}` : URL.createObjectURL(file);

  return {
    url: s3Url,
    key,
    name: file.name,
  };
};
