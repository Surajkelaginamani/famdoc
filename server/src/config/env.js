import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProd = process.env.NODE_ENV === 'production';

if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.includes('change-this'))) {
  throw new Error('FATAL: A strong JWT_SECRET must be set in production.');
}

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  isTest: process.env.NODE_ENV === 'test',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/kelaginamani_vault',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret-do-not-use-in-prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  storageDriver: process.env.STORAGE_DRIVER || 'local',
  signedUrlExpirySeconds: Number(process.env.SIGNED_URL_EXPIRY_SECONDS || 300),
  localStorageDir: path.resolve(__dirname, '../../', process.env.LOCAL_STORAGE_DIR || 'local-storage'),
  localStorageSecret: process.env.LOCAL_STORAGE_SECRET || 'dev-local-storage-hmac-secret',
  s3: {
    endpoint: process.env.S3_ENDPOINT || '',
    region: process.env.S3_REGION || 'auto',
    bucket: process.env.S3_BUCKET || '',
    accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
  },
  backupDir: path.resolve(__dirname, '../../', process.env.BACKUP_DIR || 'backups'),
  whatsappWebhookUrl: process.env.WHATSAPP_WEBHOOK_URL || '',
};
