export type BlogStatus = 'draft' | 'published' | 'scheduled';

export interface BlogArticleRecord {
  id: string;
  title: string;
  slug?: string;
  excerpt?: string;
  author?: string;
  readTime: string;
  category: string;
  summary: string;
  content: string[];
  contentHtml?: string;
  relatedProductId: string;
  status?: BlogStatus;
  scheduledAt?: string;
  coverImage?: string;
  seoKeywords?: string;
  tags?: string;
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  robotsMeta?: string;
  ogImage?: string;
  displayPage?: string;
  displaySection?: string;
  featureOn?: string[];
  showInRelated?: boolean;
  isFeatured?: boolean;
  viewsCount?: number;
  commentsCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface BlogCommentRecord {
  id: string;
  blogId: string;
  parentId: string;
  authorName: string;
  authorEmail?: string;
  isAdminReply: boolean;
  content: string;
  status: 'pending' | 'approved';
  likes: number;
  dislikes: number;
  createdAt: string;
}

/** Generate a clean, URL-friendly slug from any post title or custom input. */
export function slugifyBlogTitle(input: string): string {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/['"`’‘]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

/** Estimate reading time from plain text or HTML. */
export function estimateReadTime(htmlOrText: string): string {
  const plain = String(htmlOrText || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain) return '2 min read';
  const words = plain.split(' ').length;
  const mins = Math.max(1, Math.round(words / 180));
  return `${mins} min read`;
}

/** Return current time formatted for <input type="datetime-local"> in Pakistan Time (UTC+5). */
export function getNowPktInputValue(date: Date = new Date()): string {
  const pktMs = date.getTime() + 5 * 60 * 60 * 1000;
  const pkt = new Date(pktMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pkt.getUTCFullYear()}-${pad(pkt.getUTCMonth() + 1)}-${pad(pkt.getUTCDate())}T${pad(
    pkt.getUTCHours()
  )}:${pad(pkt.getUTCMinutes())}`;
}

/** Convert an ISO timestamp (or +05:00 string) into a PKT datetime-local input string. */
export function toPktInputValue(iso?: string): string {
  if (!iso) return getNowPktInputValue();
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return getNowPktInputValue();
  return getNowPktInputValue(new Date(parsed));
}

/** Convert a datetime-local string entered by admin (assumed Pakistan Time UTC+5) into an ISO offset string. */
export function pktInputToIso(input?: string): string {
  const trimmed = String(input || '').trim();
  if (!trimmed) return new Date().toISOString();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed}:00+05:00`;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed}+05:00`;
  }
  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) return new Date(parsed).toISOString();
  return new Date().toISOString();
}

/** Format a stored date string for display in Pakistan Time (PKT). */
export function formatPktDisplayDate(iso?: string): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  try {
    return new Intl.DateTimeFormat('en-PK', {
      timeZone: 'Asia/Karachi',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(parsed));
  } catch {
    return new Date(parsed).toISOString().slice(0, 16).replace('T', ' ');
  }
}

/** Format a compact date label (e.g., "Jan 02, 2027") for public blog cards. */
export function formatPublicPostDate(iso?: string): string {
  if (!iso) return '';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return '';
  try {
    return new Intl.DateTimeFormat('en-PK', {
      timeZone: 'Asia/Karachi',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(parsed));
  } catch {
    return new Date(parsed).toISOString().slice(0, 10);
  }
}

/**
 * Determine whether a blog post is allowed to be shown publicly right now.
 * - `draft` -> never visible publicly
 * - `scheduled` -> visible only when `scheduledAt <= now` (evaluated in absolute UTC ms, stored with PKT +05:00 offset)
 * - `published` (or legacy rows with no status) -> visible
 */
export function isBlogPubliclyVisible(post: {
  status?: string;
  scheduledAt?: string;
}): boolean {
  const status = String(post.status || 'published').toLowerCase();
  if (status === 'draft') return false;
  if (status === 'scheduled') {
    if (!post.scheduledAt) return false;
    const ms = Date.parse(post.scheduledAt);
    if (Number.isNaN(ms)) return false;
    return ms <= Date.now();
  }
  return true;
}

/** Compute an SEO completion percentage (0-100) from the filled SEO fields. */
export function computeBlogSeoScore(fields: {
  slug: string;
  keywords: string;
  tags: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl?: string;
  ogImage?: string;
}): number {
  const checks = [
    fields.slug.trim().length >= 3,
    fields.keywords.trim().length >= 3,
    fields.tags.trim().length >= 2,
    fields.metaTitle.trim().length >= 5,
    fields.metaDescription.trim().length >= 10,
  ];
  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
}

/** Convert plain paragraph array to simple HTML for the rich text editor. */
export function paragraphsToEditorHtml(paragraphs?: string[]): string {
  if (!Array.isArray(paragraphs) || paragraphs.length === 0) return '';
  return paragraphs
    .map((p) => String(p || '').trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('\n');
}

/** Extract clean text paragraphs from sanitized HTML for backward compatibility. */
export function extractParagraphsFromHtml(html: string): string[] {
  const cleaned = String(html || '')
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/(p|h1|h2|h3|h4|li|blockquote|div|summary)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return cleaned
    .split(/\n+/)
    .map((line) => line.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, 40);
}

export function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ALLOWED_TAGS = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'p',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'blockquote',
  'div',
  'span',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'details',
  'summary',
  'pre',
  'code',
  'figure',
  'figcaption',
]);

const VOID_TAGS = new Set(['br', 'hr', 'img']);
const DROP_WITH_CONTENT = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'svg',
  'math',
  'form',
  'input',
  'textarea',
  'select',
  'button',
  'noscript',
  'template',
]);

const ALLOWED_ATTRS_BY_TAG: Record<string, Set<string>> = {
  a: new Set(['href', 'title', 'target', 'rel', 'class']),
  img: new Set(['src', 'alt', 'title', 'width', 'height', 'loading', 'class']),
  div: new Set(['class', 'data-block', 'data-product-id']),
  span: new Set(['class']),
  p: new Set(['class']),
  h1: new Set(['class']),
  h2: new Set(['class']),
  h3: new Set(['class']),
  h4: new Set(['class']),
  blockquote: new Set(['class']),
  ul: new Set(['class']),
  ol: new Set(['class']),
  li: new Set(['class']),
  table: new Set(['class']),
  th: new Set(['class', 'colspan', 'rowspan']),
  td: new Set(['class', 'colspan', 'rowspan']),
  details: new Set(['class', 'open']),
  summary: new Set(['class']),
  figure: new Set(['class']),
  figcaption: new Set(['class']),
  pre: new Set(['class']),
  code: new Set(['class']),
};

export function isSafeUrl(url: string, allowDataImage = false): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#') || trimmed.startsWith('./')) return true;
  if (allowDataImage && /^data:image\/(png|jpe?g|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed, 'https://kararmatab.vercel.app');
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:';
  } catch {
    return false;
  }
}

/**
 * Strict allowlist sanitizer using DOMParser in the browser (with regex fallback).
 * Strips all scripts, event handlers, iframes, styles, and unsafe URLs before rendering.
 */
export function sanitizeBlogHtml(rawHtml: string): string {
  const input = String(rawHtml || '').trim();
  if (!input) return '';

  if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(input, 'text/html');

    const cleanNode = (node: Node): Node | null => {
      if (node.nodeType === Node.TEXT_NODE) {
        return doc.createTextNode(node.textContent || '');
      }
      if (node.nodeType !== Node.ELEMENT_NODE) {
        return null;
      }
      const el = node as Element;
      const tag = el.tagName.toLowerCase();
      if (DROP_WITH_CONTENT.has(tag)) {
        return null;
      }

      if (!ALLOWED_TAGS.has(tag)) {
        // Unwrap disallowed wrapper tags while preserving safe child content
        const frag = doc.createDocumentFragment();
        for (const child of Array.from(el.childNodes)) {
          const cleaned = cleanNode(child);
          if (cleaned) frag.appendChild(cleaned);
        }
        return frag;
      }

      const out = doc.createElement(tag);
      const allowedAttrs = ALLOWED_ATTRS_BY_TAG[tag] || new Set(['class']);

      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || name === 'style' || name === 'srcdoc') continue;
        if (!allowedAttrs.has(name)) continue;

        const val = attr.value.trim();
        if (name === 'href') {
          if (!isSafeUrl(val, false)) continue;
          out.setAttribute('href', val);
          if (/^https?:\/\//i.test(val)) {
            out.setAttribute('rel', 'noopener noreferrer');
          }
          continue;
        }
        if (name === 'src') {
          if (!isSafeUrl(val, true)) continue;
          out.setAttribute('src', val);
          continue;
        }
        if (name === 'target') {
          if (val === '_blank' || val === '_self') {
            out.setAttribute('target', val);
          }
          continue;
        }
        if (name === 'class') {
          const safeClass = val.replace(/[^a-zA-Z0-9_\-:\/\[\]#.\s]/g, '').slice(0, 320);
          if (safeClass) out.setAttribute('class', safeClass);
          continue;
        }
        out.setAttribute(name, val.slice(0, 300));
      }

      if (tag === 'img' && !out.getAttribute('loading')) {
        out.setAttribute('loading', 'lazy');
      }
      if (!VOID_TAGS.has(tag)) {
        for (const child of Array.from(el.childNodes)) {
          const cleaned = cleanNode(child);
          if (cleaned) out.appendChild(cleaned);
        }
      }
      return out;
    };

    const container = doc.createElement('div');
    for (const child of Array.from(doc.body.childNodes)) {
      const cleaned = cleanNode(child);
      if (cleaned) container.appendChild(cleaned);
    }
    return container.innerHTML;
  }

  // Fallback for non-browser contexts: strip dangerous tags and event handlers
  return input
    .replace(/<(script|style|iframe|object|embed|svg|math|form|input|textarea|select|button|noscript)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|input|link|meta|base)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\sstyle\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript):[^"']*\2/gi, '$1="#"');
}
