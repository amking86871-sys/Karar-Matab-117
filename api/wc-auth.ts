import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

export const config = {
  api: {
    bodyParser: false,
  },
};

const UPSTREAM_TIMEOUT_MS = 15_000;
const SESSION_TTL_SECONDS = 24 * 60 * 60; // 24 hours
const CLOCK_SKEW_SECONDS = 30;
const SESSION_COOKIE_NAME = 'km_wc_session';
const SESSION_ISSUER = 'karar-matab';
const SESSION_AUDIENCE = 'wc-storefront';
const META_SESSION_VERSION = '_karar_session_version';
const META_REVOKED_JTIS = '_karar_revoked_jtis';
const MAX_REVOKED_JTIS = 25;
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX = 15;

// Local dev-only CSPRNG fallback when no server env secrets are configured.
const SHARED_FALLBACK_KEY_SYM = Symbol.for('karar.wcAuth.fallbackSigningKey');
function getDevFallbackSigningKey(): string {
  const g = globalThis as Record<symbol, string | undefined>;
  if (!g[SHARED_FALLBACK_KEY_SYM]) {
    g[SHARED_FALLBACK_KEY_SYM] = crypto.randomBytes(32).toString('hex');
  }
  return g[SHARED_FALLBACK_KEY_SYM]!;
}

// Per-instance burst guard (distributed brute-force protection should also be enforced at WAF/WordPress level).
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

type ApiRequest = IncomingMessage & {
  query?: Record<string, unknown>;
  body?: unknown;
  ip?: string;
};

interface WcCustomerAddress {
  first_name: string;
  last_name: string;
  address_1: string;
  address_2: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
  phone: string;
  email?: string;
}

export interface WcCustomerProfile {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  name: string;
  username: string;
  phone: string;
  billing: WcCustomerAddress;
  shipping: WcCustomerAddress;
  role: string;
  dateCreated: string;
}

interface VerifiedSessionClaims {
  customerId: number;
  email: string;
  name: string;
  sessionVersion: number;
  jti: string;
  iat: number;
  exp: number;
}

interface RevokedJtiEntry {
  j: string;
  e: number;
}

interface WcMetaItem {
  id?: number;
  key?: string;
  value?: unknown;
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

function validateWooBaseUrl(raw: string): string | null {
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

function resolveSigningKey(): { key: Buffer; kid: string } | null {
  const explicitSecret = (
    process.env.WC_AUTH_SESSION_SECRET ||
    process.env.SESSION_SECRET ||
    ''
  ).trim();
  if (explicitSecret.length >= 16) {
    const key = Buffer.from(
      crypto.hkdfSync('sha256', explicitSecret, 'karar-matab:wc-auth', 'session-signing:v1', 32)
    );
    const kid = crypto.createHash('sha256').update(key).digest('hex').slice(0, 12);
    return { key, kid };
  }

  // Deterministic cross-instance key derived via HKDF from server-only WooCommerce credentials
  // so Vercel Serverless cold starts share the same signing key without ever exposing raw credentials.
  const wcSecret = (process.env.WOOCOMMERCE_CONSUMER_SECRET || '').trim();
  const wcBase = validateWooBaseUrl(process.env.WOOCOMMERCE_URL || '') || '';
  if (wcSecret.length >= 16 && wcBase) {
    const key = Buffer.from(
      crypto.hkdfSync('sha256', wcSecret, `${wcBase}|karar-matab`, 'wc-auth-session-derived:v1', 32)
    );
    const kid = crypto.createHash('sha256').update(key).digest('hex').slice(0, 12);
    return { key, kid };
  }

  // Never fall back to a per-instance random key on Vercel / production.
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    return null;
  }

  const devSecret = getDevFallbackSigningKey();
  const key = Buffer.from(
    crypto.hkdfSync('sha256', devSecret, 'karar-matab:dev', 'session-signing:v1', 32)
  );
  const kid = crypto.createHash('sha256').update(key).digest('hex').slice(0, 12);
  return { key, kid };
}

function stripHtml(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function appendSetCookie(res: ServerResponse, cookieValue: string) {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', cookieValue);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing.map(String), cookieValue]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookieValue]);
  }
}

function setSessionCookie(res: ServerResponse, token: string, maxAgeSeconds = SESSION_TTL_SECONDS) {
  const expires = new Date(Date.now() + maxAgeSeconds * 1000).toUTCString();
  appendSetCookie(
    res,
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAgeSeconds}; Expires=${expires}`
  );
}

function clearSessionCookie(res: ServerResponse) {
  appendSetCookie(
    res,
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`
  );
}

