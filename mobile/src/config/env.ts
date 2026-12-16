import { NativeModules } from 'react-native';

const CONFIGURED_API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://43.204.219.64.sslip.io/api/v1';

function resolveApiBaseUrl(): string {
  // When running local Expo dev mode, route to the local backend sharing the Metro host
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    if (
      process.env.EXPO_PUBLIC_API_URL &&
      process.env.EXPO_PUBLIC_API_URL.startsWith('http://')
    ) {
      return process.env.EXPO_PUBLIC_API_URL;
    }

    const scriptURL: string | undefined =
      NativeModules?.SourceCode?.getConstants?.()?.scriptURL;
    if (scriptURL) {
      const match = scriptURL.match(/^https?:\/\/([^/:]+)(?::\d+)?/i);
      const host = match?.[1];
      if (
        host &&
        (host === 'localhost' ||
          host === '127.0.0.1' ||
          host === '10.0.2.2' ||
          /^192\.168\.\d+\.\d+$/.test(host) ||
          /^10\.\d+\.\d+\.\d+$/.test(host) ||
          /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(host))
      ) {
        return `http://${host}:5000/api/v1`;
      }
    }
  }

  return CONFIGURED_API_URL;
}

export const API_BASE_URL: string = resolveApiBaseUrl();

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
  process.env.EXPO_PUBLIC_EAS_PROJECT_ID || '9b77f7a8-7e33-41b3-9e8f-f92e71c2ee3c';
