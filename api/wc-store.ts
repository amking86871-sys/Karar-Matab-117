import type { IncomingMessage, ServerResponse } from 'node:http';

// Disable Vercel's automatic body parser so POST JSON bodies can be read and validated reliably.
export const config = {
  api: {
    bodyParser: false,
  },
};

type ProxyRequest = IncomingMessage & {
  query?: Record<string, unknown>;
  body?: unknown;
};

const MAX_BODY_BYTES = 256 * 1024; // 256 KB
const UPSTREAM_TIMEOUT_MS = 15_000;
// Public unauthenticated WooCommerce Store API origin (contains zero credentials/secrets).
// Used only when WOOCOMMERCE_URL is missing or accidentally points to the Vercel React frontend.
const DEFAULT_PUBLIC_WC_STORE_URL = 'https://illustrious-darkviolet-spoonbill-85.hostingersite.com';

function isFrontendHostMistake(baseUrl: string, req: ProxyRequest): boolean {
  try {
    const targetHost = new URL(baseUrl).hostname.toLowerCase();
    if (targetHost.endsWith('.vercel.app')) return true;
    const reqHost = (readHeader(req, 'x-forwarded-host').split(',')[0] || readHeader(req, 'host'))
      .split(':')[0]
      .trim()
      .toLowerCase();
    return Boolean(reqHost && targetHost === reqHost);
  } catch {
    return false;
  }
}

const ALLOWED_QUERY_KEYS = new Set([
  'page',
  'per_page',
  'search',
  'category',
  'category_operator',
  'tag',
  'orderby',
  'order',
  'on_sale',
  'featured',
  'stock_status',
  'min_price',
  'max_price',
  'slug',
  'sku',
  'hide_empty',
  'parent',
  'include',
  'exclude',
  'type',
  'attributes',
  'attribute',
  'attribute_term',
  'catalog_visibility',
]);

function sendJson(res: ServerResponse, statusCode: number, body: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function decodeWcText(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#8216;|&#8217;|&#x2018;|&#x2019;|&apos;|&lsquo;|&rsquo;/gi, "'")
    .replace(/&#8220;|&#8221;|&#x201c;|&#x201d;|&ldquo;|&rdquo;/gi, '"')
    .replace(/&#8211;|&#x2013;|&ndash;/gi, '–')
    .replace(/&#8212;|&#x2014;|&mdash;/gi, '—')
    .replace(/&#8360;|&#x20a8;/gi, 'Rs.')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code < 65535 ? String.fromCharCode(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 65535 ? String.fromCharCode(code) : '';
    })
    .replace(/&nbsp;/g, ' ');
}

function sanitizeWcStoreItemNames(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map((item) => sanitizeWcStoreItemNames(item));
  }
  if (!node || typeof node !== 'object') {
    return node;
  }
  const obj = { ...(node as Record<string, unknown>) };
  if (typeof obj.name === 'string') {
    obj.name = decodeWcText(obj.name);
  }
  if (typeof obj.variation === 'string') {
    obj.variation = decodeWcText(obj.variation);
  }
  if (Array.isArray(obj.categories)) {
    obj.categories = obj.categories.map((cat) => sanitizeWcStoreItemNames(cat));
  }
  if (Array.isArray(obj.attributes)) {
    obj.attributes = obj.attributes.map((attr) => sanitizeWcStoreItemNames(attr));
  }
  if (Array.isArray(obj.terms)) {
    obj.terms = obj.terms.map((term) => sanitizeWcStoreItemNames(term));
  }
  if (obj.stock_availability && typeof obj.stock_availability === 'object') {
    const stockObj = { ...(obj.stock_availability as Record<string, unknown>) };
    if (typeof stockObj.text === 'string') {
      stockObj.text = decodeWcText(stockObj.text);
    }
    obj.stock_availability = stockObj;
  }
  return obj;
}

function normalizeStoreApiJson(allowedRoute: string, rawText: string): string {
  if (
    allowedRoute !== 'products/categories' &&
    allowedRoute !== 'products' &&
    !/^products\/\d+$/.test(allowedRoute)
  ) {
    return rawText;
  }
  try {
    const parsed = JSON.parse(rawText);
    const cleaned = sanitizeWcStoreItemNames(parsed);
    return JSON.stringify(cleaned);
  } catch {
    return rawText;
  }
}

function isBlockedPrivateHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) {
    return true;
  }
  return false;
}