function sendJson(res: ServerResponse, statusCode: number, body: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Origin, Cookie');
  res.end(JSON.stringify(body));
}

function readHeader(req: IncomingMessage, name: string): string {
  const raw = req.headers[name.toLowerCase()];
  if (Array.isArray(raw)) return String(raw[0] || '').trim();
  return typeof raw === 'string' ? raw.trim() : '';
}

function parseCookies(cookieHeader: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function getExpectedHost(req: IncomingMessage): string {
  const xfh = readHeader(req, 'x-forwarded-host');
  if (xfh) return xfh.split(',')[0].trim().toLowerCase();
  return readHeader(req, 'host').toLowerCase();
}

function extractUrlHost(rawUrl: string): string | null {
  try {
    return new URL(rawUrl).host.toLowerCase();
  } catch {
    return null;
  }
}

function verifyCsrfForMutation(req: IncomingMessage): boolean {
  const expectedHost = getExpectedHost(req);
  const origin = readHeader(req, 'origin');
  const referer = readHeader(req, 'referer');
  const requestedWith = readHeader(req, 'x-requested-with').toLowerCase();

  let originMatched = false;
  if (origin) {
    const originHost = extractUrlHost(origin);
    if (!originHost || (expectedHost && originHost !== expectedHost)) {
      return false;
    }
    originMatched = Boolean(expectedHost && originHost === expectedHost);
  } else if (referer) {
    const refHost = extractUrlHost(referer);
    if (!refHost || (expectedHost && refHost !== expectedHost)) {
      return false;
    }
    originMatched = Boolean(expectedHost && refHost === expectedHost);
  }

  return originMatched || requestedWith === 'kararmatab';
}

function getClientIp(req: ApiRequest): string {
  const xff = readHeader(req, 'x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 2000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (now > v.resetAt) rateBuckets.delete(k);
    }
  }
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT_MAX;
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function hashJti(jti: string): string {
  return crypto.createHash('sha256').update(jti, 'utf8').digest('hex').slice(0, 16);
}

function signSessionToken(customer: {
  id: number;
  email: string;
  name: string;
  sessionVersion: number;
}): { token: string; exp: number } | null {
  const signing = resolveSigningKey();
  if (!signing) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  const exp = nowSec + SESSION_TTL_SECONDS;
  const header = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT', kid: signing.kid })
  ).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      typ: 'wc_customer',
      iss: SESSION_ISSUER,
      aud: SESSION_AUDIENCE,
      cid: customer.id,
      email: customer.email.toLowerCase(),
      name: customer.name,
      sv: customer.sessionVersion,
      iat: nowSec,
      exp,
      jti: crypto.randomBytes(16).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', signing.key)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return { token: `${header}.${payload}.${sig}`, exp };
}

function verifySessionCookie(
  req: IncomingMessage
):
  | { ok: true; claims: VerifiedSessionClaims }
  | { ok: false; status: number; code: string; error: string } {
  const cookies = parseCookies(readHeader(req, 'cookie'));
  const rawToken = cookies[SESSION_COOKIE_NAME] || '';
  if (!rawToken) {
    return { ok: false, status: 401, code: 'UNAUTHORIZED', error: 'Sign-in required.' };
  }
  const signing = resolveSigningKey();
  if (!signing) {
    return {
      ok: false,
      status: 503,
      code: 'WC_AUTH_SECRET_NOT_CONFIGURED',
      error: 'Session signing secret is not configured on the server.',
    };
  }
  const parts = rawToken.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, code: 'UNAUTHORIZED', error: 'Invalid session.' };
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', signing.key)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');
  if (!safeEqual(sigB64, expectedSig)) {
    return { ok: false, status: 401, code: 'UNAUTHORIZED', error: 'Invalid session signature.' };
  }

  try {
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      alg?: string;
      typ?: string;
      kid?: string;
    };
    if (header.alg !== 'HS256' || header.typ !== 'JWT' || (header.kid && header.kid !== signing.kid)) {
      return { ok: false, status: 401, code: 'UNAUTHORIZED', error: 'Invalid session header.' };
    }
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      typ?: string;
      iss?: string;
      aud?: string;
      cid?: number;
      email?: string;
      name?: string;
      sv?: number;
      iat?: number;
      exp?: number;
      jti?: string;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      parsed.typ !== 'wc_customer' ||
      parsed.iss !== SESSION_ISSUER ||
      parsed.aud !== SESSION_AUDIENCE ||
      !Number.isInteger(parsed.cid) ||
      Number(parsed.cid) <= 0 ||
      typeof parsed.email !== 'string' ||
      !parsed.email.trim() ||
      typeof parsed.jti !== 'string' ||
      parsed.jti.length < 16 ||
      !Number.isFinite(parsed.iat) ||
      !Number.isFinite(parsed.exp) ||
      Number(parsed.iat) > nowSec + CLOCK_SKEW_SECONDS ||
      nowSec >= Number(parsed.exp)
    ) {
      return { ok: false, status: 401, code: 'UNAUTHORIZED', error: 'Session expired. Please sign in again.' };
    }
    return {
      ok: true,
      claims: {
        customerId: Number(parsed.cid),
        email: parsed.email.trim().toLowerCase(),
        name: String(parsed.name || parsed.email.split('@')[0]),
        sessionVersion: Math.max(1, Number(parsed.sv || 1)),
        jti: parsed.jti,
        iat: Number(parsed.iat),
        exp: Number(parsed.exp),
      },
    };
  } catch {
    return { ok: false, status: 401, code: 'UNAUTHORIZED', error: 'Malformed session.' };
  }
}

