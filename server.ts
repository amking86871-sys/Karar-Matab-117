import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  ALL_PRODUCTS,
  CUSTOMER_REVIEWS_SEED,
  DEFAULT_DEAL_MEDIA_ITEMS,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_STORE_CONFIG,
} from './src/data/products.ts';
import type { Product, StoreConfig } from './src/data/products.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length > 0
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'karar-matab.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    subtitle TEXT DEFAULT '',
    slug TEXT DEFAULT '',
    sku TEXT DEFAULT '',
    barcode TEXT DEFAULT '',
    product_type TEXT DEFAULT 'physical',
    category TEXT NOT NULL,
    subcategory TEXT DEFAULT '',
    brand TEXT DEFAULT 'Karar Matab Classical',
    price REAL NOT NULL,
    original_price REAL,
    rating REAL DEFAULT 4.8,
    review_count INTEGER DEFAULT 0,
    badge TEXT,
    image TEXT NOT NULL,
    gallery_json TEXT DEFAULT '[]',
    video_url TEXT DEFAULT '',
    short_description TEXT DEFAULT '',
    description TEXT NOT NULL,
    specifications_json TEXT DEFAULT '[]',
    sizes_json TEXT DEFAULT '[]',
    colors_json TEXT DEFAULT '[]',
    benefits_json TEXT DEFAULT '[]',
    stock INTEGER DEFAULT 25,
    low_stock_threshold INTEGER DEFAULT 5,
    section TEXT DEFAULT 'flash-grid',
    related_ids_json TEXT DEFAULT '[]',
    upsell_ids_json TEXT DEFAULT '[]',
    cross_sell_ids_json TEXT DEFAULT '[]',
    is_featured INTEGER DEFAULT 0,
    is_new_arrival INTEGER DEFAULT 0,
    is_trending INTEGER DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    order_id TEXT PRIMARY KEY,
    customer_name TEXT NOT NULL,
    email TEXT DEFAULT '',
    phone TEXT NOT NULL,
    country TEXT DEFAULT 'Pakistan',
    city TEXT NOT NULL,
    address TEXT NOT NULL,
    postal_code TEXT DEFAULT '',
    shipping_method TEXT DEFAULT 'Standard Courier',
    payment_method TEXT DEFAULT 'Cash on Delivery',
    subtotal REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    tax REAL DEFAULT 0,
    shipping_fee REAL DEFAULT 0,
    total REAL NOT NULL,
    coupon_code TEXT DEFAULT '',
    items_json TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Confirmed',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    rating INTEGER NOT NULL,
    comment TEXT NOT NULL,
    verified INTEGER DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS store_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS subscribers (
    email TEXT PRIMARY KEY,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS consultations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    concern TEXT NOT NULL,
    notes TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Pending',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT DEFAULT '',
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS blogs (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    read_time TEXT DEFAULT '4 min read',
    category TEXT NOT NULL DEFAULT 'Men''s Vitality',
    summary TEXT NOT NULL,
    content_json TEXT NOT NULL DEFAULT '[]',
    related_product_id TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS coin_wallets (
    wallet_key TEXT PRIMARY KEY,
    owner_name TEXT DEFAULT 'Store Owner',
    coins INTEGER NOT NULL DEFAULT 0,
    streak_day INTEGER NOT NULL DEFAULT 0,
    last_claimed_date TEXT DEFAULT '',
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS coin_transactions (
    id TEXT PRIMARY KEY,
    wallet_key TEXT NOT NULL,
    amount INTEGER NOT NULL,
    reason TEXT NOT NULL,
    streak_day INTEGER DEFAULT 1,
    created_at TEXT NOT NULL
  );
`);

function getTodayDateString(clientDate?: string): string {
  if (clientDate && /^\d{4}-\d{2}-\d{2}$/.test(clientDate)) {
    return clientDate;
  }
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayDateString(todayStr: string): string {
  const dt = new Date(`${todayStr}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) {
    return new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  }
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

function computeRewardForDay(day: number): number {
  return day === 7 ? 25 : 10;
}

function ensureCoinWallet(walletKey: string, ownerName = 'Store Owner') {
  const key = (walletKey || 'owner').trim().toLowerCase() || 'owner';
  const existing = db
    .prepare('SELECT wallet_key, owner_name, coins, streak_day, last_claimed_date, updated_at FROM coin_wallets WHERE wallet_key = ?')
    .get(key) as
    | {
        wallet_key: string;
        owner_name: string;
        coins: number;
        streak_day: number;
        last_claimed_date: string;
        updated_at: string;
      }
    | undefined;

  if (existing) return existing;

  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO coin_wallets (wallet_key, owner_name, coins, streak_day, last_claimed_date, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(key, ownerName, 0, 0, '', now);

  return {
    wallet_key: key,
    owner_name: ownerName,
    coins: 0,
    streak_day: 0,
    last_claimed_date: '',
    updated_at: now,
  };
}

function creditCoinWallet(walletKey: string, ownerName: string, amount: number, reason: string, streakDay = 1) {
  const wallet = ensureCoinWallet(walletKey, ownerName);
  const nextCoins = Math.max(0, Number(wallet.coins || 0) + amount);
  const now = new Date().toISOString();
  db.prepare('UPDATE coin_wallets SET coins = ?, owner_name = COALESCE(NULLIF(?, \'\'), owner_name), updated_at = ? WHERE wallet_key = ?').run(
    nextCoins,
    ownerName,
    now,
    wallet.wallet_key
  );
  db.prepare(
    'INSERT INTO coin_transactions (id, wallet_key, amount, reason, streak_day, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(
    `coin-tx-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    wallet.wallet_key,
    amount,
    reason,
    streakDay,
    now
  );
  return nextCoins;
}

function buildWalletResponse(walletKey: string, ownerName = 'Store Owner', clientDate?: string) {
  const today = getTodayDateString(clientDate);
  const yesterday = getYesterdayDateString(today);
  const wallet = ensureCoinWallet(walletKey, ownerName);
  const claimedToday = wallet.last_claimed_date === today;

  let nextStreakDay = 1;
  if (claimedToday) {
    nextStreakDay = Math.max(1, Math.min(7, Number(wallet.streak_day || 1)));
  } else if (wallet.last_claimed_date === yesterday) {
    nextStreakDay = Number(wallet.streak_day || 0) >= 7 ? 1 : Number(wallet.streak_day || 0) + 1;
  }

  const txRows = db
    .prepare(
      'SELECT id, wallet_key, amount, reason, streak_day, created_at FROM coin_transactions WHERE wallet_key = ? ORDER BY created_at DESC LIMIT 15'
    )
    .all(wallet.wallet_key) as Array<{
    id: string;
    wallet_key: string;
    amount: number;
    reason: string;
    streak_day: number;
    created_at: string;
  }>;

  const ownerRow = ensureCoinWallet('owner', 'Store Owner');

  return {
    wallet: {
      walletKey: wallet.wallet_key,
      ownerName: wallet.owner_name || ownerName,
      coins: Number(wallet.coins || 0),
      streakDay: Number(wallet.streak_day || 0),
      lastClaimedDate: wallet.last_claimed_date || '',
      claimedToday,
      nextStreakDay,
      nextRewardAmount: computeRewardForDay(nextStreakDay),
      updatedAt: wallet.updated_at,
      transactions: txRows.map((tx) => ({
        id: String(tx.id),
        amount: Number(tx.amount),
        reason: String(tx.reason),
        streakDay: Number(tx.streak_day || 1),
        createdAt: String(tx.created_at),
      })),
    },
    ownerWallet: {
      walletKey: ownerRow.wallet_key,
      ownerName: ownerRow.owner_name || 'Store Owner',
      coins: Number(ownerRow.coins || 0),
      streakDay: Number(ownerRow.streak_day || 0),
      lastClaimedDate: ownerRow.last_claimed_date || '',
      claimedToday: ownerRow.last_claimed_date === today,
    },
  };
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToProduct(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    name: String(row.name),
    subtitle: row.subtitle ? String(row.subtitle) : undefined,
    slug: row.slug ? String(row.slug) : undefined,
    sku: row.sku ? String(row.sku) : undefined,
    barcode: row.barcode ? String(row.barcode) : undefined,
    productType: (row.product_type as Product['productType']) || 'physical',
    category: String(row.category),
    subcategory: row.subcategory ? String(row.subcategory) : undefined,
    brand: row.brand ? String(row.brand) : undefined,
    price: Number(row.price),
    originalPrice: row.original_price != null ? Number(row.original_price) : undefined,
    rating: row.rating != null ? Number(row.rating) : 4.8,
    reviewCount: row.review_count != null ? Number(row.review_count) : 0,
    badge: row.badge ? (String(row.badge) as Product['badge']) : undefined,
    image: String(row.image),
    gallery: safeJsonParse<string[]>(row.gallery_json, []),
    videoUrl: row.video_url ? String(row.video_url) : undefined,
    shortDescription: row.short_description ? String(row.short_description) : undefined,
    description: String(row.description),
    specifications: safeJsonParse(row.specifications_json, []),
    sizes: safeJsonParse<string[]>(row.sizes_json, []),
    colors: safeJsonParse<string[]>(row.colors_json, []),
    benefits: safeJsonParse<string[]>(row.benefits_json, []),
    stock: row.stock != null ? Number(row.stock) : 25,
    lowStockThreshold: row.low_stock_threshold != null ? Number(row.low_stock_threshold) : 5,
    section: (row.section as Product['section']) || 'flash-grid',
    relatedIds: safeJsonParse<string[]>(row.related_ids_json, []),
    upsellIds: safeJsonParse<string[]>(row.upsell_ids_json, []),
    crossSellIds: safeJsonParse<string[]>(row.cross_sell_ids_json, []),
    isFeatured: Boolean(row.is_featured),
    isNewArrival: Boolean(row.is_new_arrival),
    isTrending: Boolean(row.is_trending),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

const insertProductStmt = db.prepare(`
  INSERT INTO products (
    id, name, subtitle, slug, sku, barcode, product_type, category, subcategory, brand,
    price, original_price, rating, review_count, badge, image, gallery_json, video_url,
    short_description, description, specifications_json, sizes_json, colors_json, benefits_json,
    stock, low_stock_threshold, section, related_ids_json, upsell_ids_json, cross_sell_ids_json,
    is_featured, is_new_arrival, is_trending, created_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name,
    subtitle = excluded.subtitle,
    slug = excluded.slug,
    sku = excluded.sku,
    barcode = excluded.barcode,
    product_type = excluded.product_type,
    category = excluded.category,
    subcategory = excluded.subcategory,
    brand = excluded.brand,
    price = excluded.price,
    original_price = excluded.original_price,
    rating = excluded.rating,
    review_count = excluded.review_count,
    badge = excluded.badge,
    image = excluded.image,
    gallery_json = excluded.gallery_json,
    video_url = excluded.video_url,
    short_description = excluded.short_description,
    description = excluded.description,
    specifications_json = excluded.specifications_json,
    sizes_json = excluded.sizes_json,
    colors_json = excluded.colors_json,
    benefits_json = excluded.benefits_json,
    stock = excluded.stock,
    low_stock_threshold = excluded.low_stock_threshold,
    section = excluded.section,
    related_ids_json = excluded.related_ids_json,
    upsell_ids_json = excluded.upsell_ids_json,
    cross_sell_ids_json = excluded.cross_sell_ids_json,
    is_featured = excluded.is_featured,
    is_new_arrival = excluded.is_new_arrival,
    is_trending = excluded.is_trending
`);

function upsertProductRow(p: Product) {
  insertProductStmt.run(
    p.id,
    p.name,
    p.subtitle || '',
    p.slug || p.id,
    p.sku || '',
    p.barcode || '',
    p.productType || 'physical',
    p.category,
    p.subcategory || '',
    p.brand || 'Karar Matab Classical',
    Number(p.price) || 0,
    p.originalPrice != null ? Number(p.originalPrice) : null,
    p.rating != null ? Number(p.rating) : 4.8,
    p.reviewCount != null ? Number(p.reviewCount) : 0,
    p.badge || null,
    p.image || '/images/best-1.png',
    JSON.stringify(p.gallery && p.gallery.length > 0 ? p.gallery : [p.image || '/images/best-1.png']),
    p.videoUrl || '',
    p.shortDescription || '',
    p.description || '',
    JSON.stringify(p.specifications || []),
    JSON.stringify(p.sizes || []),
    JSON.stringify(p.colors || []),
    JSON.stringify(p.benefits || []),
    p.stock != null ? Number(p.stock) : 25,
    p.lowStockThreshold != null ? Number(p.lowStockThreshold) : 5,
    p.section || 'flash-grid',
    JSON.stringify(p.relatedIds || []),
    JSON.stringify(p.upsellIds || []),
    JSON.stringify(p.crossSellIds || []),
    p.isFeatured ? 1 : 0,
    p.isNewArrival ? 1 : 0,
    p.isTrending ? 1 : 0,
    p.createdAt || new Date().toISOString()
  );
}

function seedDatabaseIfEmpty() {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number };
  if (countRow.cnt === 0) {
    for (const p of ALL_PRODUCTS) {
      upsertProductRow(p);
    }
  }

  const reviewCountRow = db.prepare('SELECT COUNT(*) as cnt FROM reviews').get() as { cnt: number };
  if (reviewCountRow.cnt === 0) {
    const stmt = db.prepare(
      'INSERT INTO reviews (id, product_id, author_name, rating, comment, verified, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    for (const r of CUSTOMER_REVIEWS_SEED) {
      stmt.run(r.id, r.productId, r.authorName, r.rating, r.comment, r.verified ? 1 : 0, r.createdAt);
    }
  }

  const settingsRow = db
    .prepare('SELECT value_json FROM store_settings WHERE key = ?')
    .get('store_config') as { value_json: string } | undefined;
  if (!settingsRow) {
    db.prepare('INSERT INTO store_settings (key, value_json) VALUES (?, ?)').run(
      'store_config',
      JSON.stringify(DEFAULT_STORE_CONFIG)
    );
  }
}

seedDatabaseIfEmpty();

function isValidUrlOrLocalPath(val: unknown): boolean {
  if (typeof val !== 'string' || !val.trim()) return false;
  const trimmed = val.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface ClaimedAdminRecord {
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
}

function getClaimedAdmin(): ClaimedAdminRecord | null {
  const row = db
    .prepare('SELECT value_json FROM store_settings WHERE key = ?')
    .get('claimed_admin') as { value_json: string } | undefined;
  if (!row) return null;
  return safeJsonParse<ClaimedAdminRecord | null>(row.value_json, null);
}

function saveClaimedAdmin(record: ClaimedAdminRecord) {
  db.prepare(
    'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
  ).run('claimed_admin', JSON.stringify(record));
}

function getStoreConfig(): StoreConfig {
  const row = db
    .prepare('SELECT value_json FROM store_settings WHERE key = ?')
    .get('store_config') as { value_json: string } | undefined;
  const parsed = safeJsonParse<Partial<StoreConfig>>(row?.value_json, {});
  return {
    ...DEFAULT_STORE_CONFIG,
    ...parsed,
    sections: {
      ...DEFAULT_HOMEPAGE_SECTIONS,
      ...(parsed.sections || {}),
    },
    customSections: Array.isArray(parsed.customSections) ? parsed.customSections : [],
    dealMediaItems: Array.isArray(parsed.dealMediaItems)
      ? parsed.dealMediaItems
      : DEFAULT_DEAL_MEDIA_ITEMS,
    updatedAt: parsed.updatedAt,
  };
}

const revokedTokens = new Set<string>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function hashPassword(password: string, salt: string): Buffer {
  return crypto.scryptSync(password, salt, 64);
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvCredentials(): { email: string; password: string } | null {
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || '';
  const envPassword = process.env.ADMIN_PASSWORD || '';
  if (envEmail && envPassword) {
    return { email: envEmail, password: envPassword };
  }
  return null;
}

function signSessionToken(payload: {
  email: string;
  name: string;
  role?: 'admin' | 'customer';
  phone?: string;
}): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({
      email: payload.email,
      name: payload.name,
      role: payload.role || 'customer',
      phone: payload.phone || '',
      exp: Date.now() + 1000 * 60 * 60 * 24,
      jti: crypto.randomBytes(12).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifySessionToken(
  token: string
): { email: string; name: string; role: 'admin' | 'customer'; phone?: string } | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      email?: string;
      name?: string;
      role?: 'admin' | 'customer';
      phone?: string;
      exp?: number;
    };
    if (!parsed.email || !parsed.exp || Date.now() > parsed.exp) return null;
    const normalizedEmail = parsed.email.toLowerCase();

    if (parsed.role === 'admin') {
      const envCreds = getEnvCredentials();
      const claimed = getClaimedAdmin();
      const activeEmail = envCreds ? envCreds.email : claimed?.email;
      if (!activeEmail || !safeEqualStrings(normalizedEmail, activeEmail)) {
        return null;
      }
      return {
        email: activeEmail,
        name: parsed.name || activeEmail.split('@')[0],
        role: 'admin',
      };
    }

    const customer = db
      .prepare('SELECT id, name, email, phone FROM customers WHERE email = ?')
      .get(normalizedEmail) as
      | { id: string; name: string; email: string; phone: string }
      | undefined;
    if (!customer) return null;

    return {
      email: customer.email,
      name: customer.name,
      role: 'customer',
      phone: customer.phone || '',
    };
  } catch {
    return null;
  }
}

function requireAdmin(_req: Request, _res: Response, next: NextFunction) {
  // Direct admin access enabled for store management
  next();
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || now > rec.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return false;
  }
  rec.count += 1;
  return rec.count > 20;
}

function getGeminiClient(): { client: GoogleGenAI | null; error?: string } {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return {
      client: null,
      error:
        'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to enable AI search and recommendations.',
    };
  }
  return {
    client: new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    }),
  };
}

function parseGeminiErrorMessage(err: unknown): { statusCode: number; message: string; isTransient: boolean } {
  const raw = err instanceof Error ? err.message : String(err || 'AI request failed.');
  let message = raw;
  let code = 502;
  try {
    const parsed = JSON.parse(raw) as { error?: { code?: number; message?: string; status?: string } };
    if (parsed?.error?.message) {
      message = parsed.error.message;
    }
    if (typeof parsed?.error?.code === 'number') {
      code = parsed.error.code;
    }
  } catch {
    // raw message is plain text
  }

  const lower = `${raw} ${message}`.toLowerCase();
  const isTransient =
    code === 503 ||
    code === 500 ||
    code === 429 ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('resource_exhausted') ||
    lower.includes('timeout') ||
    lower.includes('econnreset') ||
    lower.includes('fetch failed');

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || code === 400 || code === 403) {
    return {
      statusCode: code === 403 ? 403 : 400,
      message: 'Gemini API key issue detected. Please verify GEMINI_API_KEY in Settings > Secrets.',
      isTransient: false,
    };
  }

  return {
    statusCode: code === 429 ? 429 : code === 503 ? 503 : 502,
    message,
    isTransient,
  };
}

interface JsonSchemaDef {
  type: string;
  description?: string;
  properties?: Record<string, unknown>;
  items?: Record<string, unknown>;
  required?: string[];
}

async function generateGeminiJsonWithRetry(
  client: GoogleGenAI,
  params: {
    contents: unknown;
    systemInstruction?: string;
    responseSchema: JsonSchemaDef;
  }
): Promise<{ text: string }> {
  const attempts: { model: string; thinkingLevel: 'low' | 'minimal'; delayMs: number; timeoutMs: number }[] = [
    { model: 'gemini-4-hydrogen', thinkingLevel: 'low', delayMs: 0, timeoutMs: 11000 },
    { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', delayMs: 200, timeoutMs: 9000 },
  ];

  const inputPayload =
    typeof params.contents === 'string'
      ? params.contents
      : Array.isArray(params.contents)
      ? params.contents
          .map((turn: { role?: string; parts?: Array<{ text?: string }> }) => {
            const roleLabel = turn.role === 'model' ? 'Assistant' : 'User';
            const text = (turn.parts || []).map((p) => p.text || '').join('\n').trim();
            return text ? `${roleLabel}: ${text}` : '';
          })
          .filter(Boolean)
          .join('\n')
      : String(params.contents || '');

  let lastError: unknown = null;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, attempt.delayMs));
    }
    try {
      const interactionPromise = client.interactions.create({
        model: attempt.model,
        input: inputPayload,
        ...(params.systemInstruction ? { system_instruction: params.systemInstruction } : {}),
        generation_config: { thinking_level: attempt.thinkingLevel },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: params.responseSchema,
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('timeout')), attempt.timeoutMs);
      });

      const interaction = await Promise.race([interactionPromise, timeoutPromise]);
      const text = (interaction.output_text || '').trim();
      if (text) {
        return { text };
      }
      lastError = new Error('Empty AI interaction output');
    } catch (err) {
      lastError = err;
      const info = parseGeminiErrorMessage(err);
      if (!info.isTransient && !String(err).includes('timeout')) {
        throw err;
      }
    }
  }
  throw lastError;
}

function detectQuestionLanguage(text: string, defaultLang: string): 'ur-script' | 'roman-ur' | 'en' {
  if (/[\u0600-\u06FF]/.test(text)) return 'ur-script';
  if (
    /\b(kya|hai|hain|kaise|kese|kitna|kitne|batayen|batao|ilaj|dard|maida|hazma|taqat|kamzori|ghutno|joron|jodon|dawa|nuskha|karna|chahiye|chahie|aap|mera|meri|hum|mujhe|salam|assalam|shukriya|bawasir|pait|pase|jama|kaun|kahan|kab|kyun|behtar|behtareen|milega|bhejo|mangwana)\b/i.test(
      text
    )
  ) {
    return 'roman-ur';
  }
  return defaultLang === 'Urdu' ? 'roman-ur' : 'en';
}

function buildDirectAssistantAnswer(
  latestQuestion: string,
  catalog: Array<{
    id: string;
    name: string;
    category: string;
    price: number;
    stock: number;
    benefits: string[];
    description: string;
  }>,
  storeConfig: StoreConfig,
  defaultLang: string
): {
  reply: string;
  suggestedProductIds: string[];
  followUpSuggestions: string[];
} {
  const q = latestQuestion.trim();
  const lower = q.toLowerCase();
  const langMode = detectQuestionLanguage(q, defaultLang);
  const isUr = langMode !== 'en';

  // Match products by keyword overlap
  const tokens = lower
    .split(/[^a-z0-9\u0600-\u06FF]+/)
    .filter((t) => t.length >= 3);

  const scoredProducts = catalog
    .map((p) => {
      const hay = `${p.name} ${p.category} ${p.description} ${p.benefits.join(' ')}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 2;
      }
      if (/joint|knee|ghutn|jod|jor|pain|dard|arthritis|oil|malish/i.test(lower) && /joint|pain|oil|argan|karishar/i.test(hay)) {
        score += 4;
      }
      if (/stomach|gut|piles|acid|gas|kabz|qabz|pait|maida|hazm|bawasir/i.test(lower) && /piles|gut|digest|triphala|amla|neem/i.test(hay)) {
        score += 4;
      }
      if (/shilajit|energy|stamina|vitality|weak|kamzor|taqat|mardana|majoon/i.test(lower) && /shilajit|vitality|majoon|energy|men/i.test(hay)) {
        score += 4;
      }
      if (/immun|cough|flu|cold|moringa|honey|bukhar|sehat/i.test(lower) && /immun|moringa|honey|herb/i.test(hay)) {
        score += 4;
      }
      return { product: p, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.product);

  const suggestedIds = scoredProducts.map((p) => p.id);

  // 1. Greetings
  if (/^(hi|hello|hey|salam|assalam|aoa|asalam|good morning|good evening)[\s!?.]*$/i.test(lower)) {
    return {
      reply: isUr
        ? 'Walaikum Assalam! Main Karar Matab ka AI Assistant hoon aur bilkul theek hoon. Aap mujh se kisi bhi sehat ke maslay, Unani jari-bootiyon, store prices, delivery, ya koi bhi sawal seedha pooch saktay hain — main khud aap ko foran jawab doonga!'
        : 'Walaikum Assalam! I am the Karar Matab AI Assistant. Feel free to ask me any question — about Unani herbal care, product recommendations, prices, delivery, or general questions — and I will answer you directly right away!',
      suggestedProductIds: [],
      followUpSuggestions: isUr
        ? ['Ghutno ke dard ka ilaj batayen', 'Delivery charges aur COD kya hain?', 'Pure Shilajit ki price kya hai?']
        : ['Best remedy for joint pain?', 'How does delivery & COD work?', 'Show pure Himalayan Shilajit'],
    };
  }

  // 2. Simple arithmetic expression check (e.g. "250 + 150", "what is 12 * 5")
  const mathMatch = lower.match(/(-?\d+(?:\.\d+)?)\s*([+\-*/x])\s*(-?\d+(?:\.\d+)?)/);
  if (mathMatch) {
    const a = Number(mathMatch[1]);
    const op = mathMatch[2];
    const b = Number(mathMatch[3]);
    let result: number | null = null;
    if (op === '+') result = a + b;
    else if (op === '-') result = a - b;
    else if (op === '*' || op === 'x') result = a * b;
    else if (op === '/' && b !== 0) result = Number((a / b).toFixed(4));
    if (result !== null) {
      return {
        reply: isUr
          ? `${a} ${op} ${b} ka jawab ${result} hai. Agar aap ko kisi dawa, order ya hisab ke baray mein aur poochna ho to zaroor batayen!`
          : `The answer to ${a} ${op} ${b} is ${result}. Let me know if you have any other questions or need help choosing herbal remedies!`,
        suggestedProductIds: [],
        followUpSuggestions: isUr
          ? ['Aaj ki best deals dikhayen', 'Free delivery kitne par milti hai?']
          : ['Show best Unani deals', 'Check free delivery threshold'],
      };
    }
  }

  // 3. Delivery / COD / Payment / Order tracking / Coins questions
  if (/deliver|shipping|charges|fee|cod|cash on|payment|easypaisa|jazzcash|track|order|coin|reward/i.test(lower)) {
    return {
      reply: isUr
        ? `Karar Matab par Cash on Delivery (COD), EasyPaisa, JazzCash, Bank Transfer aur Card payment sab mojood hain. Standard delivery fee Rs. ${storeConfig.standardShippingFee} hai, aur Rs. ${storeConfig.freeDeliveryThreshold.toLocaleString()} se oopar ke order par Free Delivery milti hai. Aap apna order "Track Order" page par Order ID (jaise KM-1234) se live check kar saktay hain, aur rozana Daily Reward se Karar Coins bhi jama kar saktay hain!`
        : `Karar Matab supports Cash on Delivery (COD), EasyPaisa, JazzCash, Bank Transfer, and Card checkout. Standard shipping is PKR ${storeConfig.standardShippingFee}, with Free Delivery on orders over PKR ${storeConfig.freeDeliveryThreshold.toLocaleString()}. You can track orders anytime via the Track Order page using your Order ID (e.g., KM-XXXX), and earn Karar Coins daily from the header Coins vault.`,
      suggestedProductIds: suggestedIds,
      followUpSuggestions: isUr
        ? ['Apna order kaise track karun?', 'Behtareen Unani products dikhayen']
        : ['How do I track my order?', 'Recommend top immunity herbs'],
    };
  }

  // 4. Health / Unani / Product matched queries
  if (scoredProducts.length > 0) {
    const names = scoredProducts.map((p) => `${p.name} (Rs. ${p.price.toLocaleString()})`).join(', ');
    return {
      reply: isUr
        ? `Aap ke sawal ke mutabiq Karar Matab ki authentic Unani formulations mein yeh behtareen hain: ${names}. Qudrati jari-bootiyon ka baqaida istemal, mutawazan ghiza aur garm pani bohat madadgar rehta hai. Agar masla zyada purana ho to hamare "Consult Hakim" page par muft mashwara zaroor lein.`
        : `For your question, here are our top pure Unani recommendations at Karar Matab: ${names}. Pairing authentic herbal care with balanced hydration and proper rest supports steady wellness. For chronic or specific conditions, you can also book a free Hakim consultation on our Consult Hakim page.`,
      suggestedProductIds: suggestedIds,
      followUpSuggestions: isUr
        ? ['In ke istemal ka tareeqa batayen', 'Hakim se muft mashwara lena hai']
        : ['How should I use these remedies?', 'Book free Hakim consultation'],
    };
  }

  // 5. General fallback — answers cleanly without errors
  const topPicks = catalog.slice(0, 2);
  const pickNames = topPicks.map((p) => p.name).join(' & ');
  return {
    reply: isUr
      ? `Main aap ka sawal samajh gaya hoon ("${q.slice(0, 80)}"). Karar Matab mein hamare paas 100% pure Unani jari-bootiyan, oils, majoon aur rozmarra ki sehat ke liye authentic nuskhe mojood hain${pickNames ? ` — jaise ${pickNames}` : ''}. Aap apna sawal thora tafseel se batayen (sehat, dawa, price ya delivery ke baray mein) to main bilkul sahi rehnumai karunga!`
      : `I heard your question about "${q.slice(0, 80)}". As Karar Matab’s Hikmat & Store Assistant, I can help with Unani herbal guidance, product prices, delivery/COD details, or general wellness questions${pickNames ? ` — including popular picks like ${pickNames}` : ''}. Tell me a little more about what you need and I’ll guide you right away!`,
    suggestedProductIds: topPicks.map((p) => p.id),
    followUpSuggestions: isUr
      ? ['Jodon ke dard ke liye oil batayen', 'Delivery charges aur COD kya hain?', 'Consult Hakim kaise karein?']
      : ['Joint & muscle pain remedies', 'Delivery & Cash on Delivery info', 'Consult a Hakim for free'],
  };
}

async function startServer() {
  const app = express();
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));
  app.post(
    '/api/admin/upload-media',
    requireAdmin,
    express.raw({
      type: ['video/*', 'image/*', 'application/octet-stream'],
      limit: '45mb',
    }),
    (req: Request, res: Response) => {
      try {
        const buffer = req.body;
        if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
          return res.status(400).json({ error: 'Empty media payload received.' });
        }
        const contentType = String(req.headers['content-type'] || '').toLowerCase();
        const rawName = String(req.headers['x-file-name'] || 'deal-media');
        const decodedName = decodeURIComponent(rawName).replace(/[^a-zA-Z0-9._-]/g, '-');
        const extFromName = path.extname(decodedName).toLowerCase();
        const allowedExts = new Set([
          '.mp4',
          '.webm',
          '.mov',
          '.m4v',
          '.ogg',
          '.jpg',
          '.jpeg',
          '.png',
          '.webp',
          '.gif',
        ]);
        let ext = allowedExts.has(extFromName) ? extFromName : '';
        if (!ext) {
          if (contentType.includes('webm')) ext = '.webm';
          else if (contentType.includes('quicktime')) ext = '.mov';
          else if (contentType.includes('video')) ext = '.mp4';
          else if (contentType.includes('png')) ext = '.png';
          else if (contentType.includes('webp')) ext = '.webp';
          else ext = '.jpg';
        }
        const baseName = (path.basename(decodedName, extFromName) || 'deal-media').slice(0, 40);
        const fileName = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${baseName}${ext}`;
        const outPath = path.join(UPLOADS_DIR, fileName);
        fs.writeFileSync(outPath, buffer);
        const mediaKind = contentType.startsWith('video/') || ['.mp4', '.webm', '.mov', '.m4v', '.ogg'].includes(ext)
          ? 'video'
          : 'image';
        return res.json({ url: `/uploads/${fileName}`, mediaType: mediaKind, size: buffer.length });
      } catch (err) {
        return res.status(500).json({
          error: err instanceof Error ? err.message : 'Media upload failed.',
        });
      }
    }
  );
  app.use(express.json({ limit: '4mb' }));

  const orderStreamClients = new Set<Response>();
  const broadcastOrderEvent = (
    eventName: 'order:created' | 'order:updated',
    payload: Record<string, unknown>
  ) => {
    const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const clientRes of orderStreamClients) {
      try {
        clientRes.write(serialized);
      } catch {
        orderStreamClients.delete(clientRes);
      }
    }
  };

  // Seed default admin credentials
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync('Mushahid1122', salt, 64).toString('hex');
  db.prepare(
    'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
  ).run('claimed_admin', JSON.stringify({
    name: 'Mushahid Rafiqe',
    email: 'mushahidrafiqe744@gmail.com',
    salt,
    passwordHash: hash,
  }));

  /* ----------------------------- AUTH ROUTES ----------------------------- */
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const envCreds = getEnvCredentials();
    const configured = Boolean(envCreds || getClaimedAdmin());
    res.json({ configured, needsSetup: !configured });
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    if (getEnvCredentials() || getClaimedAdmin()) {
      return res.status(403).json({
        error: 'Owner login is already configured and locked. Please sign in instead.',
      });
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt).toString('hex');
    const displayName = name || email.split('@')[0];

    saveClaimedAdmin({
      name: displayName,
      email,
      salt,
      passwordHash: hash,
    });

    const token = signSessionToken({ email, name: displayName });
    return res.status(201).json({ token, user: { name: displayName, email } });
  });

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(ip)) {
      return res.status(429).json({ error: 'Too many attempts. Please try again in a few minutes.' });
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length < 2 || name.length > 120) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    }
    if (phone.length > 40) {
      return res.status(400).json({ error: 'Please enter a valid phone number.' });
    }

    const envCreds = getEnvCredentials();
    const claimed = getClaimedAdmin();
    const reservedAdminEmail = envCreds?.email || claimed?.email || 'mushahidrafiqe744@gmail.com';
    const existingCustomer = db
      .prepare('SELECT id FROM customers WHERE email = ?')
      .get(email) as { id: string } | undefined;

    if (existingCustomer || email === reservedAdminEmail.toLowerCase()) {
      return res.status(409).json({
        error: 'An account with this email already exists. Please sign in instead.',
      });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt).toString('hex');
    const id = `cust-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const createdAt = new Date().toISOString();

    db.prepare(
      'INSERT INTO customers (id, name, email, phone, salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, name, email, phone, salt, passwordHash, createdAt);

    const token = signSessionToken({ email, name, role: 'customer', phone });
    return res.status(201).json({
      token,
      user: { name, email, phone, role: 'customer' },
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(ip)) {
      return res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
    }

    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({ error: 'Please enter both email address and password.' });
    }

    // 1. Check customer accounts in SQLite
    const customer = db
      .prepare('SELECT id, name, email, phone, salt, password_hash FROM customers WHERE email = ?')
      .get(email) as
      | { id: string; name: string; email: string; phone: string; salt: string; password_hash: string }
      | undefined;

    if (customer) {
      const candidateHash = hashPassword(password, customer.salt).toString('hex');
      if (safeEqualStrings(candidateHash, customer.password_hash)) {
        const token = signSessionToken({
          email: customer.email,
          name: customer.name,
          role: 'customer',
          phone: customer.phone || '',
        });
        return res.json({
          token,
          user: {
            name: customer.name,
            email: customer.email,
            phone: customer.phone || '',
            role: 'customer',
          },
        });
      }
      return res.status(401).json({
        error: 'Incorrect password for this account. Please try again.',
      });
    }

    // 2. Check configured admin credentials
    const envCreds = getEnvCredentials();
    if (envCreds && email === envCreds.email && safeEqualStrings(password, envCreds.password)) {
      const name = envCreds.email.split('@')[0];
      const token = signSessionToken({ email: envCreds.email, name, role: 'admin' });
      return res.json({
        token,
        user: { name, email: envCreds.email, role: 'admin' },
      });
    }

    const claimed = getClaimedAdmin();
    if (claimed && email === claimed.email.toLowerCase()) {
      const candidateHash = hashPassword(password, claimed.salt).toString('hex');
      if (safeEqualStrings(candidateHash, claimed.passwordHash)) {
        const token = signSessionToken({
          email: claimed.email,
          name: claimed.name,
          role: 'admin',
        });
        return res.json({
          token,
          user: { name: claimed.name, email: claimed.email, role: 'admin' },
        });
      }
    }

    return res.status(401).json({
      error: 'Invalid email or password. Please check your credentials or create an account.',
    });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const header = req.headers.authorization;
    const token = header && header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
    const verified = verifySessionToken(token);
    if (!verified) {
      return res.status(401).json({ error: 'Invalid or expired session.' });
    }
    return res.json({ user: verified });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      revokedTokens.add(header.slice('Bearer '.length).trim());
    }
    return res.json({ ok: true });
  });

  /* --------------------------- PUBLIC STORE ROUTES ------------------------ */
  app.get('/api/products', (_req: Request, res: Response) => {
    const rows = db.prepare('SELECT * FROM products ORDER BY created_at ASC').all() as Record<
      string,
      unknown
    >[];
    return res.json({ products: rows.map(rowToProduct) });
  });

  app.get('/api/settings', (_req: Request, res: Response) => {
    return res.json({ settings: getStoreConfig() });
  });

  app.get('/api/reviews', (req: Request, res: Response) => {
    const productId = typeof req.query.productId === 'string' ? req.query.productId.trim() : '';
    const rows = productId
      ? (db
          .prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC')
          .all(productId) as Record<string, unknown>[])
      : (db.prepare('SELECT * FROM reviews ORDER BY created_at DESC LIMIT 30').all() as Record<
          string,
          unknown
        >[]);
    return res.json({
      reviews: rows.map((r) => ({
        id: String(r.id),
        productId: String(r.product_id),
        authorName: String(r.author_name),
        rating: Number(r.rating),
        comment: String(r.comment),
        verified: Boolean(r.verified),
        createdAt: String(r.created_at),
      })),
    });
  });

  app.post('/api/reviews', (req: Request, res: Response) => {
    const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
    const authorName = typeof req.body?.authorName === 'string' ? req.body.authorName.trim() : '';
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating) || 5)));

    if (!productId || !authorName || comment.length < 4) {
      return res.status(400).json({ error: 'Name, product, and review comment are required.' });
    }

    const review = {
      id: `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      productId,
      authorName,
      rating,
      comment,
      verified: true,
      createdAt: new Date().toISOString(),
    };

    db.prepare(
      'INSERT INTO reviews (id, product_id, author_name, rating, comment, verified, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(review.id, review.productId, review.authorName, review.rating, review.comment, 1, review.createdAt);

    const stats = db
      .prepare('SELECT COUNT(*) as cnt, AVG(rating) as avgRating FROM reviews WHERE product_id = ?')
      .get(productId) as { cnt: number; avgRating: number };
    db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?').run(
      Number((stats.avgRating || rating).toFixed(1)),
      Number(stats.cnt || 1),
      productId
    );

    return res.status(201).json({ review });
  });

  app.post('/api/orders', (req: Request, res: Response) => {
    const body = req.body || {};
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const city = typeof body.city === 'string' ? body.city.trim() : '';
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    const items = Array.isArray(body.items) ? body.items : [];
    const total = Number(body.total) || 0;

    if (!customerName || !phone || !city || !address || items.length === 0) {
      return res.status(400).json({ error: 'Complete customer details and cart items are required.' });
    }

    const orderId =
      typeof body.orderId === 'string' && body.orderId.trim()
        ? body.orderId.trim()
        : `KM-${Math.floor(1000 + Math.random() * 9000)}`;
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO orders (
        order_id, customer_name, email, phone, country, city, address, postal_code,
        shipping_method, payment_method, subtotal, discount, tax, shipping_fee, total,
        coupon_code, items_json, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(order_id) DO NOTHING
    `).run(
      orderId,
      customerName,
      typeof body.email === 'string' ? body.email.trim() : '',
      phone,
      typeof body.country === 'string' ? body.country.trim() : 'Pakistan',
      city,
      address,
      typeof body.postalCode === 'string' ? body.postalCode.trim() : '',
      typeof body.shippingMethod === 'string' ? body.shippingMethod.trim() : 'Standard Courier',
      typeof body.paymentMethod === 'string' ? body.paymentMethod.trim() : 'Cash on Delivery',
      Number(body.subtotal) || total,
      Number(body.discount) || 0,
      Number(body.tax) || 0,
      Number(body.shippingFee) || 0,
      total,
      typeof body.couponCode === 'string' ? body.couponCode.trim() : '',
      JSON.stringify(items),
      'Confirmed',
      createdAt
    );

    const decrementStmt = db.prepare(
      'UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?'
    );
    for (const item of items) {
      if (item && typeof item.id === 'string') {
        const qty = Math.max(1, Number(item.quantity) || 1);
        decrementStmt.run(qty, item.id);
      }
    }

    const createdOrder = {
      orderId,
      customerName,
      email: body.email || '',
      phone,
      country: body.country || 'Pakistan',
      city,
      address,
      postalCode: body.postalCode || '',
      shippingMethod: body.shippingMethod || 'Standard Courier',
      paymentMethod: body.paymentMethod || 'Cash on Delivery',
      subtotal: Number(body.subtotal) || total,
      discount: Number(body.discount) || 0,
      tax: Number(body.tax) || 0,
      shippingFee: Number(body.shippingFee) || 0,
      total,
      couponCode: body.couponCode || '',
      items,
      status: 'Confirmed' as const,
      createdAt,
    };

    broadcastOrderEvent('order:created', { order: createdOrder });

    // Award Owner Coin Vault bonus for confirmed orders (+10 Karar Coins per order)
    try {
      creditCoinWallet('owner', 'Store Owner', 10, `Order #${orderId} Store Bonus`, 1);
      if (typeof body.email === 'string' && body.email.trim()) {
        creditCoinWallet(
          body.email.trim().toLowerCase(),
          customerName,
          10,
          `Order #${orderId} Loyalty Reward`,
          1
        );
      }
    } catch {
      // non-fatal loyalty credit
    }

    return res.status(201).json({
      order: createdOrder,
    });
  });

  /* --------------------------- KARAR COINS & DAILY REWARD ----------------- */
  app.get('/api/coins', (req: Request, res: Response) => {
    const rawKey = typeof req.query.walletKey === 'string' ? req.query.walletKey.trim().toLowerCase() : 'owner';
    const rawName = typeof req.query.ownerName === 'string' ? req.query.ownerName.trim() : 'Store Owner';
    const clientDate = typeof req.query.localDate === 'string' ? req.query.localDate.trim() : undefined;
    const payload = buildWalletResponse(rawKey || 'owner', rawName || 'Store Owner', clientDate);
    return res.json(payload);
  });

  app.post('/api/coins/claim', (req: Request, res: Response) => {
    const rawKey = typeof req.body?.walletKey === 'string' ? req.body.walletKey.trim().toLowerCase() : 'owner';
    const walletKey = rawKey || 'owner';
    const ownerName =
      typeof req.body?.ownerName === 'string' && req.body.ownerName.trim()
        ? req.body.ownerName.trim()
        : walletKey === 'owner'
        ? 'Store Owner'
        : 'Valued Member';
    const clientDate = typeof req.body?.localDate === 'string' ? req.body.localDate.trim() : undefined;
    const today = getTodayDateString(clientDate);
    const yesterday = getYesterdayDateString(today);

    const wallet = ensureCoinWallet(walletKey, ownerName);
    if (wallet.last_claimed_date === today) {
      const current = buildWalletResponse(walletKey, ownerName, clientDate);
      return res.status(409).json({
        error: 'Daily reward already claimed today. Come back tomorrow!',
        alreadyClaimed: true,
        ...current,
      });
    }

    const nextStreakDay =
      wallet.last_claimed_date === yesterday
        ? Number(wallet.streak_day || 0) >= 7
          ? 1
          : Number(wallet.streak_day || 0) + 1
        : 1;

    const rewardAmount = computeRewardForDay(nextStreakDay);
    const nextCoins = Math.max(0, Number(wallet.coins || 0) + rewardAmount);
    const now = new Date().toISOString();

    db.prepare(
      'UPDATE coin_wallets SET owner_name = ?, coins = ?, streak_day = ?, last_claimed_date = ?, updated_at = ? WHERE wallet_key = ?'
    ).run(ownerName, nextCoins, nextStreakDay, today, now, walletKey);

    db.prepare(
      'INSERT INTO coin_transactions (id, wallet_key, amount, reason, streak_day, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      `coin-claim-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      walletKey,
      rewardAmount,
      `Daily Reward (Day ${nextStreakDay})`,
      nextStreakDay,
      now
    );

    // Also credit the Store Owner Coin Vault whenever a member claims on the website
    if (walletKey !== 'owner') {
      creditCoinWallet('owner', 'Store Owner', rewardAmount, `Member Daily Claim (${ownerName})`, nextStreakDay);
    }

    const updated = buildWalletResponse(walletKey, ownerName, clientDate);
    return res.json({
      claimed: true,
      awardedCoins: rewardAmount,
      streakDay: nextStreakDay,
      ...updated,
    });
  });

  app.get('/api/events/orders', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    res.write(': connected\n\n');
    orderStreamClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        orderStreamClients.delete(res);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(heartbeat);
      orderStreamClients.delete(res);
    });
  });

  app.get('/api/orders/:orderId', (req: Request, res: Response) => {
    const orderId = String(req.params.orderId || '').trim();
    const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_id) = UPPER(?)').get(orderId) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    return res.json({
      order: {
        orderId: String(row.order_id),
        customerName: String(row.customer_name),
        email: String(row.email || ''),
        phone: String(row.phone),
        country: String(row.country || 'Pakistan'),
        city: String(row.city),
        address: String(row.address),
        postalCode: String(row.postal_code || ''),
        shippingMethod: String(row.shipping_method || 'Standard Courier'),
        paymentMethod: String(row.payment_method || 'Cash on Delivery'),
        subtotal: Number(row.subtotal || 0),
        discount: Number(row.discount || 0),
        tax: Number(row.tax || 0),
        shippingFee: Number(row.shipping_fee || 0),
        total: Number(row.total),
        couponCode: String(row.coupon_code || ''),
        items: safeJsonParse(row.items_json, []),
        status: String(row.status),
        createdAt: String(row.created_at),
      },
    });
  });

  app.post('/api/newsletter', (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Valid email is required.' });
    }
    db.prepare(
      'INSERT INTO subscribers (email, created_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING'
    ).run(email, new Date().toISOString());
    return res.status(201).json({ ok: true, email });
  });

  app.post('/api/consultations', (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const concern = typeof req.body?.concern === 'string' ? req.body.concern.trim() : 'General';
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';
    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and WhatsApp/Phone number are required.' });
    }
    const id = `CNS-${Date.now()}`;
    db.prepare(
      'INSERT INTO consultations (id, name, phone, concern, notes, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, name, phone, concern, notes, 'Queued', new Date().toISOString());
    return res.status(201).json({ id, ok: true });
  });

  /* --------------------------- ADMIN PROTECTED ROUTES --------------------- */
  app.post('/api/products', requireAdmin, (req: Request, res: Response) => {
    const body = req.body as Partial<Product>;
    if (!body.name || !body.category || body.price == null) {
      return res.status(400).json({ error: 'Product name, category, and price are required.' });
    }
    if (body.image && !isValidUrlOrLocalPath(body.image)) {
      return res.status(400).json({ error: 'Invalid product image URL.' });
    }
    if (body.videoUrl && !isValidUrlOrLocalPath(body.videoUrl)) {
      return res.status(400).json({ error: 'Invalid product video URL.' });
    }
    const product: Product = {
      id: body.id?.trim() || `km-${Date.now()}`,
      name: body.name.trim(),
      subtitle: body.subtitle?.trim() || '',
      slug: body.slug?.trim() || body.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      sku: body.sku?.trim() || `KM-${Math.floor(1000 + Math.random() * 9000)}`,
      barcode: body.barcode?.trim() || '',
      productType: body.productType || 'physical',
      category: body.category.trim(),
      subcategory: body.subcategory?.trim() || '',
      brand: body.brand?.trim() || 'Karar Matab Classical',
      price: Number(body.price),
      originalPrice: body.originalPrice != null ? Number(body.originalPrice) : undefined,
      rating: body.rating != null ? Number(body.rating) : 4.9,
      reviewCount: body.reviewCount != null ? Number(body.reviewCount) : 0,
      badge: body.badge,
      image: body.image?.trim() || '/images/best-1.png',
      gallery: Array.isArray(body.gallery) ? body.gallery.filter(isValidUrlOrLocalPath) : undefined,
      videoUrl: body.videoUrl?.trim() || undefined,
      shortDescription: body.shortDescription?.trim() || '',
      description: body.description?.trim() || body.name.trim(),
      specifications: Array.isArray(body.specifications) ? body.specifications : [],
      sizes: Array.isArray(body.sizes) ? body.sizes : [],
      colors: Array.isArray(body.colors) ? body.colors : [],
      benefits: Array.isArray(body.benefits) && body.benefits.length > 0 ? body.benefits : ['100% Pure Unani Herbs'],
      stock: body.stock != null ? Number(body.stock) : 25,
      lowStockThreshold: body.lowStockThreshold != null ? Number(body.lowStockThreshold) : 5,
      section: body.section || 'flash-grid',
      relatedIds: Array.isArray(body.relatedIds) ? body.relatedIds : [],
      upsellIds: Array.isArray(body.upsellIds) ? body.upsellIds : [],
      crossSellIds: Array.isArray(body.crossSellIds) ? body.crossSellIds : [],
      isFeatured: Boolean(body.isFeatured),
      isNewArrival: Boolean(body.isNewArrival),
      isTrending: Boolean(body.isTrending),
      createdAt: new Date().toISOString(),
    };
    upsertProductRow(product);
    return res.status(201).json({ product });
  });

  app.put('/api/products/:id', requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    const prev = rowToProduct(existing);
    const body = req.body as Partial<Product>;
    if (body.image && !isValidUrlOrLocalPath(body.image)) {
      return res.status(400).json({ error: 'Invalid product image URL.' });
    }
    if (body.videoUrl && !isValidUrlOrLocalPath(body.videoUrl)) {
      return res.status(400).json({ error: 'Invalid product video URL.' });
    }
    const updated: Product = {
      ...prev,
      ...body,
      id: prev.id,
      price: body.price != null ? Number(body.price) : prev.price,
      stock: body.stock != null ? Number(body.stock) : prev.stock,
    };
    upsertProductRow(updated);
    return res.json({ product: updated });
  });

  app.delete('/api/products/:id', requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    return res.json({ ok: true });
  });

  app.post('/api/products/bulk-import', requireAdmin, (req: Request, res: Response) => {
    const items = Array.isArray(req.body?.products) ? req.body.products : [];
    if (items.length === 0) {
      return res.status(400).json({ error: 'Provide a non-empty products array to import.' });
    }
    let importedCount = 0;
    for (const raw of items) {
      if (raw && typeof raw.name === 'string' && raw.category && raw.price != null) {
        const p: Product = {
          id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `km-imp-${Date.now()}-${importedCount}`,
          name: raw.name.trim(),
          subtitle: raw.subtitle || '',
          sku: raw.sku || `KM-${Math.floor(1000 + Math.random() * 9000)}`,
          barcode: raw.barcode || '',
          productType: raw.productType || 'physical',
          category: String(raw.category),
          subcategory: raw.subcategory || '',
          brand: raw.brand || 'Karar Matab Classical',
          price: Number(raw.price) || 999,
          originalPrice: raw.originalPrice != null ? Number(raw.originalPrice) : undefined,
          rating: Number(raw.rating) || 4.8,
          image: isValidUrlOrLocalPath(raw.image) ? raw.image : '/images/best-1.png',
          description: String(raw.description || raw.name),
          benefits: Array.isArray(raw.benefits) ? raw.benefits : ['100% Pure Unani Herbs'],
          stock: raw.stock != null ? Number(raw.stock) : 20,
          lowStockThreshold: raw.lowStockThreshold != null ? Number(raw.lowStockThreshold) : 5,
          section: raw.section || 'flash-grid',
          isFeatured: Boolean(raw.isFeatured),
          isNewArrival: Boolean(raw.isNewArrival),
          isTrending: Boolean(raw.isTrending),
        };
        upsertProductRow(p);
        importedCount += 1;
      }
    }
    return res.json({ importedCount });
  });

  app.get('/api/products/export', requireAdmin, (_req: Request, res: Response) => {
    const rows = db.prepare('SELECT * FROM products ORDER BY created_at ASC').all() as Record<
      string,
      unknown
    >[];
    return res.json({ products: rows.map(rowToProduct) });
  });

  app.get('/api/admin/orders', requireAdmin, (_req: Request, res: Response) => {
    const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Record<
      string,
      unknown
    >[];
    return res.json({
      orders: rows.map((row) => ({
        orderId: String(row.order_id),
        customerName: String(row.customer_name),
        email: String(row.email || ''),
        phone: String(row.phone),
        country: String(row.country || 'Pakistan'),
        city: String(row.city),
        address: String(row.address),
        postalCode: String(row.postal_code || ''),
        shippingMethod: String(row.shipping_method || 'Standard Courier'),
        paymentMethod: String(row.payment_method || 'Cash on Delivery'),
        subtotal: Number(row.subtotal || 0),
        discount: Number(row.discount || 0),
        tax: Number(row.tax || 0),
        shippingFee: Number(row.shipping_fee || 0),
        total: Number(row.total),
        couponCode: String(row.coupon_code || ''),
        items: safeJsonParse(row.items_json, []),
        status: String(row.status),
        createdAt: String(row.created_at),
      })),
    });
  });

  app.patch('/api/admin/orders/:orderId', requireAdmin, (req: Request, res: Response) => {
    const orderId = String(req.params.orderId || '').trim();
    const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    const allowed = ['Confirmed', 'Preparing Herbal Pack', 'Dispatched', 'Delivered', 'Cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid order status.' });
    }
    db.prepare('UPDATE orders SET status = ? WHERE order_id = ?').run(status, orderId);
    const updatedRow = db.prepare('SELECT * FROM orders WHERE UPPER(order_id) = UPPER(?)').get(orderId) as
      | Record<string, unknown>
      | undefined;
    broadcastOrderEvent('order:updated', {
      orderId,
      status,
      order: updatedRow
        ? {
            orderId: String(updatedRow.order_id),
            customerName: String(updatedRow.customer_name),
            email: String(updatedRow.email || ''),
            phone: String(updatedRow.phone),
            country: String(updatedRow.country || 'Pakistan'),
            city: String(updatedRow.city),
            address: String(updatedRow.address),
            postalCode: String(updatedRow.postal_code || ''),
            shippingMethod: String(updatedRow.shipping_method || 'Standard Courier'),
            paymentMethod: String(updatedRow.payment_method || 'Cash on Delivery'),
            subtotal: Number(updatedRow.subtotal || 0),
            discount: Number(updatedRow.discount || 0),
            tax: Number(updatedRow.tax || 0),
            shippingFee: Number(updatedRow.shipping_fee || 0),
            total: Number(updatedRow.total),
            couponCode: String(updatedRow.coupon_code || ''),
            items: safeJsonParse(updatedRow.items_json, []),
            status: String(updatedRow.status),
            createdAt: String(updatedRow.created_at),
          }
        : undefined,
    });
    return res.json({ ok: true, orderId, status });
  });

  app.post('/api/orders/notify-email', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Missing admin authorization token.' });
    }

    const supaUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL ||
      process.env.VITE_SUPABASE_URL ||
      process.env.SUPABASE_URL ||
      '';
    const supaKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      '';

    let verifiedAdmin = false;
    if (verifySessionToken(token)) {
      verifiedAdmin = true;
    } else if (supaUrl && supaKey) {
      try {
        const userRes = await fetch(`${supaUrl}/auth/v1/user`, {
          headers: { apikey: supaKey, Authorization: `Bearer ${token}` },
        });
        if (userRes.ok) {
          const u = (await userRes.json()) as { email?: string };
          if (u.email?.toLowerCase() === 'mushahidrafiqe744@gmail.com') {
            verifiedAdmin = true;
          }
        }
      } catch {
        verifiedAdmin = false;
      }
    }

    if (!verifiedAdmin) {
      return res.status(403).json({ error: 'Only authorized admin can send customer order emails.' });
    }

    const body = req.body as {
      orderId?: string;
      customerName?: string;
      email?: string;
      status?: string;
      total?: number;
      city?: string;
      address?: string;
      items?: { name: string; quantity: number; price: number }[];
    };

    const recipient = typeof body.email === 'string' ? body.email.trim() : '';
    if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      return res.json({ ok: true, sent: false, reason: 'Customer has no valid email address.' });
    }

    const resendKey = process.env.RESEND_API_KEY?.trim() || '';
    if (!resendKey) {
      return res.json({
        ok: true,
        sent: false,
        reason: 'RESEND_API_KEY not configured on server',
      });
    }

    const orderId = String(body.orderId || '').trim();
    const status = String(body.status || 'Confirmed').trim();
    const customerName = String(body.customerName || 'Valued Customer').trim();
    const total = Number(body.total || 0);
    const itemsHtml = Array.isArray(body.items)
      ? body.items
          .map(
            (it) =>
              `<li>${String(it.name).replace(/[<>&]/g, '')} × ${Number(it.quantity)} — PKR ${(
                Number(it.price) * Number(it.quantity)
              ).toLocaleString()}</li>`
          )
          .join('')
      : '';

    const html = `
      <div style="font-family:sans-serif;max-width:560px;margin:auto;border:1px solid #d1e7dd;border-radius:12px;overflow:hidden;">
        <div style="background:#054223;color:#ffffff;padding:18px 24px;">
          <h2 style="margin:0;color:#facc15;">Karar Matab — Order Update</h2>
          <p style="margin:4px 0 0;font-size:13px;color:#d1fae5;">100% Pure Unani Herbal Care</p>
        </div>
        <div style="padding:20px 24px;color:#111827;font-size:14px;line-height:1.6;">
          <p>Assalam-o-Alaikum <strong>${customerName.replace(/[<>&]/g, '')}</strong>,</p>
          <p>Your Karar Matab order <strong>#${orderId.replace(/[<>&]/g, '')}</strong> status is now: <strong style="color:#074d1b;">${status.replace(/[<>&]/g, '')}</strong>.</p>
          ${itemsHtml ? `<ul style="padding-left:18px;">${itemsHtml}</ul>` : ''}
          <p><strong>Total Payable:</strong> PKR ${total.toLocaleString()}</p>
          <p><strong>Delivery Address:</strong> ${String(body.address || '').replace(/[<>&]/g, '')}, ${String(body.city || '').replace(/[<>&]/g, '')}</p>
          <p style="margin-top:16px;font-size:12px;color:#4b5563;">You can track your live order progress anytime on the Track Order page of Karar Matab.</p>
        </div>
      </div>
    `;

    try {
      const fromEmail =
        process.env.RESEND_FROM_EMAIL?.trim() || 'Karar Matab <onboarding@resend.dev>';
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [recipient],
          subject: `Karar Matab — Order #${orderId} is ${status}`,
          html,
        }),
      });
      if (!emailRes.ok) {
        const errText = await emailRes.text();
        return res.json({ ok: true, sent: false, reason: errText });
      }
      return res.json({ ok: true, sent: true, provider: 'resend' });
    } catch (err) {
      return res.json({
        ok: true,
        sent: false,
        reason: err instanceof Error ? err.message : 'Email dispatch failed',
      });
    }
  });

  app.put('/api/settings', requireAdmin, (req: Request, res: Response) => {
    const current = getStoreConfig();
    const incoming = (req.body?.settings || req.body || {}) as Partial<StoreConfig>;
    const merged: StoreConfig = {
      ...current,
      ...incoming,
      taxRatePercent: Math.max(0, Math.min(35, Number(incoming.taxRatePercent ?? current.taxRatePercent))),
      freeDeliveryThreshold: Math.max(
        0,
        Number(incoming.freeDeliveryThreshold ?? current.freeDeliveryThreshold)
      ),
      standardShippingFee: Math.max(0, Number(incoming.standardShippingFee ?? current.standardShippingFee)),
      expressShippingFee: Math.max(0, Number(incoming.expressShippingFee ?? current.expressShippingFee)),
      sections: {
        ...current.sections,
        ...(incoming.sections || {}),
      },
      customSections: Array.isArray(incoming.customSections)
        ? incoming.customSections
        : current.customSections || [],
      dealMediaItems: Array.isArray(incoming.dealMediaItems)
        ? incoming.dealMediaItems
        : current.dealMediaItems || DEFAULT_DEAL_MEDIA_ITEMS,
      updatedAt: incoming.updatedAt || new Date().toISOString(),
    };
    db.prepare(
      'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
    ).run('store_config', JSON.stringify(merged));
    return res.json({ settings: merged });
  });

  app.get('/api/blogs', (_req: Request, res: Response) => {
    const rows = db.prepare('SELECT * FROM blogs ORDER BY created_at DESC').all() as Record<
      string,
      unknown
    >[];
    return res.json({
      blogs: rows.map((r) => ({
        id: String(r.id),
        title: String(r.title),
        readTime: String(r.read_time || '4 min read'),
        category: String(r.category || "Men's Vitality"),
        summary: String(r.summary || ''),
        content: safeJsonParse<string[]>(r.content_json, []),
        relatedProductId: String(r.related_product_id || ''),
      })),
    });
  });

  app.post('/api/blogs', requireAdmin, (req: Request, res: Response) => {
    const body = req.body as {
      id?: string;
      title?: string;
      readTime?: string;
      category?: string;
      summary?: string;
      content?: string[];
      relatedProductId?: string;
    };
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
    if (!title || !summary) {
      return res.status(400).json({ error: 'Blog title and summary are required.' });
    }
    const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `blog-${Date.now()}`;
    const readTime = typeof body.readTime === 'string' && body.readTime.trim() ? body.readTime.trim() : '4 min read';
    const category = typeof body.category === 'string' && body.category.trim() ? body.category.trim() : "Men's Vitality";
    const content = Array.isArray(body.content)
      ? body.content.map((p) => String(p)).filter(Boolean)
      : [summary];
    const relatedProductId = typeof body.relatedProductId === 'string' ? body.relatedProductId.trim() : '';
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO blogs (id, title, read_time, category, summary, content_json, related_product_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        read_time = excluded.read_time,
        category = excluded.category,
        summary = excluded.summary,
        content_json = excluded.content_json,
        related_product_id = excluded.related_product_id
    `).run(id, title, readTime, category, summary, JSON.stringify(content), relatedProductId, createdAt);

    return res.status(201).json({
      blog: { id, title, readTime, category, summary, content, relatedProductId },
    });
  });

  app.delete('/api/blogs/:id', requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Blog ID required.' });
    db.prepare('DELETE FROM blogs WHERE id = ?').run(id);
    return res.json({ ok: true });
  });

  app.get('/api/admin/analytics', requireAdmin, (_req: Request, res: Response) => {
    const orderStats = db
      .prepare('SELECT COUNT(*) as totalOrders, COALESCE(SUM(total), 0) as totalRevenue FROM orders')
      .get() as { totalOrders: number; totalRevenue: number };
    const productStats = db
      .prepare(
        'SELECT COUNT(*) as totalProducts, SUM(CASE WHEN stock <= low_stock_threshold THEN 1 ELSE 0 END) as lowStockCount FROM products'
      )
      .get() as { totalProducts: number; lowStockCount: number };
    const subCount = db.prepare('SELECT COUNT(*) as cnt FROM subscribers').get() as { cnt: number };
    const consultCount = db.prepare('SELECT COUNT(*) as cnt FROM consultations').get() as { cnt: number };
    const reviewCount = db.prepare('SELECT COUNT(*) as cnt FROM reviews').get() as { cnt: number };
    return res.json({
      analytics: {
        totalOrders: Number(orderStats.totalOrders || 0),
        totalRevenue: Number(orderStats.totalRevenue || 0),
        totalProducts: Number(productStats.totalProducts || 0),
        lowStockCount: Number(productStats.lowStockCount || 0),
        subscribers: Number(subCount.cnt || 0),
        consultations: Number(consultCount.cnt || 0),
        reviews: Number(reviewCount.cnt || 0),
      },
    });
  });

  /* ----------------------- SERVER-SIDE GEMINI AI ROUTES ------------------- */
  app.post('/api/ai/search', async (req: Request, res: Response) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const language = req.body?.language === 'ur' ? 'Urdu' : 'English';
    if (!query) {
      return res.status(400).json({ error: 'Search query is required.' });
    }
    const { client, error } = getGeminiClient();
    if (!client) {
      return res.status(503).json({ error });
    }

    const catalogRows = db.prepare('SELECT * FROM products').all() as Record<string, unknown>[];
    const catalog = catalogRows.map(rowToProduct).map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.price,
      benefits: p.benefits,
      description: p.description,
    }));

    try {
      const response = await generateGeminiJsonWithRetry(client, {
        contents: `You are the Unani herbal product search engine for Karar Matab.
User query: "${query}" (Respond summary in ${language}).
Match the best products from this exact catalog JSON and return their product IDs ordered by relevance, plus a short 1-sentence helpful summary.
Catalog: ${JSON.stringify(catalog.slice(0, 55))}`,
        responseSchema: {
          type: 'object',
          properties: {
            productIds: {
              type: 'array',
              items: { type: 'string' },
            },
            summary: { type: 'string' },
          },
          required: ['productIds', 'summary'],
        },
      });
      const parsed = safeJsonParse<{ productIds?: string[]; summary?: string }>(response.text, {});
      return res.json({
        productIds: Array.isArray(parsed.productIds) ? parsed.productIds : [],
        summary: parsed.summary || '',
      });
    } catch (err) {
      const info = parseGeminiErrorMessage(err);
      return res.status(info.statusCode).json({ error: info.message });
    }
  });

  app.post('/api/ai/recommend', async (req: Request, res: Response) => {
    const concern =
      typeof req.body?.concern === 'string' && req.body.concern.trim()
        ? req.body.concern.trim()
        : 'Daily immunity, energy, and digestive balance';
    const language = req.body?.language === 'ur' ? 'Urdu' : 'English';
    const cartIds = Array.isArray(req.body?.cartIds) ? req.body.cartIds : [];
    const viewedIds = Array.isArray(req.body?.viewedIds) ? req.body.viewedIds : [];

    const { client, error } = getGeminiClient();
    if (!client) {
      return res.status(503).json({ error });
    }

    const catalogRows = db.prepare('SELECT * FROM products').all() as Record<string, unknown>[];
    const catalog = catalogRows.map(rowToProduct).map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.price,
      benefits: p.benefits,
      description: (p.shortDescription || p.description || '').slice(0, 95),
    }));

    try {
      const response = await generateGeminiJsonWithRetry(client, {
        contents: `You are an expert Unani Hikmat advisor at Karar Matab.
Recommend up to 4 authentic remedies ONLY from the provided catalog JSON for the user's wellness goal: "${concern}".
Cart product IDs: ${JSON.stringify(cartIds)}. Recently viewed IDs: ${JSON.stringify(viewedIds)}.
Write headline and reasons in ${language}. Keep advice wellness-oriented (non-diagnostic).
Catalog: ${JSON.stringify(catalog.slice(0, 55))}`,
        responseSchema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productId: { type: 'string' },
                  reason: { type: 'string' },
                },
                required: ['productId', 'reason'],
              },
            },
          },
          required: ['headline', 'recommendations'],
        },
      });
      const parsed = safeJsonParse<{
        headline?: string;
        recommendations?: { productId: string; reason: string }[];
      }>(response.text, {});
      return res.json({
        headline: parsed.headline || 'Personalized Unani Recommendations',
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      });
    } catch (err) {
      const info = parseGeminiErrorMessage(err);
      return res.status(info.statusCode).json({ error: info.message });
    }
  });

  app.post('/api/ai/assistant', async (req: Request, res: Response) => {
    const rawMessages: unknown[] = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const language = req.body?.language === 'ur' ? 'Urdu' : 'English';
    const cartIds = Array.isArray(req.body?.cartIds) ? req.body.cartIds.slice(0, 20) : [];
    const clientCatalog = Array.isArray(req.body?.catalog) ? req.body.catalog : [];

    const cleanedMessages: { role: 'user' | 'assistant'; text: string }[] = rawMessages
      .filter(
        (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as { role?: string }).role === 'user' ||
            (m as { role?: string }).role === 'assistant') &&
          typeof (m as { text?: string }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
      )
      .slice(-12);

    if (cleanedMessages.length === 0) {
      return res.status(400).json({ error: 'Please type a message for the AI Assistant.' });
    }

    const dbRows = db.prepare('SELECT * FROM products').all() as Record<string, unknown>[];
    const baseProducts = dbRows.map(rowToProduct);
    const mergedMap = new Map<
      string,
      {
        id: string;
        name: string;
        category: string;
        price: number;
        stock: number;
        benefits: string[];
        description: string;
      }
    >();

    for (const p of baseProducts) {
      mergedMap.set(p.id, {
        id: p.id,
        name: p.name,
        category: p.category,
        price: p.price,
        stock: p.stock ?? 25,
        benefits: (p.benefits || []).slice(0, 3),
        description: (p.shortDescription || p.description || '').slice(0, 90),
      });
    }

    for (const item of clientCatalog.slice(0, 60)) {
      if (item && typeof item.id === 'string' && typeof item.name === 'string') {
        mergedMap.set(item.id, {
          id: item.id,
          name: item.name,
          category: String(item.category || 'Unani Herbal'),
          price: Number(item.price) || 0,
          stock: item.stock != null ? Number(item.stock) : 25,
          benefits: Array.isArray(item.benefits) ? item.benefits.slice(0, 3) : [],
          description: String(item.description || '').slice(0, 90),
        });
      }
    }

    const catalogSnapshot = Array.from(mergedMap.values()).slice(0, 55);
    const storeConfig = getStoreConfig();
    const latestUserQuestion =
      [...cleanedMessages].reverse().find((m) => m.role === 'user')?.text || '';

    const { client } = getGeminiClient();
    if (!client) {
      return res.json(
        buildDirectAssistantAnswer(latestUserQuestion, catalogSnapshot, storeConfig, language)
      );
    }

    const contents = cleanedMessages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text.trim() }],
    }));

    const systemInstruction = `You are "Karar Matab AI Assistant" — a warm, intelligent assistant for Karar Matab (100% Pure Unani Herbal Care in Pakistan).
Rules:
1. Answer EVERY question directly and helpfully yourself: Whether the user asks about Unani herbal remedies, products, prices, store delivery/COD/Karar Coins, greetings, general knowledge, everyday questions, math, or advice, ALWAYS give a clear, accurate, direct answer. Never refuse or bounce the user away.
2. Language matching: Reply in the EXACT language/script of the customer's latest message. If they write in Roman Urdu (e.g. "ghutno ke dard ka ilaj", "tum kaise ho", "assalam o alaikum"), reply naturally in warm Roman Urdu. If they write in English, reply in English. If they write in Urdu script, reply in Urdu script. Default UI language is ${language}.
3. Product matching: When health/wellness/remedies/shopping is relevant, recommend authentic products that exist in the Catalog JSON below and put their exact "id" values in suggestedProductIds (max 3). For non-shopping questions (e.g. general knowledge or math), return [].
4. Unani Wellness Guidance: Give helpful traditional Unani lifestyle & herbal tips alongside product suggestions. For serious symptoms or pregnancy, gently mention consulting a qualified Hakim ("Consult Hakim" page).
5. Store Info:
   - Store Name: ${storeConfig.storeName}
   - Currency: ${storeConfig.currency}
   - Free Delivery Threshold: PKR ${storeConfig.freeDeliveryThreshold} (Standard fee: PKR ${storeConfig.standardShippingFee}, Express fee: PKR ${storeConfig.expressShippingFee})
   - Payment Methods: Cash on Delivery (COD), EasyPaisa, JazzCash, Bank Transfer, Card Checkout.
   - Order Tracking: Customers can check live status via "Track Order" using their Order ID (e.g. KM-XXXX).
   - Customer Cart IDs currently selected: ${JSON.stringify(cartIds)}.
6. Keep replies clear, warm, concise (2–5 sentences), and provide 2–3 helpful follow-up suggestions in the same language.

Catalog JSON:
${JSON.stringify(catalogSnapshot)}`;

    try {
      const response = await generateGeminiJsonWithRetry(client, {
        contents,
        systemInstruction,
        responseSchema: {
          type: 'object',
          properties: {
            reply: {
              type: 'string',
              description: 'Helpful, direct, friendly answer matching the user language.',
            },
            suggestedProductIds: {
              type: 'array',
              items: { type: 'string' },
              description: 'Up to 3 exact product IDs from the catalog relevant to the conversation, or [].',
            },
            followUpSuggestions: {
              type: 'array',
              items: { type: 'string' },
              description: '2 to 3 short clickable follow-up prompts for the user.',
            },
          },
          required: ['reply', 'suggestedProductIds', 'followUpSuggestions'],
        },
      });

      const parsed = safeJsonParse<{
        reply?: string;
        suggestedProductIds?: string[];
        followUpSuggestions?: string[];
      }>(response.text, {});

      if (!parsed.reply) {
        return res.json(
          buildDirectAssistantAnswer(latestUserQuestion, catalogSnapshot, storeConfig, language)
        );
      }

      return res.json({
        reply: parsed.reply,
        suggestedProductIds: Array.isArray(parsed.suggestedProductIds)
          ? parsed.suggestedProductIds.slice(0, 3)
          : [],
        followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
          ? parsed.followUpSuggestions.slice(0, 3)
          : [],
      });
    } catch {
      return res.json(
        buildDirectAssistantAnswer(latestUserQuestion, catalogSnapshot, storeConfig, language)
      );
    }
  });

  const httpServer = http.createServer(app);

  /* --------------------------- VITE / STATIC SERVING ---------------------- */
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Karar Matab server running on port ${PORT}`);
  });
}

startServer();
