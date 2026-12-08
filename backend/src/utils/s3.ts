import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../config/env';

/**
 * AWS S3 Utility for Rudhvi Backend
 * Centralizes S3 client creation, direct buffer uploads, presigned URLs, and URL resolution.
 */

export interface S3Config {
  region: string;
  bucketName: string;
  baseUrl: string;
  accessKeyId: string;
  secretAccessKey: string;
  isConfigured: boolean;
}

let s3ClientInstance: S3Client | null = null;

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

export const getS3Client = (): S3Client => {
  const { region, accessKeyId, secretAccessKey, isConfigured } = getS3Config();
  if (!isConfigured) {
    throw new Error('AWS S3 is not configured. Please check AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_S3_BUCKET_NAME.');
  }
  if (!s3ClientInstance) {
    s3ClientInstance = new S3Client({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }
  return s3ClientInstance;
};

/**
 * Resolves an image/video path or key to its full AWS S3 URL.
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
  const cleanFolder = folder.replace(/^\/+|\/+$/g, '') || 'uploads';
  return `${cleanFolder}/${timestamp}-${sanitized}`;
};

/**
 * Uploads a file buffer directly to AWS S3 and returns the public S3 URL and key.
 */
export const uploadBufferToS3 = async (params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  folder?: string;
}): Promise<{
  url: string;
  key: string;
  bucket: string;
  contentType: string;
  size: number;
}> => {
  const { bucketName, isConfigured } = getS3Config();
  const key = buildS3Key(params.folder || 'uploads', params.originalName || 'file');

  if (isConfigured) {
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: params.buffer,
        ContentType: params.mimeType || 'application/octet-stream',
        CacheControl: 'public, max-age=31536000',
      })
    );

    return {
      url: getS3ImageUrl(key),
      key,
      bucket: bucketName,
      contentType: params.mimeType || 'application/octet-stream',
      size: params.buffer.length,
    };
  }

  // Graceful fallback for local development without live AWS credentials
  const dataUrl = `data:${params.mimeType || 'image/jpeg'};base64,${params.buffer.toString('base64')}`;
  return {
    url: dataUrl,
    key,
    bucket: bucketName || 'rudhvi-assets',
    contentType: params.mimeType || 'application/octet-stream',
    size: params.buffer.length,
  };
};

/**
 * Generates a presigned PUT URL for direct client-to-S3 uploads.
 */
export const createPresignedUploadUrl = async (params: {
  fileName: string;
  contentType: string;
  folder?: string;
  expiresIn?: number;
}): Promise<{ uploadUrl: string; url: string; key: string }> => {
  const { bucketName } = getS3Config();
  const client = getS3Client();
  const key = buildS3Key(params.folder || 'uploads', params.fileName);

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    ContentType: params.contentType || 'application/octet-stream',
  });

  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: params.expiresIn || 300,
  });

  return {
    uploadUrl,
    url: getS3ImageUrl(key),
    key,
  };
};

/**
 * Generates a presigned GET URL for reading an S3 object.
 */
export const createPresignedReadUrl = async (
  keyOrUrl: string,
  expiresIn: number = 3600
): Promise<string> => {
  const { bucketName, baseUrl } = getS3Config();
  const client = getS3Client();

  let key = keyOrUrl;
  if (keyOrUrl.startsWith(baseUrl)) {
    key = keyOrUrl.slice(baseUrl.length).replace(/^\/+/, '');
  } else if (keyOrUrl.startsWith('http://') || keyOrUrl.startsWith('https://')) {
    const parsed = new URL(keyOrUrl);
    key = parsed.pathname.replace(/^\/+/, '');
  }

  return getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: bucketName, Key: key }),
    { expiresIn }
  );
};

/**
 * Deletes an object from AWS S3 by key.
 */
export const deleteFromS3 = async (key: string): Promise<void> => {
  const { bucketName } = getS3Config();
  const client = getS3Client();
  await client.send(new DeleteObjectCommand({ Bucket: bucketName, Key: key }));
};

/**
 * Verifies live AWS S3 bucket access.
 */
export const verifyS3BucketHealth = async (): Promise<{
  ok: boolean;
  bucket: string;
  region: string;
}> => {
  const { bucketName, region } = getS3Config();
  const client = getS3Client();
  await client.send(new HeadBucketCommand({ Bucket: bucketName }));
  return { ok: true, bucket: bucketName, region };
};
