import { env } from '../../config/env.js';

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' '
};

export function decodeHtmlEntities(input = '') {
  return String(input)
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number.parseInt(code, 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const n = Number.parseInt(hex, 16);
      return Number.isFinite(n) ? String.fromCodePoint(n) : '';
    })
    .replace(/&([a-zA-Z]+);/g, (m, name) => NAMED_ENTITIES[name.toLowerCase()] ?? m);
}

/**
 * Strips all HTML tags, script/style bodies, and normalizes whitespace.
 * Output is plain text safe for React rendering without dangerouslySetInnerHTML.
 */
export function sanitizePlainText(input = '', maxLen = 1200) {
  if (!input) return '';
  let text = String(input)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ');
  text = decodeHtmlEntities(text).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length > maxLen) {
    return `${text.slice(0, maxLen - 1).trimEnd()}…`;
  }
  return text;
}

export function sanitizeExternalUrl(raw = '') {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function canonicalizeUrl(raw = '') {
  const safe = sanitizeExternalUrl(raw);
  if (!safe) return '';
  try {
    const parsed = new URL(safe);
    parsed.hash = '';
    const dropParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid', 'ref'];
    for (const p of dropParams) {
      parsed.searchParams.delete(p);
    }
    parsed.hostname = parsed.hostname.toLowerCase();
    // Normalize trailing slash (except root)
    if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
      parsed.pathname = parsed.pathname.slice(0, -1);
    }
    return parsed.toString();
  } catch {
    return safe;
  }
}

export function parseUtcDate(value, fallback = new Date()) {
  if (!value) return fallback;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return new Date(d.toISOString());
}

export function normalizeSeverity(raw = '', score = null) {
  const upper = String(raw || '').trim().toUpperCase();
  if (upper === 'CRITICAL') return 'Critical';
  if (upper === 'HIGH') return 'High';
  if (upper === 'MEDIUM') return 'Medium';
  if (upper === 'LOW') return 'Low';
  if (typeof score === 'number' && Number.isFinite(score)) {
    if (score >= 9.0) return 'Critical';
    if (score >= 7.0) return 'High';
    if (score >= 4.0) return 'Medium';
    if (score > 0) return 'Low';
  }
  return 'Unknown';
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Resilient HTTP GET with timeout and exponential backoff retry on 429 / 5xx.
 */
export async function fetchWithRetry(url, { headers = {}, timeoutMs = env.intelligence.requestTimeoutMs, retries = 2 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'VH-Intelligence/1.0 (+https://vishnuhidesh.in)',
          Accept: '*/*',
          ...headers
        },
        signal: AbortSignal.timeout(timeoutMs)
      });

      if (response.ok) {
        return response;
      }

      const retryable = response.status === 429 || response.status >= 500;
      const err = new Error(`Upstream HTTP ${response.status} from ${new URL(url).hostname}`);
      err.status = response.status;
      if (!retryable || attempt === retries) {
        throw err;
      }
      lastError = err;
      const retryAfterSec = Number(response.headers.get('retry-after'));
      const waitMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
        ? Math.min(retryAfterSec * 1000, 15000)
        : 1200 * Math.pow(2, attempt);
      await sleep(waitMs);
    } catch (err) {
      lastError = err;
      if (attempt === retries || err.status === 401 || err.status === 403 || err.status === 404) {
        throw err;
      }
      await sleep(1000 * Math.pow(2, attempt));
    }
  }
  throw lastError || new Error('Upstream request failed');
}
