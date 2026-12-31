import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import {
  sanitizePlainText,
  sanitizeExternalUrl,
  canonicalizeUrl,
  normalizeSeverity
} from '../src/services/intelligence/httpUtils.js';
import { parseRssItems } from '../src/services/intelligence/rssProvider.js';
import { normalizeNvdRecord } from '../src/services/intelligence/nvdProvider.js';
import { normalizeKevEntry } from '../src/services/intelligence/cisaKevProvider.js';

describe('VH Intelligence Normalization & Security', () => {
  it('strips untrusted HTML and scripts into safe plain text', () => {
    const dirty = '<script>alert(1)</script><p>Patch <b>CVE-2026-1234</b> &amp; restart.</p>';
    expect(sanitizePlainText(dirty)).toBe('Patch CVE-2026-1234 & restart.');
  });

  it('rejects non-http(s) external URLs', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeExternalUrl('data:text/html,hi')).toBe('');
    expect(sanitizeExternalUrl('https://nvd.nist.gov/vuln/detail/CVE-2026-1')).toBe(
      'https://nvd.nist.gov/vuln/detail/CVE-2026-1'
    );
  });

  it('canonicalizes URLs to deduplicate tracking parameters', () => {
    const a = canonicalizeUrl('https://Example.com/news/post/?utm_source=rss&utm_campaign=x#top');
    const b = canonicalizeUrl('https://example.com/news/post');
    expect(a).toBe(b);
  });

  it('maps CVSS scores and severities accurately', () => {
    expect(normalizeSeverity('', 9.8)).toBe('Critical');
    expect(normalizeSeverity('', 7.5)).toBe('High');
    expect(normalizeSeverity('', 5.3)).toBe('Medium');
    expect(normalizeSeverity('', 2.1)).toBe('Low');
    expect(normalizeSeverity('', null)).toBe('Unknown');
    expect(normalizeSeverity('HIGH', 5.0)).toBe('High');
  });

  it('parses RSS items and deduplicates duplicate canonical URLs', () => {
    const xml = `<?xml version="1.0"?>
      <rss version="2.0"><channel>
        <item>
          <title>Critical Flaw Patched</title>
          <link>https://example.org/flaw/?utm_source=feed</link>
          <description><![CDATA[<p>Details about flaw</p>]]></description>
          <pubDate>Wed, 30 Dec 2026 10:00:00 GMT</pubDate>
        </item>
        <item>
          <title>Critical Flaw Patched (Dup)</title>
          <link>https://example.org/flaw</link>
          <description>Duplicate entry</description>
        </item>
      </channel></rss>`;
    const items = parseRssItems(xml, {
      publisher: 'The Hacker News',
      providerKey: 'the-hacker-news'
    });
    expect(items).toHaveLength(1);
    expect(items[0].description).toBe('Details about flaw');
    expect(items[0].publisher).toBe('The Hacker News');
  });

  it('normalizes NVD CVE v2.0 record with affected CPE products', () => {
    const rec = normalizeNvdRecord({
      cve: {
        id: 'cve-2026-9999',
        published: '2026-12-29T12:00:00.000',
        lastModified: '2026-12-30T08:00:00.000',
        descriptions: [{ lang: 'en', value: 'Remote code execution issue.' }],
        metrics: {
          cvssMetricV31: [
            {
              type: 'Primary',
              cvssData: {
                version: '3.1',
                baseScore: 9.8,
                baseSeverity: 'CRITICAL',
                vectorString: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H'
              }
            }
          ]
        },
        configurations: [
          {
            nodes: [
              { cpeMatch: [{ criteria: 'cpe:2.3:a:acme_corp:edge_gw:1.0:*:*:*:*:*:*:*' }] }
            ]
          }
        ],
        references: [{ url: 'https://vendor.example/advisory' }, { url: 'javascript:bad()' }]
      }
    });
    expect(rec.cveId).toBe('CVE-2026-9999');
    expect(rec.severity).toBe('Critical');
    expect(rec.cvssScore).toBe(9.8);
    expect(rec.affectedProducts[0].vendor).toBe('acme corp');
    expect(rec.references).toEqual(['https://vendor.example/advisory']);
  });

  it('normalizes CISA KEV records cleanly', () => {
    const kev = normalizeKevEntry({
      cveID: 'CVE-2026-1111',
      vulnerabilityName: 'Edge Auth Bypass',
      vendorProject: 'Acme',
      product: 'EdgeGW',
      dateAdded: '2026-12-28',
      dueDate: '2027-01-18',
      shortDescription: 'Auth bypass flaw.',
      requiredAction: 'Apply vendor patch.'
    });
    expect(kev.cveId).toBe('CVE-2026-1111');
    expect(kev.vendorProject).toBe('Acme');
  });
});

describe('VH Intelligence API Guardrails', () => {
  const app = createApp();

  it('rejects unauthenticated admin sync requests', async () => {
    const res = await request(app).post('/api/v1/admin/intelligence/sync').send({});
    expect(res.status).toBe(401);
  });

  it('rejects invalid CVE ID format with 400', async () => {
    const res = await request(app).get('/api/v1/intelligence/vulnerabilities/NOT-A-CVE');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Invalid CVE identifier/);
  });
});
