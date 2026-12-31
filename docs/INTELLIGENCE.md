# VH News & Vulnerability Feeds

Aggregates live cybersecurity headlines, NIST NVD CVEs, and CISA Known Exploited Vulnerabilities server-side with deduplication, sanitization, source-health tracking, and response caching.

## Providers

| Provider | Key | Type | Auth Required | Default Interval |
| --- | --- | --- | --- | --- |
| **The Hacker News** | `the-hacker-news` | RSS (`feeds.feedburner.com/TheHackersNews`) | No | `20 min` |
| **BleepingComputer** | `bleepingcomputer` | RSS (`bleepingcomputer.com/feed/`) | No | `20 min` |
| **NVD (NIST)** | `nvd` | REST v2.0 (`services.nvd.nist.gov/rest/json/cves/2.0`) | Optional (`NVD_API_KEY`) | `60 min` |
| **CISA KEV** | `cisa-kev` | JSON (`cisa.gov/.../known_exploited_vulnerabilities.json`) | No | `360 min` |

### Optional NVD API Key

Raises NVD rate limits from 5 to 50 requests per 30s:
- Request a free key at https://nvd.nist.gov/developers/request-an-api-key
- Set `NVD_API_KEY=<your-key>` in `.env`.

## Environment Variables

```env
INTELLIGENCE_SYNC_ENABLED=true
NVD_API_KEY=
INTEL_NEWS_INTERVAL_MINUTES=20
INTEL_NVD_INTERVAL_MINUTES=60
INTEL_KEV_INTERVAL_MINUTES=360
INTEL_CACHE_TTL_SECONDS=180
INTEL_REQUEST_TIMEOUT_MS=15000
```

## API Endpoints (`/api/v1`)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/intelligence/overview` | Cached overview (news, CVEs, KEV, counts, provider status) |
| `GET` | `/intelligence/news` | Paginated news (`?q=&publisher=&from=&to=&page=&limit=`) |
| `GET` | `/intelligence/news/:id` | Single news record |
| `GET` | `/intelligence/vulnerabilities` | Paginated CVEs (`?q=&severity=&inKev=true&from=&to=&page=&limit=`) |
| `GET` | `/intelligence/vulnerabilities/:cveId` | CVE record with linked CISA KEV remediation if present |
| `GET` | `/intelligence/kev` | Paginated CISA KEV catalog (`?q=&vendor=&from=&to=&page=&limit=`) |
| `GET` | `/intelligence/providers/status` | Sanitized source health status |
| `POST` | `/admin/intelligence/sync` | Admin-only manual sync trigger (`{ "provider": "nvd" }` optional) |

## Security Notes

- Frontend never contacts third-party feeds directly.
- Incoming HTML/scripts are stripped to plain text (`sanitizePlainText`); only `http:` / `https:` URLs are retained.
- Each provider executes independently inside `Promise.allSettled` with retry backoff and request timeouts so one outage never disrupts others.