function getMetaArray(rawCustomer: any): WcMetaItem[] {
  return Array.isArray(rawCustomer?.meta_data) ? (rawCustomer.meta_data as WcMetaItem[]) : [];
}

function getCustomerSessionVersion(rawCustomer: any): number {
  const entry = getMetaArray(rawCustomer).find((m) => m?.key === META_SESSION_VERSION);
  const parsed = Number(entry?.value);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

function getCustomerRevokedJtis(rawCustomer: any): RevokedJtiEntry[] {
  const entry = getMetaArray(rawCustomer).find((m) => m?.key === META_REVOKED_JTIS);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!entry || entry.value === undefined || entry.value === null) return [];
  try {
    const raw =
      typeof entry.value === 'string'
        ? (JSON.parse(entry.value) as unknown)
        : entry.value;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (item): item is RevokedJtiEntry =>
          Boolean(item) &&
          typeof item.j === 'string' &&
          item.j.length >= 8 &&
          typeof item.e === 'number' &&
          item.e > nowSec
      )
      .slice(-MAX_REVOKED_JTIS);
  } catch {
    return [];
  }
}

function isSessionRevokedForCustomer(rawCustomer: any, claims: VerifiedSessionClaims): boolean {
  const currentVersion = getCustomerSessionVersion(rawCustomer);
  if (claims.sessionVersion !== currentVersion) return true;
  const targetHash = hashJti(claims.jti);
  const revoked = getCustomerRevokedJtis(rawCustomer);
  return revoked.some((entry) => entry.j === targetHash);
}

