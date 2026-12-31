import { XMLParser } from 'fast-xml-parser';
import {
  canonicalizeUrl,
  fetchWithRetry,
  parseUtcDate,
  sanitizeExternalUrl,
  sanitizePlainText
} from './httpUtils.js';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  cdataPropName: '__cdata',
  trimValues: true
});

function extractText(val) {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    if (val.__cdata) return String(val.__cdata);
    if (val['#text']) return String(val['#text']);
  }
  return String(val);
}

function extractImage(item) {
  if (item.enclosure?.['@_url']) {
    const url = sanitizeExternalUrl(item.enclosure['@_url']);
    const type = String(item.enclosure['@_type'] || '').toLowerCase();
    if (url && (!type || type.startsWith('image/'))) return url;
  }
  const media = item['media:content'] || item['media:thumbnail'];
  if (media) {
    const obj = Array.isArray(media) ? media[0] : media;
    const url = sanitizeExternalUrl(obj?.['@_url']);
    if (url) return url;
  }
  const rawHtml = `${extractText(item['content:encoded'])} ${extractText(item.description)}`;
  const match = rawHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (match) return sanitizeExternalUrl(match[1]);
  return '';
}

export function parseRssItems(xml, { publisher, providerKey, defaultCategory = 'Security News' }) {
  const parsed = parser.parse(xml);
  const rawItems = parsed?.rss?.channel?.item || parsed?.feed?.entry || [];
  const items = Array.isArray(rawItems) ? rawItems : [rawItems];

  const normalized = [];
  const seen = new Set();

  for (const item of items) {
    if (!item) continue;
    const title = sanitizePlainText(extractText(item.title), 320);
    const rawLink = typeof item.link === 'object'
      ? item.link['@_href'] || extractText(item.link)
      : extractText(item.link);
    const sourceUrl = sanitizeExternalUrl(rawLink);
    const canonicalUrl = canonicalizeUrl(sourceUrl);

    if (!title || !canonicalUrl || seen.has(canonicalUrl)) continue;
    seen.add(canonicalUrl);

    const description = sanitizePlainText(
      extractText(item.description) || extractText(item.summary) || extractText(item['content:encoded']),
      600
    );

    let category = defaultCategory;
    if (item.category) {
      const cat = Array.isArray(item.category) ? item.category[0] : item.category;
      const catText = sanitizePlainText(extractText(cat), 60);
      if (catText) category = catText;
    }

    normalized.push({
      canonicalUrl,
      guid: sanitizePlainText(extractText(item.guid), 260),
      title,
      description,
      publisher,
      providerKey,
      category,
      sourceUrl,
      imageUrl: extractImage(item),
      publishedAt: parseUtcDate(extractText(item.pubDate) || extractText(item.published) || extractText(item.updated))
    });
  }

  return normalized;
}

export async function fetchRssNews({ feedUrl, publisher, providerKey, defaultCategory = 'Security News', limit = 40 }) {
  const response = await fetchWithRetry(feedUrl, {
    headers: { Accept: 'application/rss+xml, application/xml, text/xml' }
  });
  const xml = await response.text();
  return parseRssItems(xml, { publisher, providerKey, defaultCategory }).slice(0, limit);
}
