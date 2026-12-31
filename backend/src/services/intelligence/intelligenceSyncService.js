import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { NewsArticle } from '../../models/NewsArticle.js';
import { Vulnerability } from '../../models/Vulnerability.js';
import { KnownExploitedVulnerability } from '../../models/KnownExploitedVulnerability.js';
import { ProviderSyncStatus } from '../../models/ProviderSyncStatus.js';
import { fetchRssNews } from './rssProvider.js';
import { fetchNvdVulnerabilities } from './nvdProvider.js';
import { fetchCisaKev } from './cisaKevProvider.js';

// In-memory short-TTL cache for high-traffic read endpoints (overview, health)
const responseCache = new Map();

export function getCached(key) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.value;
}

export function setCached(key, value, ttlSeconds = env.intelligence.cacheTtlSeconds) {
  responseCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000
  });
}

export function clearIntelligenceCache() {
  responseCache.clear();
}

const PROVIDERS = {
  'the-hacker-news': {
    label: 'The Hacker News',
    category: 'Security News',
    async run() {
      const items = await fetchRssNews({
        feedUrl: 'https://feeds.feedburner.com/TheHackersNews',
        publisher: 'The Hacker News',
        providerKey: 'the-hacker-news',
        defaultCategory: 'Security News',
        limit: 40
      });
      if (!items.length) return { fetched: 0, upserted: 0 };
      const ops = items.map((doc) => ({
        updateOne: {
          filter: { canonicalUrl: doc.canonicalUrl },
          update: { $set: doc },
          upsert: true
        }
      }));
      const res = await NewsArticle.bulkWrite(ops, { ordered: false });
      return {
        fetched: items.length,
        upserted: (res.upsertedCount || 0) + (res.modifiedCount || 0)
      };
    }
  },

  bleepingcomputer: {
    label: 'BleepingComputer',
    category: 'Security News',
    async run() {
      const items = await fetchRssNews({
        feedUrl: 'https://www.bleepingcomputer.com/feed/',
        publisher: 'BleepingComputer',
        providerKey: 'bleepingcomputer',
        defaultCategory: 'Incidents & Malware',
        limit: 40
      });
      if (!items.length) return { fetched: 0, upserted: 0 };
      const ops = items.map((doc) => ({
        updateOne: {
          filter: { canonicalUrl: doc.canonicalUrl },
          update: { $set: doc },
          upsert: true
        }
      }));
      const res = await NewsArticle.bulkWrite(ops, { ordered: false });
      return {
        fetched: items.length,
        upserted: (res.upsertedCount || 0) + (res.modifiedCount || 0)
      };
    }
  },

  nvd: {
    label: 'NVD (NIST)',
    category: 'Vulnerability Watch',
    async run() {
      const items = await fetchNvdVulnerabilities({ lookbackDays: 7, resultsPerPage: 60 });
      if (!items.length) return { fetched: 0, upserted: 0 };

      // Check existing KEV catalog IDs so newly fetched CVEs are cross-linked automatically
      const cveIds = items.map((i) => i.cveId);
      const kevDocs = await KnownExploitedVulnerability.find({ cveId: { $in: cveIds } })
        .select('cveId')
        .lean();
      const kevSet = new Set(kevDocs.map((k) => k.cveId));

      const ops = items.map((doc) => ({
        updateOne: {
          filter: { cveId: doc.cveId },
          update: { $set: { ...doc, isInKev: kevSet.has(doc.cveId) } },
          upsert: true
        }
      }));
      const res = await Vulnerability.bulkWrite(ops, { ordered: false });
      return {
        fetched: items.length,
        upserted: (res.upsertedCount || 0) + (res.modifiedCount || 0)
      };
    }
  },

  'cisa-kev': {
    label: 'CISA KEV',
    category: 'Exploited Vulnerabilities',
    async run() {
      const items = await fetchCisaKev({ limit: 300 });
      if (!items.length) return { fetched: 0, upserted: 0 };

      const ops = items.map((doc) => ({
        updateOne: {
          filter: { cveId: doc.cveId },
          update: { $set: doc },
          upsert: true
        }
      }));
      const res = await KnownExploitedVulnerability.bulkWrite(ops, { ordered: false });

      // Cross-mark matching NVD vulnerability records as actively exploited in KEV
      const kevIds = items.map((i) => i.cveId);
      await Vulnerability.updateMany({ cveId: { $in: kevIds } }, { $set: { isInKev: true } });

      return {
        fetched: items.length,
        upserted: (res.upsertedCount || 0) + (res.modifiedCount || 0)
      };
    }
  }
};

export const PROVIDER_KEYS = Object.keys(PROVIDERS);

