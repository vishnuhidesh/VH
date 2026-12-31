import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load local .env if present (Docker injects env vars directly in production)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

function getRequiredSecret(name, devFallback) {
  const val = process.env[name];
  if (val && val.length >= 16) return val;
  if (isProduction) {
    throw new Error(`Missing or weak required environment variable: ${name} (min 16 chars)`);
  }
  return devFallback;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT || 5000),
  appUrl: process.env.APP_URL || 'http://localhost:5173',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  trustProxy: Number(process.env.TRUST_PROXY ?? (isProduction ? 1 : 0)),
  logLevel: process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug'),

  mongoUri:
    process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/vh_platform',

  jwtAccessSecret: getRequiredSecret(
    'JWT_ACCESS_SECRET',
    'dev-only-access-secret-change-in-production-0123456789'
  ),
  jwtRefreshSecret: getRequiredSecret(
    'JWT_REFRESH_SECRET',
    'dev-only-refresh-secret-change-in-production-9876543210'
  ),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  cookieSecure: process.env.COOKIE_SECURE === 'true' || (isProduction && process.env.COOKIE_SECURE !== 'false'),
  cookieSameSite: process.env.COOKIE_SAME_SITE || 'lax',

  passwordResetTokenExpiresMinutes: Number(process.env.PASSWORD_RESET_TOKEN_EXPIRES_MINUTES || 30),
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'VH. Platform <noreply@vishnuhidesh.in>'
  },

  uploadDir: process.env.UPLOAD_DIR || path.resolve(__dirname, '../../uploads'),
  maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB || 5),
  allowDevSeed: process.env.ALLOW_DEV_SEED === 'true',

  // --- VH Intelligence Providers & Scheduling ---
  intelligence: {
    syncEnabled: process.env.INTELLIGENCE_SYNC_ENABLED !== 'false',
    nvdApiKey: process.env.NVD_API_KEY || '',
    newsIntervalMinutes: Math.max(10, Number(process.env.INTEL_NEWS_INTERVAL_MINUTES || 20)),
    nvdIntervalMinutes: Math.max(30, Number(process.env.INTEL_NVD_INTERVAL_MINUTES || 60)),
    kevIntervalMinutes: Math.max(60, Number(process.env.INTEL_KEV_INTERVAL_MINUTES || 360)),
    cacheTtlSeconds: Math.max(30, Number(process.env.INTEL_CACHE_TTL_SECONDS || 180)),
    requestTimeoutMs: Math.max(3000, Number(process.env.INTEL_REQUEST_TIMEOUT_MS || 15000))
  }
};
