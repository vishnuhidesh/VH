import { NewsArticle } from '../models/NewsArticle.js';
import { Vulnerability } from '../models/Vulnerability.js';
import { KnownExploitedVulnerability } from '../models/KnownExploitedVulnerability.js';
import { ProviderSyncStatus } from '../models/ProviderSyncStatus.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { buildPaginationMeta, escapeRegex, parsePagination } from '../utils/helpers.js';
import {
  PROVIDER_KEYS,
  getCached,
  setCached,
  syncAllProviders,
  syncProvider
} from '../services/intelligence/intelligenceSyncService.js';

function applyDateRange(filter, field, from, to) {
  if (!from && !to) return;
  const range = {};
  if (from) {
    const d = new Date(from);
    if (!Number.isNaN(d.getTime())) range.$gte = d;
  }
  if (to) {
    const d = new Date(to);
    if (!Number.isNaN(d.getTime())) {
      // Include the entire end day when YYYY-MM-DD is provided
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(to))) {
        d.setUTCHours(23, 59, 59, 999);
      }
      range.$lte = d;
    }
  }
  if (Object.keys(range).length) {
    filter[field] = range;
  }
}

export const getIntelligenceOverview = asyncHandler(async (_req, res) => {
  const cached = getCached('intel:overview');
  if (cached) {
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.json(cached);
  }

  const [news, vulnerabilities, kev, providers, counts] = await Promise.all([
    NewsArticle.find().sort({ publishedAt: -1 }).limit(6).lean(),
    Vulnerability.find().sort({ publishedAt: -1 }).limit(6).lean(),
    KnownExploitedVulnerability.find().sort({ dateAdded: -1 }).limit(5).lean(),
    ProviderSyncStatus.find().sort({ label: 1 }).lean(),
    Promise.all([
      NewsArticle.countDocuments(),
      Vulnerability.countDocuments(),
      KnownExploitedVulnerability.countDocuments()
    ])
  ]);

  const payload = {
    news,
    vulnerabilities,
    kev,
    providers: providers.map((p) => ({
      providerKey: p.providerKey,
      label: p.label,
      category: p.category,
      status: p.status,
      lastAttemptedAt: p.lastAttemptedAt,
      lastSuccessAt: p.lastSuccessAt,
      recordsFetched: p.recordsFetched,
      latestError: p.status === 'degraded' ? 'Temporarily unavailable' : ''
    })),
    counts: {
      news: counts[0],
      vulnerabilities: counts[1],
      kev: counts[2]
    },
    generatedAt: new Date().toISOString()
  };

  setCached('intel:overview', payload);
  res.setHeader('Cache-Control', 'public, max-age=60');
  return res.json(payload);
});

export const listNews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 15, 50);
  const filter = {};

  if (req.query.publisher && ['The Hacker News', 'BleepingComputer'].includes(req.query.publisher)) {
    filter.publisher = req.query.publisher;
  }
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { category: rx }];
  }
  applyDateRange(filter, 'publishedAt', req.query.from, req.query.to);

  const [items, total] = await Promise.all([
    NewsArticle.find(filter).sort({ publishedAt: -1 }).skip(skip).limit(limit).lean(),
    NewsArticle.countDocuments(filter)
  ]);

  res.setHeader('Cache-Control', 'public, max-age=60');
  res.json({
    items,
    publishers: ['The Hacker News', 'BleepingComputer'],
    pagination: buildPaginationMeta({ total, page, limit })
  });
});

export const getNewsById = asyncHandler(async (req, res) => {
  const item = await NewsArticle.findById(req.params.id).lean();
  if (!item) throw new AppError('Intelligence news article not found.', 404);
  res.json({ item });
});

export const listVulnerabilities = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 15, 50);
  const filter = {};

  if (req.query.severity && ['Critical', 'High', 'Medium', 'Low', 'Unknown'].includes(req.query.severity)) {
    filter.severity = req.query.severity;
  }
  if (req.query.inKev === 'true') {
    filter.isInKev = true;
  }
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [
      { cveId: rx },
      { description: rx },
      { 'affectedProducts.vendor': rx },
      { 'affectedProducts.product': rx }
    ];
  }
  applyDateRange(filter, 'publishedAt', req.query.from, req.query.to);

  const [items, total] = await Promise.all([
    Vulnerability.find(filter).sort({ publishedAt: -1 }).skip(skip).limit(limit).lean(),
    Vulnerability.countDocuments(filter)
  ]);

  res.setHeader('Cache-Control', 'public, max-age=60');
  res.json({
    items,
    severities: ['Critical', 'High', 'Medium', 'Low', 'Unknown'],
    pagination: buildPaginationMeta({ total, page, limit })
  });
});

export const getVulnerabilityByCve = asyncHandler(async (req, res) => {
  const cveId = String(req.params.cveId || '').trim().toUpperCase();
  if (!/^CVE-\d{4}-\d{4,}$/.test(cveId)) {
    throw new AppError('Invalid CVE identifier format.', 400);
  }
  const [vuln, kev] = await Promise.all([
    Vulnerability.findOne({ cveId }).lean(),
    KnownExploitedVulnerability.findOne({ cveId }).lean()
  ]);

  if (!vuln && !kev) {
    throw new AppError(`Record for ${cveId} not found in local intelligence index.`, 404);
  }

  res.setHeader('Cache-Control', 'public, max-age=120');
  res.json({ vulnerability: vuln, kev });
});

export const listKev = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 15, 50);
  const filter = {};

  if (req.query.vendor) {
    filter.vendorProject = new RegExp(escapeRegex(req.query.vendor), 'i');
  }
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [
      { cveId: rx },
      { vulnerabilityName: rx },
      { vendorProject: rx },
      { product: rx },
      { shortDescription: rx }
    ];
  }
  applyDateRange(filter, 'dateAdded', req.query.from, req.query.to);

  const [items, total] = await Promise.all([
    KnownExploitedVulnerability.find(filter).sort({ dateAdded: -1 }).skip(skip).limit(limit).lean(),
    KnownExploitedVulnerability.countDocuments(filter)
  ]);

  res.setHeader('Cache-Control', 'public, max-age=120');
  res.json({ items, pagination: buildPaginationMeta({ total, page, limit }) });
});

export const getProvidersStatus = asyncHandler(async (_req, res) => {
  const rows = await ProviderSyncStatus.find().sort({ label: 1 }).lean();
  res.json({
    providers: rows.map((p) => ({
      providerKey: p.providerKey,
      label: p.label,
      category: p.category,
      status: p.status,
      lastAttemptedAt: p.lastAttemptedAt,
      lastSuccessAt: p.lastSuccessAt,
      recordsFetched: p.recordsFetched,
      recordsUpserted: p.recordsUpserted,
      syncDurationMs: p.syncDurationMs,
      latestError: p.status === 'degraded' ? 'Provider temporarily unavailable' : ''
    }))
  });
});

export const triggerIntelligenceSync = asyncHandler(async (req, res) => {
  const { provider } = req.body || {};
  if (provider) {
    if (!PROVIDER_KEYS.includes(provider)) {
      throw new AppError(`Unknown provider. Expected one of: ${PROVIDER_KEYS.join(', ')}`, 400);
    }
    const result = await syncProvider(provider);
    return res.json({ result });
  }
  const results = await syncAllProviders();
  return res.json({ results });
});
