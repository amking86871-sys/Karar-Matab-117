import { CUSTOMER_REVIEWS_SEED, ProductReview } from '../data/products';

export const DEFAULT_CLEAN_MARQUEE_EN = (threshold = 2000) =>
  `Free Delivery on orders over Rs. ${Number(threshold || 2000).toLocaleString()} across Pakistan | 100% Pure Unani Herbal Care`;

export const DEFAULT_CLEAN_MARQUEE_UR = (threshold = 2000) =>
  `پاکستان بھر میں ${Number(threshold || 2000).toLocaleString()} روپے سے زائد آرڈر پر مفت ڈیلیوری | 100% خالص یونانی علاج`;

const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

const CITY_ONLY_NAMES = new Set([
  'lahore',
  'karachi',
  'islamabad',
  'rawalpindi',
  'faisalabad',
  'multan',
  'peshawar',
  'quetta',
  'sialkot',
  'gujranwala',
  'hyderabad',
  'pakistan',
  'guest',
  'test',
  'admin',
  'user',
  'customer',
  'abc',
  'xyz',
]);

const LOW_EFFORT_COMMENTS = new Set([
  'good',
  'nice',
  'ok',
  'okay',
  'wow',
  'test',
  'testing',
  'asdf',
  'nice oil',
  'very good',
  'best',
  'great',
]);

function looksLikeKeyboardMash(text: string): boolean {
  const words = text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 6);
  for (const w of words) {
    // 5+ consecutive consonants usually indicates keyboard mash like "mjkdvguh"
    if (/[bcdfghjklmnpqrstvwxyz]{5,}/.test(w)) {
      return true;
    }
  }
  return false;
}

export function sanitizeMarqueeText(raw?: string | null, freeDeliveryThreshold = 2000): string {
  const cleanDefault = DEFAULT_CLEAN_MARQUEE_EN(freeDeliveryThreshold);
  if (!raw || typeof raw !== 'string') return cleanDefault;
  const collapsed = raw.replace(/\s+/g, ' ').trim();
  if (!collapsed) return cleanDefault;
  // Replace unpolished/legacy placeholder greetings such as "WELLCOM SIR" or raw promo text without threshold
  if (/well?com(e)?\s+sir/i.test(collapsed) || /congratulations!\s*we'?re\s*now\s*offering\s*free\s*delivery/i.test(collapsed)) {
    return cleanDefault;
  }
  return collapsed;
}

export function sanitizeDisplayAuthorName(name?: string | null): string {
  if (!name || typeof name !== 'string') return 'Verified Customer';
  const cleaned = name.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Verified Customer';
  if (EMAIL_PATTERN.test(cleaned)) {
    const local = cleaned.split('@')[0].replace(/[0-9._-]+/g, ' ').trim();
    if (local.length >= 2) {
      const first = local.split(/\s+/)[0];
      return `${first.charAt(0).toUpperCase()}${first.slice(1).toLowerCase()} (Verified Buyer)`;
    }
    return 'Verified Buyer';
  }
  return cleaned;
}

export function isValidPublicReview(rev: ProductReview): boolean {
  const rawName = String(rev.authorName || '').trim();
  const rawComment = String(rev.comment || '').replace(/\s+/g, ' ').trim();
  if (!rawName || !rawComment) return false;
  // Never expose raw email addresses publicly
  if (EMAIL_PATTERN.test(rawName) || EMAIL_PATTERN.test(rawComment)) return false;
  // Filter city-only or stub names like "Lahore" or "test"
  const nameLower = rawName.toLowerCase();
  if (CITY_ONLY_NAMES.has(nameLower)) return false;
  if (rawName.length < 2) return false;
  // Filter minimal test/mash comments while keeping real short customer feedback
  if (LOW_EFFORT_COMMENTS.has(rawComment.toLowerCase().replace(/[.!?]+$/g, ''))) return false;
  if (rawComment.length < 4) return false;
  if (looksLikeKeyboardMash(rawComment)) return false;
  return true;
}

