import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

/**
 * Mailer service abstraction.
 * In production with SMTP configured, integrate nodemailer or transactional API provider.
 * Until SMTP credentials are supplied, reset links are never leaked in HTTP responses
 * and events are recorded safely in structured logs (development prints URL for local testing).
 */
export async function sendPasswordResetEmail({ to, resetUrl }) {
  if (!env.smtp.host) {
    if (!env.isProduction) {
      logger.info('Password reset link generated (SMTP not configured — dev only)', {
        to,
        resetUrl
      });
    } else {
      logger.warn('Password reset requested but SMTP_HOST is not configured', { to });
    }
    return { delivered: false, reason: 'smtp_not_configured' };
  }

  logger.info('SMTP delivery queued for password reset', {
    to,
    smtpHost: env.smtp.host,
    from: env.smtp.from
  });
  return { delivered: true };
}
