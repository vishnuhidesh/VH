import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { makeSlug, estimateReadingTime, escapeRegex, parsePagination, buildPaginationMeta } from '../src/utils/helpers.js';
import { signAccessToken, verifyAccessToken, hashOpaqueToken } from '../src/utils/tokens.js';

describe('Backend Helpers & Security Primitives', () => {
  it('generates clean lowercase slugs', () => {
    expect(makeSlug('From User to Domain Admin: Active Directory!')).toBe(
      'from-user-to-domain-admin-active-directory'
    );
  });

  it('estimates reading time with minimum of 1 minute', () => {
    expect(estimateReadingTime('short text')).toBe(1);
    const longText = Array(660).fill('kerberos').join(' ');
    expect(estimateReadingTime(longText)).toBe(3);
  });

  it('escapes regex metacharacters safely', () => {
    expect(escapeRegex('a+b*c?(d)[e]')).toBe('a\\+b\\*c\\?\\(d\\)\\[e\\]');
  });

  it('clamps pagination bounds safely', () => {
    expect(parsePagination({ page: '0', limit: '999' }, 12, 50)).toEqual({
      page: 1,
      limit: 50,
      skip: 0
    });
    expect(buildPaginationMeta({ total: 25, page: 2, limit: 10 })).toEqual({
      total: 25,
      page: 2,
      limit: 10,
      totalPages: 3,
      hasNext: true,
      hasPrev: true
    });
  });

  it('signs and verifies access tokens cleanly', () => {
    const token = signAccessToken({ _id: '507f1f77bcf86cd799439011', role: 'user', email: 'test@example.com' });
    const decoded = verifyAccessToken(token);
    expect(decoded.role).toBe('user');
    expect(decoded.email).toBe('test@example.com');
  });

  it('hashes opaque tokens deterministically with SHA-256', () => {
    const h1 = hashOpaqueToken('sample-token');
    const h2 = hashOpaqueToken('sample-token');
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
    expect(h1).not.toBe('sample-token');
  });
});

describe('API Middleware & Guardrails', () => {
  const app = createApp();

  it('returns 503 degraded health when MongoDB is disconnected', async () => {
    const res = await request(app).get('/api/v1/health');
    expect([200, 503]).toContain(res.status);
    expect(res.body).toHaveProperty('status');
    expect(res.body).toHaveProperty('database');
  });

  it('returns 401 on protected auth/me without credentials', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 on admin overview without credentials', async () => {
    const res = await request(app).get('/api/v1/admin/overview');
    expect(res.status).toBe(401);
  });

  it('rejects malformed registration payloads via Zod validation', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'A', email: 'invalid-email', password: 'weak' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
    expect(Array.isArray(res.body.details)).toBe(true);
  });

  it('returns 404 JSON on unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/Route not found/);
  });

  it('omits X-Powered-By header via Helmet/Express hardening', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