const activeSyncs = new Set();

export async function ensureProviderStatusDocs() {
  const ops = Object.entries(PROVIDERS).map(([providerKey, meta]) => ({
    updateOne: {
      filter: { providerKey },
      update: {
        $setOnInsert: {
          providerKey,
          label: meta.label,
          category: meta.category,
          status: 'never'
        }
      },
      upsert: true
    }
  }));
  await ProviderSyncStatus.bulkWrite(ops, { ordered: false });
}

export async function syncProvider(providerKey) {
  const provider = PROVIDERS[providerKey];
  if (!provider) {
    throw new Error(`Unknown provider: ${providerKey}`);
  }
  if (activeSyncs.has(providerKey)) {
    return { providerKey, skipped: true, reason: 'sync_already_in_progress' };
  }

  activeSyncs.add(providerKey);
  const startedAt = Date.now();
  const attemptedAt = new Date();

  try {
    const result = await provider.run();
    const durationMs = Date.now() - startedAt;

    await ProviderSyncStatus.findOneAndUpdate(
      { providerKey },
      {
        $set: {
          label: provider.label,
          category: provider.category,
          status: 'healthy',
          lastAttemptedAt: attemptedAt,
          lastSuccessAt: new Date(),
          recordsFetched: result.fetched,
          recordsUpserted: result.upserted,
          syncDurationMs: durationMs,
          latestError: ''
        }
      },
      { upsert: true }
    );

    clearIntelligenceCache();
    logger.info(`VH Intelligence synced: ${provider.label}`, {
      fetched: result.fetched,
      upserted: result.upserted,
      durationMs
    });
    return { providerKey, status: 'healthy', ...result, durationMs };
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    const safeError = String(err.message || 'Provider request failed').slice(0, 240);

    await ProviderSyncStatus.findOneAndUpdate(
      { providerKey },
      {
        $set: {
          label: provider.label,
          category: provider.category,
          status: 'degraded',
          lastAttemptedAt: attemptedAt,
          syncDurationMs: durationMs,
          latestError: safeError
        }
      },
      { upsert: true }
    );

    logger.warn(`VH Intelligence sync failed: ${provider.label}`, { error: safeError });
    return { providerKey, status: 'degraded', error: safeError };
  } finally {
    activeSyncs.delete(providerKey);
  }
}

export async function syncAllProviders() {
  await ensureProviderStatusDocs();
  // Run each provider independently so a failure never impacts the others
  const settled = await Promise.allSettled(PROVIDER_KEYS.map((key) => syncProvider(key)));
  return settled.map((res, idx) =>
    res.status === 'fulfilled'
      ? res.value
      : { providerKey: PROVIDER_KEYS[idx], status: 'degraded', error: 'Unexpected sync error' }
  );
}

let schedulerTimers = [];

export function startIntelligenceScheduler() {
  stopIntelligenceScheduler();

  if (!env.intelligence.syncEnabled) {
    logger.info('VH Intelligence background scheduler disabled via INTELLIGENCE_SYNC_ENABLED=false');
    return;
  }

  ensureProviderStatusDocs().catch((err) =>
    logger.warn('Failed to initialize provider status docs', { error: err.message })
  );

  // Initial non-blocking sync shortly after boot
  const bootTimer = setTimeout(() => {
    logger.info('Starting initial VH Intelligence sync...');
    syncAllProviders().catch((err) =>
      logger.warn('Initial intelligence sync error', { error: err.message })
    );
  }, 4000);
  bootTimer.unref?.();
  schedulerTimers.push(bootTimer);

  const schedule = (key, intervalMinutes) => {
    const ms = intervalMinutes * 60 * 1000;
    const t = setInterval(() => {
      syncProvider(key).catch((err) =>
        logger.warn(`Scheduled sync error for ${key}`, { error: err.message })
      );
    }, ms);
    t.unref?.();
    schedulerTimers.push(t);
  };

  schedule('the-hacker-news', env.intelligence.newsIntervalMinutes);
  schedule('bleepingcomputer', env.intelligence.newsIntervalMinutes);
  schedule('nvd', env.intelligence.nvdIntervalMinutes);
  schedule('cisa-kev', env.intelligence.kevIntervalMinutes);

  logger.info('VH Intelligence scheduler started', {
    newsMin: env.intelligence.newsIntervalMinutes,
    nvdMin: env.intelligence.nvdIntervalMinutes,
    kevMin: env.intelligence.kevIntervalMinutes
  });
}

export function stopIntelligenceScheduler() {
  for (const t of schedulerTimers) {
    clearTimeout(t);
    clearInterval(t);
  }
  schedulerTimers = [];
}
