export interface AppUpdateRecord {
  id: string;
  version: string;
  title: string;
  description: string;
  releaseNotes: string;
  targetUrl: string;
  isPublished: boolean;
  pushSentCount: number;
  pushFailedCount: number;
  publishedBy: string;
  publishedAt: string;
  createdAt: string;
}

declare global {
  const __APP_VERSION__: string;
  const __APP_BUILD_TIME__: string;
}

export const CURRENT_APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '1.0.0';

export const CURRENT_APP_BUILD_TIME: string =
  typeof __APP_BUILD_TIME__ !== 'undefined' && __APP_BUILD_TIME__ ? __APP_BUILD_TIME__ : '';

export function isNewerVersion(candidate: string, current: string): boolean {
  const cleanA = (candidate || '').replace(/^v/i, '').trim();
  const cleanB = (current || '').replace(/^v/i, '').trim();
  if (!cleanA) return false;
  if (!cleanB) return true;
  if (cleanA === cleanB) return false;

  const partsA = cleanA.split(/[.-]/).map((p) => Number.parseInt(p, 10));
  const partsB = cleanB.split(/[.-]/).map((p) => Number.parseInt(p, 10));
  const len = Math.max(partsA.length, partsB.length);
  for (let i = 0; i < len; i += 1) {
    const a = Number.isFinite(partsA[i]) ? partsA[i] : 0;
    const b = Number.isFinite(partsB[i]) ? partsB[i] : 0;
    if (a > b) return true;
    if (a < b) return false;
  }
  return cleanA !== cleanB;
}

export function sanitizeTargetUrl(rawUrl: string | undefined | null, fallback = '/updates'): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (trimmed.startsWith('#')) return `/${trimmed}`;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return fallback;
  }
  return fallback;
}