export function validateWooBaseUrl(raw: string): string | null {
  try {
    const trimmed = raw.trim().replace(/\/+$/, '');
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (isBlockedPrivateHost(parsed.hostname)) return null;
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

function resolveAllowedRoute(method: string, pathStr: string): string | null {
  const clean = pathStr.replace(/^\/+|\/+$/g, '');
  if (!clean || clean.includes('..') || clean.includes('//') || clean.includes('\\')) {
    return null;
  }

  const m = method.toUpperCase();
  if (m === 'GET') {
    if (
      clean === 'products' ||
      clean === 'products/categories' ||
      clean === 'products/attributes' ||
      clean === 'products/brands' ||
      /^products\/attributes\/\d+\/terms$/.test(clean) ||
      /^products\/\d+$/.test(clean) ||
      clean === 'cart' ||
      clean === 'checkout'
    ) {
      return clean;
    }
    return null;
  }

  if (m === 'POST') {
    if (
      clean === 'cart/add-item' ||
      clean === 'cart/update-item' ||
      clean === 'cart/remove-item' ||
      clean === 'cart/apply-coupon' ||
      clean === 'cart/remove-coupon' ||
      clean === 'cart/select-shipping-rate' ||
      clean === 'cart/update-customer' ||
      clean === 'checkout'
    ) {
      return clean;
    }
    return null;
  }

  return null;
}

function readHeader(req: IncomingMessage, name: string): string {
  const raw = req.headers[name.toLowerCase()];
  if (Array.isArray(raw)) return String(raw[0] || '').trim();
  return typeof raw === 'string' ? raw.trim() : '';
}

function readBodyBuffer(req: IncomingMessage): Promise<{ ok: true; buf: Buffer } | { ok: false; status: number; error: string }> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;
    const finish = (result: { ok: true; buf: Buffer } | { ok: false; status: number; error: string }) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    req.on('data', (chunk: Buffer | string) => {
      const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += b.length;
      if (total > MAX_BODY_BYTES) {
        finish({ ok: false, status: 413, error: 'Request payload exceeds 256 KB limit.' });
        req.destroy();
        return;
      }
      chunks.push(b);
    });
    req.on('end', () => finish({ ok: true, buf: Buffer.concat(chunks) }));
    req.on('error', () => finish({ ok: false, status: 400, error: 'Could not read request body.' }));
  });
}

function readQueryPathParam(req: ProxyRequest, parsed: URL): string {
  const fromUrl = parsed.searchParams
    .getAll('path')
    .map((s) => s.trim())
    .filter(Boolean);
  if (fromUrl.length > 0) return fromUrl.join('/');

  const raw = req.query?.path;
  if (Array.isArray(raw)) {
    return raw
      .map((s) => String(s || '').trim())
      .filter(Boolean)
      .join('/');
  }
  return typeof raw === 'string' ? raw.trim() : '';
}

function extractRoutePath(req: ProxyRequest): { path: string; search: URLSearchParams } {
  const rawUrl = req.url || '';
  const parsed = new URL(rawUrl, 'http://localhost');
  const query = new URLSearchParams();
  for (const [k, v] of parsed.searchParams.entries()) {
    if (k === 'path') continue;
    if (ALLOWED_QUERY_KEYS.has(k)) {
      query.append(k, v);
    }
  }

  // Support Vercel rewrite (/api/wc-store?path=products or req.query.path),
  // direct path (/api/wc-store/products), and Express mounted path (/products or /?path=products).
  let pathname = parsed.pathname;
  if (
    pathname === '' ||
    pathname === '/' ||
    pathname === '/api/wc-store' ||
    pathname === '/api/wc-store/'
  ) {
    pathname = readQueryPathParam(req, parsed);
  } else if (pathname.startsWith('/api/wc-store/')) {
    pathname = pathname.slice('/api/wc-store/'.length);
  }

  return { path: pathname.replace(/^\/+|\/+$/g, ''), search: query };
}