function buildMetaUpdate(
  rawCustomer: any,
  key: string,
  value: string | number
): Record<string, unknown> {
  const existing = getMetaArray(rawCustomer).find((m) => m?.key === key);
  if (existing && typeof existing.id === 'number' && existing.id > 0) {
    return { id: existing.id, key, value };
  }
  return { key, value };
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size <= 64 * 1024) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8').trim();
        if (!text) return resolve({});
        const parsed = JSON.parse(text);
        resolve(parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function getWooConfig():
  | { ok: true; baseUrl: string; ck: string; cs: string }
  | { ok: false; status: number; code: string; error: string } {
  const rawBase = (process.env.WOOCOMMERCE_URL || '').trim();
  const ck = (process.env.WOOCOMMERCE_CONSUMER_KEY || '').trim();
  const cs = (process.env.WOOCOMMERCE_CONSUMER_SECRET || '').trim();
  if (!rawBase || !ck || !cs) {
    return {
      ok: false,
      status: 503,
      code: 'WC_AUTH_NOT_CONFIGURED',
      error:
        'WooCommerce customer authentication requires WOOCOMMERCE_URL, WOOCOMMERCE_CONSUMER_KEY, and WOOCOMMERCE_CONSUMER_SECRET on the server.',
    };
  }
  const baseUrl = validateWooBaseUrl(rawBase);
  if (!baseUrl) {
    return {
      ok: false,
      status: 503,
      code: 'WC_INVALID_URL',
      error: 'WOOCOMMERCE_URL must be a valid public HTTPS URL.',
    };
  }
  return { ok: true, baseUrl, ck, cs };
}

async function wcRestFetch(
  cfg: { baseUrl: string; ck: string; cs: string },
  endpoint: string,
  options: { method?: 'GET' | 'POST' | 'PUT'; body?: Record<string, unknown> } = {}
): Promise<{
  ok: boolean;
  status: number;
  data: any;
  code?: string;
  error?: string;
}> {
  const basic = Buffer.from(`${cfg.ck}:${cfg.cs}`, 'utf8').toString('base64');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const cleanEndpoint = endpoint.replace(/^\/+/, '');
    const resp = await fetch(`${cfg.baseUrl}/wp-json/wc/v3/${cleanEndpoint}`, {
      method: options.method || 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Basic ${basic}`,
        'User-Agent': 'KararMatabAuthProxy/1.0',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    const rawText = await resp.text();
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        status: 502,
        data: null,
        error: 'WooCommerce host did not return JSON.',
      };
    }
    let parsed: any = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
    if (!resp.ok) {
      return {
        ok: false,
        status: resp.status,
        data: parsed,
        code: typeof parsed?.code === 'string' ? parsed.code : undefined,
        error:
          stripHtml(parsed?.message) || `WooCommerce API error (${resp.status}).`,
      };
    }
    return { ok: true, status: resp.status, data: parsed };
  } catch (err) {
    const aborted = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: aborted ? 504 : 502,
      data: null,
      error: aborted
        ? 'WooCommerce customer API timed out.'
        : 'Unable to reach WooCommerce customer API.',
    };
  } finally {
    clearTimeout(timer);
  }
}

function mapWcCustomerToProfile(raw: any): WcCustomerProfile {
  const billing = raw?.billing || {};
  const shipping = raw?.shipping || {};
  const firstName = String(raw?.first_name || billing.first_name || '').trim();
  const lastName = String(raw?.last_name || billing.last_name || '').trim();
  const email = String(raw?.email || billing.email || '').trim().toLowerCase();
  const displayName =
    `${firstName} ${lastName}`.trim() ||
    String(raw?.username || '').trim() ||
    email.split('@')[0] ||
    'Customer';

  return {
    id: Number(raw?.id || 0),
    email,
    firstName,
    lastName,
    name: displayName,
    username: String(raw?.username || '').trim(),
    phone: String(billing.phone || shipping.phone || '').trim(),
    billing: {
      first_name: String(billing.first_name || firstName),
      last_name: String(billing.last_name || lastName),
      address_1: String(billing.address_1 || ''),
      address_2: String(billing.address_2 || ''),
      city: String(billing.city || ''),
      state: String(billing.state || ''),
      postcode: String(billing.postcode || ''),
      country: String(billing.country || 'PK'),
      phone: String(billing.phone || ''),
      email: String(billing.email || email),
    },
    shipping: {
      first_name: String(shipping.first_name || firstName),
      last_name: String(shipping.last_name || lastName),
      address_1: String(shipping.address_1 || ''),
      address_2: String(shipping.address_2 || ''),
      city: String(shipping.city || ''),
      state: String(shipping.state || ''),
      postcode: String(shipping.postcode || ''),
      country: String(shipping.country || 'PK'),
      phone: String(shipping.phone || billing.phone || ''),
    },
    role: String(raw?.role || 'customer'),
    dateCreated: String(raw?.date_created_gmt ? `${raw.date_created_gmt}Z` : raw?.date_created || ''),
  };
}

function getSetCookies(headers: Headers): string[] {
  const anyHeaders = headers as Headers & { getSetCookie?: () => string[] };
  if (typeof anyHeaders.getSetCookie === 'function') {
    return anyHeaders.getSetCookie();
  }
  const single = headers.get('set-cookie');
  return single ? [single] : [];
}

async function verifyWordPressPassword(
  baseUrl: string,
  identifier: string,
  password: string
): Promise<
  | { ok: true; method: 'jwt' | 'wp-login'; email?: string }
  | { ok: false; status: number; error: string }
> {
  // 1. Try JWT Auth plugin endpoint if installed on WordPress
  try {
    const jwtController = new AbortController();
    const jwtTimer = setTimeout(() => jwtController.abort(), 8_000);
    const jwtResp = await fetch(`${baseUrl}/wp-json/jwt-auth/v1/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'KararMatabAuthProxy/1.0',
      },
      body: JSON.stringify({ username: identifier, password }),
      signal: jwtController.signal,
    }).finally(() => clearTimeout(jwtTimer));

    if (jwtResp.status !== 404) {
      const jwtJson = (await jwtResp.json().catch(() => null)) as {
        token?: string;
        user_email?: string;
        message?: string;
      } | null;
      if (jwtResp.ok && jwtJson?.token) {
        return {
          ok: true,
          method: 'jwt',
          email: jwtJson.user_email ? String(jwtJson.user_email).toLowerCase() : undefined,
        };
      }
      if (jwtResp.status === 401 || jwtResp.status === 403) {
        return {
          ok: false,
          status: 401,
          error: stripHtml(jwtJson?.message) || 'Invalid email or password.',
        };
      }
    }
  } catch {
    // Fall through cleanly to native wp-login.php verification
  }

  // 2. Native WordPress wp-login.php verification (upstream WP cookies are NEVER forwarded to browser)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const form = new URLSearchParams({
      log: identifier,
      pwd: password,
      'wp-submit': 'Log In',
      redirect_to: `${baseUrl}/my-account/`,
      testcookie: '1',
    });
    const loginResp = await fetch(`${baseUrl}/wp-login.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: 'wordpress_test_cookie=WP+Cookie+check',
        'User-Agent': 'KararMatabAuthProxy/1.0',
      },
      body: form.toString(),
      redirect: 'manual',
      signal: controller.signal,
    });

    const cookies = getSetCookies(loginResp.headers);
    const hasLoggedInCookie = cookies.some(
      (c) => c.includes('wordpress_logged_in_') && !/wordpress_logged_in_[^=]*=\s*;/.test(c)
    );
    if (hasLoggedInCookie) {
      return { ok: true, method: 'wp-login' };
    }

    if (loginResp.status === 200) {
      const bodyText = await loginResp.text();
      if (bodyText.includes('id="login_error"') || bodyText.includes("id='login_error'")) {
        const match = bodyText.match(/id=["']login_error["'][^>]*>([\s\S]*?)<\/div>/i);
        const msg = match ? stripHtml(match[1]) : 'Invalid email or password.';
        return { ok: false, status: 401, error: msg || 'Invalid email or password.' };
      }
      return { ok: false, status: 401, error: 'Invalid email or password.' };
    }

    return {
      ok: false,
      status: 401,
      error: 'Invalid email or password.',
    };
  } catch (err) {
    const aborted = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: aborted ? 504 : 502,
      error: aborted
        ? 'WordPress login timed out. Please try again.'
        : 'Unable to reach WordPress authentication server.',
    };
  } finally {
    clearTimeout(timer);
  }
}

function resolveAction(req: ApiRequest): string {
  const parsed = new URL(req.url || '', 'http://localhost');
  const fromQuery = parsed.searchParams.get('path') || req.query?.path;
  if (typeof fromQuery === 'string' && fromQuery.trim()) {
    return fromQuery.replace(/^\/+|\/+$/g, '').toLowerCase();
  }
  if (Array.isArray(fromQuery) && fromQuery.length > 0) {
    return fromQuery.map(String).join('/').replace(/^\/+|\/+$/g, '').toLowerCase();
  }
  const stripped = parsed.pathname.replace(/^\/api\/wc-auth\/?/i, '').replace(/^\/+|\/+$/g, '');
  return stripped.toLowerCase();
}

function splitName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: 'Customer', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

function isValidEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function authenticateActiveSession(
  req: ApiRequest,
  res: ServerResponse,
  cfg: { baseUrl: string; ck: string; cs: string }
): Promise<
  | { ok: true; claims: VerifiedSessionClaims; rawCustomer: any }
  | { ok: false; status: number; code: string; error: string }
> {
  const verified = verifySessionCookie(req);
  if (!verified.ok) {
    if (verified.status === 401) clearSessionCookie(res);
    return verified;
  }

  const custRes = await wcRestFetch(cfg, `customers/${verified.claims.customerId}`);
  if (!custRes.ok) {
    if (custRes.status === 404) {
      clearSessionCookie(res);
      return {
        ok: false,
        status: 401,
        code: 'UNAUTHORIZED',
        error: 'Customer account not found. Please sign in again.',
      };
    }
    return {
      ok: false,
      status: custRes.status,
      code: custRes.code || 'WC_CUSTOMER_ERROR',
      error: custRes.error || 'Could not verify customer session.',
    };
  }

  const rawCustomer = custRes.data;
  if (!rawCustomer || !rawCustomer.id || isSessionRevokedForCustomer(rawCustomer, verified.claims)) {
    clearSessionCookie(res);
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHORIZED',
      error: 'Session has been signed out or expired. Please sign in again.',
    };
  }

  return { ok: true, claims: verified.claims, rawCustomer };
}

export default async function handler(req: ApiRequest, res: ServerResponse) {
  const method = (req.method || 'GET').toUpperCase();
  const action = resolveAction(req);

  // GET /api/wc-auth/status
  if (action === 'status' && method === 'GET') {
    const cfg = getWooConfig();
    if (!cfg.ok) {
      return sendJson(res, 200, {
        ok: true,
        configured: false,
        code: cfg.code,
        error: cfg.error,
      });
    }
    return sendJson(res, 200, {
      ok: true,
      configured: true,
      sessionMode: 'httponly_cookie',
      lostPasswordUrl: `${cfg.baseUrl}/my-account/lost-password/`,
    });
  }

  // POST /api/wc-auth/logout (clears cookie AND persists revocation in WooCommerce customer meta_data)
  if (action === 'logout' && method === 'POST') {
    if (!verifyCsrfForMutation(req)) {
      return sendJson(res, 403, { ok: false, error: 'Cross-site request rejected.' });
    }
    const body = await readJsonBody(req);
    const allDevices = body.allDevices === true;
    const verified = verifySessionCookie(req);

    // Always clear the HttpOnly session cookie immediately.
    clearSessionCookie(res);

    let revokedServerSide = false;
    if (verified.ok) {
      const cfg = getWooConfig();
      if (cfg.ok) {
        const custRes = await wcRestFetch(cfg, `customers/${verified.claims.customerId}`);
        if (custRes.ok && custRes.data?.id) {
          const rawCustomer = custRes.data;
          let metaUpdates: Record<string, unknown>[];
          if (allDevices) {
            const nextVersion = getCustomerSessionVersion(rawCustomer) + 1;
            metaUpdates = [
              buildMetaUpdate(rawCustomer, META_SESSION_VERSION, nextVersion),
              buildMetaUpdate(rawCustomer, META_REVOKED_JTIS, JSON.stringify([])),
            ];
          } else {
            const currentRevoked = getCustomerRevokedJtis(rawCustomer);
            const jtiHash = hashJti(verified.claims.jti);
            const nextRevoked = [
              ...currentRevoked.filter((e) => e.j !== jtiHash),
              { j: jtiHash, e: verified.claims.exp },
            ].slice(-MAX_REVOKED_JTIS);
            metaUpdates = [
              buildMetaUpdate(rawCustomer, META_REVOKED_JTIS, JSON.stringify(nextRevoked)),
            ];
          }
          const saveRes = await wcRestFetch(cfg, `customers/${verified.claims.customerId}`, {
            method: 'PUT',
            body: { meta_data: metaUpdates },
          });
          revokedServerSide = saveRes.ok;
        }
      }
    }

    return sendJson(res, 200, {
      ok: true,
      revoked: revokedServerSide,
      allDevices,
    });
  }

  const cfg = getWooConfig();
  if (!cfg.ok) {
    return sendJson(res, cfg.status, {
      ok: false,
      configured: false,
      code: cfg.code,
      error: cfg.error,
    });
  }

  // GET /api/wc-auth/me
  if (action === 'me' && method === 'GET') {
    const session = await authenticateActiveSession(req, res, cfg);
    if (!session.ok) {
      return sendJson(res, session.status, {
        ok: false,
        code: session.code,
        error: session.error,
      });
    }
    const profile = mapWcCustomerToProfile(session.rawCustomer);
    return sendJson(res, 200, {
      ok: true,
      provider: 'woocommerce',
      customer: profile,
      user: { name: profile.name, email: profile.email },
      expiresAt: new Date(session.claims.exp * 1000).toISOString(),
    });
  }

  // POST /api/wc-auth/profile
  if (action === 'profile' && method === 'POST') {
    if (!verifyCsrfForMutation(req)) {
      return sendJson(res, 403, { ok: false, error: 'Cross-site request rejected.' });
    }
    const session = await authenticateActiveSession(req, res, cfg);
    if (!session.ok) {
      return sendJson(res, session.status, {
        ok: false,
        code: session.code,
        error: session.error,
      });
    }

    const body = await readJsonBody(req);
    const fullName = typeof body.name === 'string' ? body.name.trim() : '';
    const { firstName, lastName } = fullName
      ? splitName(fullName)
      : {
          firstName: typeof body.firstName === 'string' ? body.firstName.trim() : '',
          lastName: typeof body.lastName === 'string' ? body.lastName.trim() : '',
        };
    const phone = typeof body.phone === 'string' ? body.phone.trim() : undefined;
    const address1 = typeof body.address1 === 'string' ? body.address1.trim() : undefined;
    const address2 = typeof body.address2 === 'string' ? body.address2.trim() : undefined;
    const city = typeof body.city === 'string' ? body.city.trim() : undefined;
    const state = typeof body.state === 'string' ? body.state.trim() : undefined;
    const postcode = typeof body.postcode === 'string' ? body.postcode.trim() : undefined;
    const country = typeof body.country === 'string' ? body.country.trim().toUpperCase().slice(0, 2) : undefined;

    const updatePayload: Record<string, unknown> = {};
    if (firstName) updatePayload.first_name = firstName;
    if (lastName !== undefined) updatePayload.last_name = lastName;

    const billingPatch: Record<string, string> = {};
    const shippingPatch: Record<string, string> = {};
    if (firstName) {
      billingPatch.first_name = firstName;
      shippingPatch.first_name = firstName;
    }
    if (lastName) {
      billingPatch.last_name = lastName;
      shippingPatch.last_name = lastName;
    }
    if (phone !== undefined) {
      billingPatch.phone = phone;
      shippingPatch.phone = phone;
    }
    if (address1 !== undefined) {
      billingPatch.address_1 = address1;
      shippingPatch.address_1 = address1;
    }
    if (address2 !== undefined) {
      billingPatch.address_2 = address2;
      shippingPatch.address_2 = address2;
    }
    if (city !== undefined) {
      billingPatch.city = city;
      shippingPatch.city = city;
    }
    if (state !== undefined) {
      billingPatch.state = state;
      shippingPatch.state = state;
    }
    if (postcode !== undefined) {
      billingPatch.postcode = postcode;
      shippingPatch.postcode = postcode;
    }
    if (country && country.length === 2) {
      billingPatch.country = country;
      shippingPatch.country = country;
    }
    if (Object.keys(billingPatch).length > 0) updatePayload.billing = billingPatch;
    if (Object.keys(shippingPatch).length > 0) updatePayload.shipping = shippingPatch;

    const updateRes = await wcRestFetch(cfg, `customers/${session.claims.customerId}`, {
      method: 'PUT',
      body: updatePayload,
    });
    if (!updateRes.ok) {
      return sendJson(res, updateRes.status, {
        ok: false,
        error: updateRes.error || 'Could not update WooCommerce profile.',
      });
    }
    return sendJson(res, 200, {
      ok: true,
      customer: mapWcCustomerToProfile(updateRes.data),
    });
  }

  // Rate limit credential endpoints
  if (method !== 'POST') {
    res.setHeader('Allow', 'POST, GET');
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
  }
  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    return sendJson(res, 429, {
      ok: false,
      error: 'Too many authentication attempts. Please wait a few minutes and try again.',
    });
  }

  const body = await readJsonBody(req);

  // POST /api/wc-auth/login
  if (action === 'login') {
    const identifier = String(body.email || body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!identifier || !password) {
      return sendJson(res, 400, { ok: false, error: 'Please enter your email and password.' });
    }

    const verify = await verifyWordPressPassword(cfg.baseUrl, identifier, password);
    if (!verify.ok) {
      return sendJson(res, verify.status, { ok: false, error: verify.error });
    }

    const lookupEmail = verify.email || (isValidEmail(identifier) ? identifier : '');
    let rawCustomer: any = null;
    if (lookupEmail) {
      const custRes = await wcRestFetch(cfg, `customers?email=${encodeURIComponent(lookupEmail)}&role=all`);
      if (custRes.ok && Array.isArray(custRes.data) && custRes.data.length > 0) {
        rawCustomer = custRes.data[0];
      }
    } else {
      const custRes = await wcRestFetch(cfg, `customers?search=${encodeURIComponent(identifier)}&role=all`);
      if (custRes.ok && Array.isArray(custRes.data)) {
        rawCustomer =
          custRes.data.find(
            (c: any) => String(c?.username || '').trim().toLowerCase() === identifier
          ) || null;
      }
    }

    if (!rawCustomer || !rawCustomer.id) {
      return sendJson(res, 404, {
        ok: false,
        error: 'Verified WordPress login, but no matching WooCommerce customer profile was found.',
      });
    }

    const profile = mapWcCustomerToProfile(rawCustomer);
    const signed = signSessionToken({
      id: profile.id,
      email: profile.email,
      name: profile.name,
      sessionVersion: getCustomerSessionVersion(rawCustomer),
    });
    if (!signed) {
      return sendJson(res, 503, {
        ok: false,
        code: 'WC_AUTH_SECRET_NOT_CONFIGURED',
        error: 'Session signing secret is not configured on the server.',
      });
    }

    setSessionCookie(res, signed.token, SESSION_TTL_SECONDS);

    return sendJson(res, 200, {
      ok: true,
      provider: 'woocommerce',
      customer: profile,
      user: { name: profile.name, email: profile.email },
      expiresAt: new Date(signed.exp * 1000).toISOString(),
    });
  }

  // POST /api/wc-auth/register
  if (action === 'register') {
    const fullName = String(body.name || '').trim();
    const { firstName, lastName } = fullName
      ? splitName(fullName)
      : {
          firstName: String(body.firstName || '').trim(),
          lastName: String(body.lastName || '').trim(),
        };
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');

    if (!firstName || firstName.length < 2) {
      return sendJson(res, 400, { ok: false, error: 'Please enter your full name.' });
    }
    if (!isValidEmail(email)) {
      return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return sendJson(res, 400, { ok: false, error: 'Password must be at least 6 characters long.' });
    }

    const usernameBase = email.split('@')[0].replace(/[^a-z0-9._-]/gi, '').slice(0, 28) || 'customer';
    const username = `${usernameBase}_${crypto.randomBytes(2).toString('hex')}`;

    const createRes = await wcRestFetch(cfg, 'customers', {
      method: 'POST',
      body: {
        email,
        first_name: firstName,
        last_name: lastName,
        username,
        password,
        billing: {
          first_name: firstName,
          last_name: lastName,
          email,
          phone,
          country: 'PK',
        },
        shipping: {
          first_name: firstName,
          last_name: lastName,
          phone,
          country: 'PK',
        },
        meta_data: [{ key: META_SESSION_VERSION, value: 1 }],
      },
    });

    if (!createRes.ok) {
      const existsErr =
        createRes.code === 'registration-error-email-exists' ||
        /already registered|email.*exists/i.test(createRes.error || '');
      return sendJson(res, existsErr ? 409 : createRes.status, {
        ok: false,
        code: createRes.code,
        error: existsErr
          ? 'An account with this email already exists in WooCommerce. Please sign in or use Forgot Password.'
          : createRes.error || 'Could not create your WooCommerce customer account.',
      });
    }

    const profile = mapWcCustomerToProfile(createRes.data);
    const signed = signSessionToken({
      id: profile.id,
      email: profile.email,
      name: profile.name,
      sessionVersion: getCustomerSessionVersion(createRes.data),
    });
    if (!signed) {
      return sendJson(res, 503, {
        ok: false,
        code: 'WC_AUTH_SECRET_NOT_CONFIGURED',
        error: 'Session signing secret is not configured on the server.',
      });
    }

    setSessionCookie(res, signed.token, SESSION_TTL_SECONDS);

    return sendJson(res, 201, {
      ok: true,
      provider: 'woocommerce',
      customer: profile,
      user: { name: profile.name, email: profile.email },
      expiresAt: new Date(signed.exp * 1000).toISOString(),
    });
  }

  // POST /api/wc-auth/forgot-password
  if (action === 'forgot-password') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Please enter a valid email address.',
      });
    }

    const lostPasswordUrl = `${cfg.baseUrl}/my-account/lost-password/`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    try {
      const form = new URLSearchParams({
        user_login: email,
        redirect_to: `${cfg.baseUrl}/wp-login.php?checkemail=confirm`,
        'wp-submit': 'Get New Password',
      });
      await fetch(`${cfg.baseUrl}/wp-login.php?action=lostpassword`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'KararMatabAuthProxy/1.0',
        },
        body: form.toString(),
        redirect: 'manual',
        signal: controller.signal,
      });

      // Neutral message prevents revealing whether an email exists.
      return sendJson(res, 200, {
        ok: true,
        message:
          'If an account exists for that email address, WordPress has sent a password reset link. Please check your inbox and spam folder.',
        lostPasswordUrl,
      });
    } catch {
      return sendJson(res, 502, {
        ok: false,
        error: 'Could not reach WordPress to send a password reset link right now.',
        lostPasswordUrl,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  return sendJson(res, 404, {
    ok: false,
    error: `Unknown auth action: ${action || '(empty)'}`,
  });
}
