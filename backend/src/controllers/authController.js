import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { PasswordResetToken } from '../models/PasswordResetToken.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  ACCESS_MAX_AGE_MS,
  REFRESH_MAX_AGE_MS,
  cookieOptions,
  generateRandomToken,
  hashOpaqueToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken
} from '../utils/tokens.js';
import { env } from '../config/env.js';
import { sendPasswordResetEmail } from '../services/emailService.js';

async function issueSession(res, req, user) {
  const accessToken = signAccessToken(user);
  const { token: refreshToken, jti } = signRefreshToken(user);

  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashOpaqueToken(refreshToken),
    jti,
    expiresAt: new Date(Date.now() + REFRESH_MAX_AGE_MS),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
    ip: req.ip || ''
  });

  res.cookie(ACCESS_COOKIE_NAME, accessToken, cookieOptions(ACCESS_MAX_AGE_MS));
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions(REFRESH_MAX_AGE_MS));

  return { accessToken };
}

function clearSessionCookies(res) {
  res.clearCookie(ACCESS_COOKIE_NAME, { path: '/' });
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/' });
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with that email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role: 'user',
    lastLoginAt: new Date()
  });

  const { accessToken } = await issueSession(res, req, user);
  res.status(201).json({
    user: user.toSafeJSON(),
    accessToken
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

  if (!user || !user.isActive) {
    throw new AppError('Invalid email or password.', 401);
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401);
  }

  user.lastLoginAt = new Date();
  await user.save();

  const { accessToken } = await issueSession(res, req, user);
  res.json({
    user: user.toSafeJSON(),
    accessToken
  });
});

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (refreshToken) {
    await RefreshToken.updateOne(
      { tokenHash: hashOpaqueToken(refreshToken) },
      { $set: { revokedAt: new Date() } }
    );
  }
  clearSessionCookies(res);
  res.json({ message: 'Signed out successfully.' });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) {
    throw new AppError('Refresh token missing.', 401);
  }

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    clearSessionCookies(res);
    throw new AppError('Invalid or expired refresh token.', 401);
  }

  const tokenHash = hashOpaqueToken(token);
  const stored = await RefreshToken.findOne({ tokenHash, jti: payload.jti });

  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    // Possible token reuse — revoke all active refresh tokens for this user
    if (payload.sub) {
      await RefreshToken.updateMany(
        { userId: payload.sub, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }
    clearSessionCookies(res);
    throw new AppError('Session revoked. Please sign in again.', 401);
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    clearSessionCookies(res);
    throw new AppError('Account unavailable.', 401);
  }

  stored.revokedAt = new Date();
  await stored.save();

  const { accessToken } = await issueSession(res, req, user);
  res.json({ user: user.toSafeJSON(), accessToken });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

export const updateSelfProfile = asyncHandler(async (req, res) => {
  const { name, bio, avatarUrl } = req.body;
  if (name !== undefined) req.user.name = name;
  if (bio !== undefined) req.user.bio = bio;
  if (avatarUrl !== undefined) req.user.avatarUrl = avatarUrl;
  await req.user.save();
  res.json({ user: req.user.toSafeJSON() });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError('Current password is incorrect.', 400);
  }
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  // Revoke existing refresh tokens on password change
  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  const { accessToken } = await issueSession(res, req, user);
  res.json({ message: 'Password updated successfully.', accessToken });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase();
  const user = await User.findOne({ email, isActive: true });

  // Always return a generic message to avoid account enumeration
  if (user) {
    const rawToken = generateRandomToken(32);
    const expiresAt = new Date(
      Date.now() + env.passwordResetTokenExpiresMinutes * 60 * 1000
    );
    await PasswordResetToken.create({
      userId: user._id,
      tokenHash: hashOpaqueToken(rawToken),
      expiresAt
    });
    const resetUrl = `${env.appUrl.replace(/\/$/, '')}/reset-password?token=${rawToken}`;
    await sendPasswordResetEmail({ to: user.email, resetUrl });
  }

  res.json({
    message:
      'If an account exists for that email address, password reset instructions have been prepared.'
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const record = await PasswordResetToken.findOne({
    tokenHash: hashOpaqueToken(token),
    usedAt: null,
    expiresAt: { $gt: new Date() }
  });

  if (!record) {
    throw new AppError('Reset link is invalid or has expired.', 400);
  }

  const user = await User.findById(record.userId);
  if (!user || !user.isActive) {
    throw new AppError('Account unavailable.', 400);
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  await user.save();

  record.usedAt = new Date();
  await record.save();

  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  res.json({ message: 'Password has been reset. You can now sign in.' });
});
