export const API_BASE_URL: string =
  process.env.EXPO_PUBLIC_API_URL || 'https://43.204.219.64.sslip.io/api/v1';

export const AGORA_APP_ID: string =
  process.env.EXPO_PUBLIC_AGORA_APP_ID || '8834c7bd129d4aba90bc322fdba03b4b';

export const AWS_REGION: string =
  process.env.EXPO_PUBLIC_AWS_REGION || 'ap-south-1';

export const AWS_S3_BUCKET_NAME: string =
  process.env.EXPO_PUBLIC_AWS_S3_BUCKET_NAME || 'starpix-media-production';

export const AWS_S3_BASE_URL: string =
  process.env.EXPO_PUBLIC_AWS_S3_BASE_URL ||
  `https://${AWS_S3_BUCKET_NAME}.s3.${AWS_REGION}.amazonaws.com`;

export const ONESIGNAL_APP_ID: string =
  process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID || 'bad2f484-7d7b-4e83-af71-78a7cba15242';

export const EAS_PROJECT_ID: string =
  process.env.EXPO_PUBLIC_EAS_PROJECT_ID || '3ca0b4f9-3a2c-455e-b360-aa3ff93d6886';
