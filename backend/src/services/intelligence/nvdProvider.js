import { env } from '../../config/env.js';
import {
  fetchWithRetry,
  normalizeSeverity,
  parseUtcDate,
  sanitizeExternalUrl,
  sanitizePlainText
} from './httpUtils.js';

const NVD_API_URL = 'https://services.nvd.nist.gov/rest/json/cves/2.0';

function parseCpeUri(criteria = '') {
  // Format: cpe:2.3:part:vendor:product:version:...
  const parts = String(criteria).split(':');
  if (parts.length < 5 || parts[0] !== 'cpe') return null;
  const vendor = parts[3] && parts[3] !== '*' ? parts[3].replace(/_/g, ' ') : '';
  const product = parts[4] && parts[4] !== '*' ? parts[4].replace(/_/g, ' ') : '';
  if (!vendor && !product) return null;
  return { vendor, product, criteria: String(criteria).slice(0, 200) };
}

function extractAffectedProducts(cve) {
  const seen = new Set();
  const out = [];
  const configs = cve.configurations || [];
  for (const cfg of configs) {
    for (const node of cfg.nodes || []) {
      for (const match of node.cpeMatch || []) {
        if (!match.criteria) continue;
        const parsed = parseCpeUri(match.criteria);
        if (!parsed) continue;
        const key = `${parsed.vendor}|${parsed.product}`.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(parsed);
        if (out.length >= 6) return out;
      }
    }
  }
  return out;
}

function extractCvss(metrics = {}) {
  const candidates = [
    { key: 'cvssMetricV40', version: '4.0' },
    { key: 'cvssMetricV31', version: '3.1' },
    { key: 'cvssMetricV30', version: '3.0' },
    { key: 'cvssMetricV2', version: '2.0' }
  ];
  for (const { key, version } of candidates) {
    const list = metrics[key];
    if (Array.isArray(list) && list.length > 0) {
      const entry = list.find((m) => m.type === 'Primary') || list[0];
      const data = entry?.cvssData || {};
      const score = typeof data.baseScore === 'number' ? data.baseScore : null;
      const severity = normalizeSeverity(data.baseSeverity || entry?.baseSeverity, score);
      return {
        cvssScore: score,
        cvssVersion: data.version || version,
        severity,
        vectorString: String(data.vectorString || '')
      };
    }
  }
  return { cvssScore: null, cvssVersion: '', severity: 'Unknown', vectorString: '' };
}

export function normalizeNvdRecord(item) {
  const cve = item?.cve;
  if (!cve?.id) return null;
  const cveId = String(cve.id).trim().toUpperCase();
  const engDesc =
    (cve.descriptions || []).find((d) => d.lang === 'en')?.value ||
    cve.descriptions?.[0]?.value ||
    '';
  const cvss = extractCvss(cve.metrics);
  const references = (cve.references || [])
    .map((r) => sanitizeExternalUrl(r.url))
    .filter(Boolean)
    .slice(0, 8);

  return {
    cveId,
    description: sanitizePlainText(engDesc, 2000),
    ...cvss,
    affectedProducts: extractAffectedProducts(cve),
    sourceUrl: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(cveId)}`,
    references,
    publishedAt: parseUtcDate(cve.published),
    modifiedAt: parseUtcDate(cve.lastModified, null)
  };
}

export async function fetchNvdVulnerabilities({ lookbackDays = 7, resultsPerPage = 50 } = {}) {
  const end = new Date();
  const start = new Date(end.getTime() - lookbackDays * 24 * 60 * 60 * 1000);

  const params = new URLSearchParams({
    pubStartDate: start.toISOString(),
    pubEndDate: end.toISOString(),
    resultsPerPage: String(Math.min(100, Math.max(10, resultsPerPage))),
    startIndex: '0'
  });

  const headers = { Accept: 'application/json' };
  if (env.intelligence.nvdApiKey) {
    headers.apiKey = env.intelligence.nvdApiKey;
  }

  const response = await fetchWithRetry(`${NVD_API_URL}?${params.toString()}`, {
    headers,
    timeoutMs: Math.max(env.intelligence.requestTimeoutMs, 20000),
    retries: 2
  });

  const payload = await response.json();
  const vulns = Array.isArray(payload?.vulnerabilities) ? payload.vulnerabilities : [];
  return vulns.map(normalizeNvdRecord).filter(Boolean);
}