export function sanitizePublicReviews(reviews: ProductReview[]): ProductReview[] {
  const filtered = (Array.isArray(reviews) ? reviews : []).filter(isValidPublicReview);
  return filtered.length > 0 ? filtered : CUSTOMER_REVIEWS_SEED;
}

export function validateReviewInput(authorName: string, comment: string): string | null {
  const cleanName = authorName.trim();
  const cleanComment = comment.trim();
  if (cleanName.length < 2) {
    return 'Please enter your name (at least 2 characters).';
  }
  if (EMAIL_PATTERN.test(cleanName) || cleanName.includes('@')) {
    return 'Please enter your display name instead of an email address (it is shown publicly).';
  }
  if (CITY_ONLY_NAMES.has(cleanName.toLowerCase())) {
    return 'Please include your name, not just a city (e.g. Tariq Mahmood — Lahore).';
  }
  if (cleanComment.length < 4) {
    return 'Please share your feedback (at least 4 characters).';
  }
  if (EMAIL_PATTERN.test(cleanComment)) {
    return 'Please do not include email addresses in your public review.';
  }
  if (looksLikeKeyboardMash(cleanComment)) {
    return 'Please enter a genuine review describing your experience with the product.';
  }
  return null;
}

function hasValidHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return false;
  if (host === 'localhost') return false;
  if (host.includes(' ') || host.includes('\\')) return false;
  // Require at least one dot for domain/IPv4 style hosts
  return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) || /^(\d{1,3}\.){3}\d{1,3}$/.test(host);
}

export function sanitizeExternalTrackingUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let trimmed = raw.trim();
  if (!trimmed) return null;
  // Block dangerous schemes explicitly
  if (/^(javascript|data|vbscript|file|blob|mailto|tel):/i.test(trimmed)) {
    return null;
  }
  // Auto-prepend https:// when admin pastes a bare domain/path like www.daraz.pk/... or daraz.pk/...
  if (!/^https?:\/\//i.test(trimmed)) {
    if (trimmed.startsWith('//')) {
      trimmed = `https:${trimmed}`;
    } else if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#:].*)?$/i.test(trimmed)) {
      trimmed = `https://${trimmed}`;
    } else {
      return null;
    }
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    if (!hasValidHostname(parsed.hostname)) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export function normalizeImageUrlInput(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i.test(trimmed)) return trimmed;
  const normalized = sanitizeExternalTrackingUrl(trimmed);
  return normalized || trimmed;
}

export function mergeAffiliateProductLists<
  T extends { id: string; isActive?: boolean; updatedAt?: string; createdAt?: string }
>(primary: T[], secondary: T[], deletedIds?: Iterable<string>): T[] {
  const deletedSet = new Set<string>(deletedIds || []);
  const byId = new Map<string, T>();

  const scoreTime = (item: T): number => {
    const raw = item.updatedAt || item.createdAt || '';
    const ms = raw ? Date.parse(raw) : NaN;
    return Number.isFinite(ms) ? ms : 0;
  };

  const upsert = (item: T, preferExisting: boolean) => {
    if (!item || typeof item.id !== 'string' || !item.id.trim()) return;
    if (deletedSet.has(item.id)) return;
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
      return;
    }
    const existingMs = scoreTime(existing);
    const nextMs = scoreTime(item);
    if (nextMs > existingMs) {
      byId.set(item.id, item);
    } else if (nextMs === existingMs && !preferExisting) {
      byId.set(item.id, item);
    }
  };

  for (const item of primary) upsert(item, true);
  for (const item of secondary) upsert(item, true);

  return Array.from(byId.values()).sort((a, b) => {
    const aCustom = !a.id.startsWith('demo-aff-') ? 1 : 0;
    const bCustom = !b.id.startsWith('demo-aff-') ? 1 : 0;
    if (aCustom !== bCustom) return bCustom - aCustom;
    return scoreTime(b) - scoreTime(a);
  });
}
