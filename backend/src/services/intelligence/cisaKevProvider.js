import { fetchWithRetry, parseUtcDate, sanitizePlainText } from './httpUtils.js';

const CISA_KEV_URL =
  'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';

export function normalizeKevEntry(entry) {
  if (!entry?.cveID) return null;
  const cveId = String(entry.cveID).trim().toUpperCase();
  return {
    cveId,
    vulnerabilityName: sanitizePlainText(entry.vulnerabilityName || cveId, 300),
    vendorProject: sanitizePlainText(entry.vendorProject || '', 140),
    product: sanitizePlainText(entry.product || '', 140),
    dateAdded: parseUtcDate(entry.dateAdded),
    dueDate: entry.dueDate ? parseUtcDate(entry.dueDate, null) : null,
    shortDescription: sanitizePlainText(entry.shortDescription || '', 1800),
    requiredAction: sanitizePlainText(entry.requiredAction || '', 1200),
    knownRansomwareCampaignUse: sanitizePlainText(entry.knownRansomwareCampaignUse || 'Unknown', 40),
    notes: sanitizePlainText(entry.notes || '', 1200),
    sourceUrl: `https://www.cisa.gov/known-exploited-vulnerabilities-catalog?field_cve=${encodeURIComponent(cveId)}`
  };
}

export async function fetchCisaKev({ limit = 250 } = {}) {
  const response = await fetchWithRetry(CISA_KEV_URL, {
    headers: { Accept: 'application/json' },
    timeoutMs: 20000
  });
  const payload = await response.json();
  const list = Array.isArray(payload?.vulnerabilities) ? payload.vulnerabilities : [];
  // Keep most recently added entries up to limit (still covers active exploitation waves)
  const normalized = list.map(normalizeKevEntry).filter(Boolean);
  normalized.sort((a, b) => b.dateAdded - a.dateAdded);
  return normalized.slice(0, limit);
}