export default async function handler(req: ProxyRequest, res: ServerResponse) {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return sendJson(res, 405, { error: 'Method not allowed. Use GET or POST.' });
  }

  const rawBase = (process.env.WOOCOMMERCE_URL || '').trim();
  const validatedEnvBase = rawBase ? validateWooBaseUrl(rawBase) : null;
  const envLooksLikeFrontend = Boolean(validatedEnvBase && isFrontendHostMistake(validatedEnvBase, req));

  // Try configured WOOCOMMERCE_URL first; if unset or misconfigured as the Vercel frontend,
  // use the public Store API origin so live WooCommerce products always load automatically.
  const primaryBaseUrl = validatedEnvBase || DEFAULT_PUBLIC_WC_STORE_URL;
  const canFallbackToPublicStore =
    primaryBaseUrl !== DEFAULT_PUBLIC_WC_STORE_URL &&
    (!validatedEnvBase || envLooksLikeFrontend);
  let baseUrl = primaryBaseUrl;
  let usedFallbackOrigin = !validatedEnvBase;

  const { path: routePath, search } = extractRoutePath(req);
  const allowedRoute = resolveAllowedRoute(method, routePath);
  if (!allowedRoute) {
    return sendJson(res, 404, {
      code: 'WC_ROUTE_NOT_ALLOWED',
      error: 'Requested WooCommerce Store API endpoint is not permitted.',
    });
  }

  let bodyBuf: Buffer | undefined;
  if (method === 'POST') {
    if (req.body !== undefined) {
      let parsedBuf: Buffer;
      if (Buffer.isBuffer(req.body)) {
        parsedBuf = req.body;
      } else if (typeof req.body === 'string') {
        parsedBuf = Buffer.from(req.body, 'utf8');
      } else {
        try {
          parsedBuf = Buffer.from(JSON.stringify(req.body), 'utf8');
        } catch {
          return sendJson(res, 400, { error: 'Invalid JSON request body.' });
        }
      }
      if (parsedBuf.length > MAX_BODY_BYTES) {
        return sendJson(res, 413, { error: 'Request payload exceeds 256 KB limit.' });
      }
      if (parsedBuf.length > 0) {
        try {
          JSON.parse(parsedBuf.toString('utf8'));
        } catch {
          return sendJson(res, 400, { error: 'Invalid JSON request body.' });
        }
        bodyBuf = parsedBuf;
      }
    } else {
      const bodyResult = await readBodyBuffer(req);
      if (!bodyResult.ok) {
        return sendJson(res, bodyResult.status, { error: bodyResult.error });
      }
      if (bodyResult.buf.length > 0) {
        try {
          JSON.parse(bodyResult.buf.toString('utf8'));
        } catch {
          return sendJson(res, 400, { error: 'Invalid JSON request body.' });
        }
        bodyBuf = bodyResult.buf;
      }
    }
  }

  const qs = search.toString();

  const upstreamHeaders: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent': 'KararMatabStoreProxy/1.0',
  };
  if (method === 'POST') {
    upstreamHeaders['Content-Type'] = 'application/json';
  }

  const cartToken = readHeader(req, 'cart-token');
  if (cartToken) upstreamHeaders['Cart-Token'] = cartToken;

  const nonce = readHeader(req, 'nonce') || readHeader(req, 'x-wc-store-api-nonce');
  if (nonce) {
    upstreamHeaders['Nonce'] = nonce;
    upstreamHeaders['X-WC-Store-API-Nonce'] = nonce;
  }

  const doFetchUpstream = async (origin: string) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    try {
      const targetUrl = `${origin}/wp-json/wc/store/v1/${allowedRoute}${qs ? `?${qs}` : ''}`;
      const upstream = await fetch(targetUrl, {
        method,
        headers: upstreamHeaders,
        body: bodyBuf && bodyBuf.length > 0 ? new Uint8Array(bodyBuf) : undefined,
        signal: controller.signal,
        redirect: 'follow',
      });
      const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
      const rawText = await upstream.text();
      return { upstream, contentType, rawText };
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    let { upstream, contentType, rawText } = await doFetchUpstream(baseUrl);

    if (
      canFallbackToPublicStore &&
      (upstream.status === 403 || upstream.status === 404 || !contentType.includes('application/json'))
    ) {
      baseUrl = DEFAULT_PUBLIC_WC_STORE_URL;
      usedFallbackOrigin = true;
      ({ upstream, contentType, rawText } = await doFetchUpstream(baseUrl));
    }

    // Detect HTML anti-bot challenge pages (such as freehosting.dev /aes.js) or non-JSON responses.
    if (!contentType.includes('application/json')) {
      const looksLikeChallenge =
        rawText.includes('/aes.js') || rawText.includes('__test') || rawText.trimStart().startsWith('<');
      return sendJson(res, 502, {
        configured: true,
        code: looksLikeChallenge ? 'WC_UPSTREAM_BLOCKED' : 'NON_JSON_UPSTREAM',
        upstreamStatus: upstream.status,
        error: looksLikeChallenge
          ? 'WooCommerce host returned an HTML anti-bot challenge instead of JSON. Move WordPress to hosting that allows REST API JSON.'
          : `WooCommerce backend did not return JSON (HTTP ${upstream.status}).`,
      });
    }

    const passHeaders = [
      ['cart-token', 'Cart-Token'],
      ['nonce', 'Nonce'],
      ['x-wc-store-api-nonce', 'X-WC-Store-API-Nonce'],
      ['x-wc-total', 'X-WC-Total'],
      ['x-wc-totalpages', 'X-WC-TotalPages'],
      ['x-wp-total', 'X-WP-Total'],
      ['x-wp-totalpages', 'X-WP-TotalPages'],
    ] as const;

    for (const [inName, outName] of passHeaders) {
      const val = upstream.headers.get(inName);
      if (val) res.setHeader(outName, val);
    }
    if (usedFallbackOrigin) {
      res.setHeader('X-WC-Store-Fallback', '1');
    }

    res.statusCode = upstream.status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(normalizeStoreApiJson(allowedRoute, rawText));
  } catch (err) {
    const aborted = err instanceof Error && err.name === 'AbortError';
    return sendJson(res, aborted ? 504 : 502, {
      configured: true,
      code: aborted ? 'WC_UPSTREAM_TIMEOUT' : 'WC_UPSTREAM_ERROR',
      error: aborted
        ? 'WooCommerce backend timed out. Please try again.'
        : 'Unable to reach WooCommerce Store API.',
    });
  }
}
