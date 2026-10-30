/**
 * AWS S3 Image Utilities for Rudhvi Mobile App (React Native / Expo)
 * Resolves remote image paths to AWS S3 bucket assets.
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

  const region = process.env.EXPO_PUBLIC_AWS_REGION || 'ap-south-1';
  const bucketName = process.env.EXPO_PUBLIC_AWS_S3_BUCKET_NAME || '';
  const explicitBaseUrl = process.env.EXPO_PUBLIC_AWS_S3_BASE_URL || '';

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
