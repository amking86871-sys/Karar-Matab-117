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

export function sanitizeExternalTrackingUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

