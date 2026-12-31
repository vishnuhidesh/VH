import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';
import { ACCESS_COOKIE_NAME, verifyAccessToken } from '../utils/tokens.js';

function extractAccessToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies[ACCESS_COOKIE_NAME]) {
    return req.cookies[ACCESS_COOKIE_NAME];
  }
  return null;
}

export async function authenticateOptional(req, _res, next) {
  try {
    const token = extractAccessToken(req);
    if (!token) return next();
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // Expired or invalid optional token leaves request as guest
  }
  return next();
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      return next(new AppError('Authentication required', 401));
    }
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      return next(new AppError('Account not found or inactive', 401));
    }
    req.user = user;
    return next();
  } catch {
    return next(new AppError('Invalid or expired session token', 401));
  }
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Insufficient permissions', 403));
    }
    return next();
  };
}
