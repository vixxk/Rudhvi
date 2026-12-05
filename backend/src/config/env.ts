import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '5000', 10),
  MONGODB_URI: process.env.MONGODB_URI || '',
  API_PREFIX: process.env.API_PREFIX || '/api/v1',
  AWS_REGION: process.env.AWS_REGION || 'ap-south-1',
  AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID || '',
  AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY || '',
  AWS_S3_BUCKET_NAME: process.env.AWS_S3_BUCKET_NAME || 'starpix-media-production',
  AWS_S3_BASE_URL: process.env.AWS_S3_BASE_URL || 'https://starpix-media-production.s3.ap-south-1.amazonaws.com',
  ASTROLOGY_API_USER_ID: process.env.ASTROLOGY_API_USER_ID || '',
  ASTROLOGY_API_KEY: process.env.ASTROLOGY_API_KEY || '',
  ASTROLOGY_API_BASE_URL: process.env.ASTROLOGY_API_BASE_URL || 'https://json.astrologyapi.com/v1',
  ASTROLOGY_CHAT_API_URL: process.env.ASTROLOGY_CHAT_API_URL || 'https://json-chat.astrologyapi.com/api/chat',
  ASTROLOGY_VISION_BASE_URL: process.env.ASTROLOGY_VISION_BASE_URL || 'https://vision.astrologyapi.com',
  FIREWORKS_API_KEY: process.env.FIREWORKS_API_KEY || '',
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@rudhvi.com',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'RudhviAdmin@2026',
  ADMIN_SECRET_KEY: process.env.ADMIN_SECRET_KEY || 'rudhvi_sacred_admin_secret_key_2026',
  AGORA_APP_ID: process.env.AGORA_APP_ID || '8834c7bd129d4aba90bc322fdba03b4b',
  AGORA_APP_CERTIFICATE: process.env.AGORA_APP_CERTIFICATE || '160786f9a6d543a2ab8d2399cb33bbf7',
  ONESIGNAL_APP_ID: process.env.ONESIGNAL_APP_ID || '',
  ONESIGNAL_REST_API_KEY: process.env.ONESIGNAL_REST_API_KEY || '',
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID || '',
  FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL || '',
  FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY || '',
};
