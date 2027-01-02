import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import * as webpush from 'web-push';
import {
  ALL_PRODUCTS,
  CUSTOMER_REVIEWS_SEED,
  DEFAULT_AFFILIATE_PRODUCTS,
  DEFAULT_DEAL_MEDIA_ITEMS,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_STORE_CONFIG,
} from './src/data/products.ts';
import type { AffiliateClickReport, AffiliateProduct, Product, StoreConfig } from './src/data/products.ts';
import { registerWooCommerceRoutes, WC_STATUS_LIST } from './server-woocommerce.ts';
import wcStoreProxyHandler from './api/wc-store.ts';
import wcOrdersProxyHandler from './api/wc-orders.ts';
import wcAuthProxyHandler from './api/wc-auth.ts';
import { createWcAdminHandler } from './api/wc-admin.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
let cachedSessionSecret = '';
function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret) return envSecret;
  if (cachedSessionSecret) return cachedSessionSecret;
  try {
    const row = db
      .prepare('SELECT value_json FROM store_settings WHERE key = ?')
      .get('session_secret') as { value_json: string } | undefined;
    const saved = row?.value_json ? (JSON.parse(row.value_json) as string) : '';
    if (typeof saved === 'string' && saved.length >= 32) {
      cachedSessionSecret = saved;
      return cachedSessionSecret;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    db.prepare(
      'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
    ).run('session_secret', JSON.stringify(generated));
    cachedSessionSecret = generated;
    return cachedSessionSecret;
  } catch {
    cachedSessionSecret = crypto.randomBytes(32).toString('hex');
    return cachedSessionSecret;
  }
}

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

  CREATE TABLE IF NOT EXISTS app_updates (
    id TEXT PRIMARY KEY,
    version TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    release_notes TEXT DEFAULT '',
    target_url TEXT NOT NULL DEFAULT '/updates',
    is_published INTEGER NOT NULL DEFAULT 1,
    push_sent_count INTEGER NOT NULL DEFAULT 0,
    push_failed_count INTEGER NOT NULL DEFAULT 0,
    published_by TEXT DEFAULT '',
    published_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS push_subscriptions (
    id TEXT PRIMARY KEY,
    endpoint TEXT UNIQUE NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    user_id TEXT DEFAULT '',
    user_email TEXT DEFAULT '',
    device_label TEXT DEFAULT 'Web Browser',
    user_agent TEXT DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1,
    last_notified_at TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS affiliate_products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    price REAL NOT NULL,
    original_price REAL,
    currency TEXT NOT NULL DEFAULT 'PKR',
    country TEXT NOT NULL DEFAULT 'Pakistan',
    image TEXT NOT NULL,
    supplier_name TEXT NOT NULL,
    tracking_url TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,
    short_description TEXT DEFAULT '',
    is_demo INTEGER NOT NULL DEFAULT 0,
    is_featured_on_home INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 1,
    clicks_count INTEGER NOT NULL DEFAULT 0,
    last_clicked_at TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS affiliate_clicks (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    supplier_name TEXT NOT NULL,
    country TEXT NOT NULL DEFAULT 'Pakistan',
    currency TEXT NOT NULL DEFAULT 'PKR',
    category TEXT NOT NULL DEFAULT 'Health & Wellness',
    tracking_url TEXT NOT NULL,
    source_page TEXT NOT NULL DEFAULT 'affiliate-store',
    user_agent TEXT DEFAULT '',
    clicked_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_product_id ON affiliate_clicks(product_id);
  CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_clicked_at ON affiliate_clicks(clicked_at);
`);

// Safely migrate existing affiliate_products columns if upgrading from prior version
(() => {
  const cols = db.prepare('PRAGMA table_info(affiliate_products)').all() as Array<{ name: string }>;
  const existing = new Set(cols.map((c) => c.name));
  const migrations: Array<[string, string]> = [
    ['description', "ALTER TABLE affiliate_products ADD COLUMN description TEXT DEFAULT ''"],
    ['currency', "ALTER TABLE affiliate_products ADD COLUMN currency TEXT NOT NULL DEFAULT 'PKR'"],
    ['country', "ALTER TABLE affiliate_products ADD COLUMN country TEXT NOT NULL DEFAULT 'Pakistan'"],
    ['clicks_count', 'ALTER TABLE affiliate_products ADD COLUMN clicks_count INTEGER NOT NULL DEFAULT 0'],
    ['last_clicked_at', "ALTER TABLE affiliate_products ADD COLUMN last_clicked_at TEXT DEFAULT ''"],
    ['is_demo', 'ALTER TABLE affiliate_products ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0'],
  ];
  for (const [colName, ddl] of migrations) {
    if (!existing.has(colName)) {
      db.exec(ddl);
    }
  }
})();

// Safely migrate existing blogs table columns for full Blog Post Management
(() => {
  const cols = db.prepare('PRAGMA table_info(blogs)').all() as Array<{ name: string }>;
  const existing = new Set(cols.map((c) => c.name));
  const migrations: Array<[string, string]> = [
    ['slug', "ALTER TABLE blogs ADD COLUMN slug TEXT DEFAULT ''"],
    ['excerpt', "ALTER TABLE blogs ADD COLUMN excerpt TEXT DEFAULT ''"],
    ['author', "ALTER TABLE blogs ADD COLUMN author TEXT DEFAULT 'Karar Matab Editorial'"],
    ['status', "ALTER TABLE blogs ADD COLUMN status TEXT NOT NULL DEFAULT 'published'"],
    ['scheduled_at', "ALTER TABLE blogs ADD COLUMN scheduled_at TEXT DEFAULT ''"],
    ['cover_image', "ALTER TABLE blogs ADD COLUMN cover_image TEXT DEFAULT ''"],
    ['content_html', "ALTER TABLE blogs ADD COLUMN content_html TEXT DEFAULT ''"],
    ['seo_keywords', "ALTER TABLE blogs ADD COLUMN seo_keywords TEXT DEFAULT ''"],
    ['tags', "ALTER TABLE blogs ADD COLUMN tags TEXT DEFAULT ''"],
    ['meta_title', "ALTER TABLE blogs ADD COLUMN meta_title TEXT DEFAULT ''"],
    ['meta_description', "ALTER TABLE blogs ADD COLUMN meta_description TEXT DEFAULT ''"],
    ['canonical_url', "ALTER TABLE blogs ADD COLUMN canonical_url TEXT DEFAULT ''"],
    ['robots_meta', "ALTER TABLE blogs ADD COLUMN robots_meta TEXT DEFAULT 'index, follow'"],
    ['og_image', "ALTER TABLE blogs ADD COLUMN og_image TEXT DEFAULT ''"],
    ['display_page', "ALTER TABLE blogs ADD COLUMN display_page TEXT DEFAULT 'everywhere'"],
    ['display_section', "ALTER TABLE blogs ADD COLUMN display_section TEXT DEFAULT 'any'"],
    ['feature_on_json', "ALTER TABLE blogs ADD COLUMN feature_on_json TEXT DEFAULT '[]'"],
    ['show_in_related', 'ALTER TABLE blogs ADD COLUMN show_in_related INTEGER NOT NULL DEFAULT 1'],
    ['is_featured', 'ALTER TABLE blogs ADD COLUMN is_featured INTEGER NOT NULL DEFAULT 0'],
    ['views_count', 'ALTER TABLE blogs ADD COLUMN views_count INTEGER NOT NULL DEFAULT 0'],
    ['updated_at', "ALTER TABLE blogs ADD COLUMN updated_at TEXT DEFAULT ''"],
  ];
  for (const [colName, ddl] of migrations) {
    if (!existing.has(colName)) {
      db.exec(ddl);
    }
  }
  try {
    db.exec('CREATE INDEX IF NOT EXISTS idx_blogs_status ON blogs(status)');
    db.exec('CREATE INDEX IF NOT EXISTS idx_blogs_slug ON blogs(slug)');
    db.exec(`
      CREATE TABLE IF NOT EXISTS blog_comments (
        id TEXT PRIMARY KEY,
        blog_id TEXT NOT NULL,
        parent_id TEXT DEFAULT '',
        author_name TEXT NOT NULL,
        author_email TEXT DEFAULT '',
        is_admin_reply INTEGER NOT NULL DEFAULT 0,
        content TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        likes INTEGER NOT NULL DEFAULT 0,
        dislikes INTEGER NOT NULL DEFAULT 0,
        ip_hash TEXT DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_blog_comments_blog_id ON blog_comments(blog_id, status);
    `);
  } catch {
    // ignore index creation issues on older sqlite builds
  }
})();

// Seed baseline release v1.0.0 if app_updates is empty
(() => {
  const cnt = db.prepare('SELECT COUNT(*) as cnt FROM app_updates').get() as { cnt: number };
  if (cnt.cnt === 0) {
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO app_updates (id, version, title, description, release_notes, target_url, is_published, push_sent_count, push_failed_count, published_by, published_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, 0, 0, ?, ?, ?)`
    ).run(
      'upd-seed-1-0-0',
      '1.0.0',
      'Karar Matab App Launch & PWA Support',
      'Install Karar Matab directly on Android, Windows PC, and iOS devices with automatic updates and instant push alerts.',
      '- Full Progressive Web App (PWA) install support\n- Automatic update detection with Update Now popup\n- Real-time Web Push notification alerts\n- Public /updates release notes page',
      '/updates',
      'Karar Matab Team',
      now,
      now
    );
  }
})();

interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
  mode: 'env' | 'generated-server-fallback';
}

function getVapidConfig(): VapidConfig {
  const envPublic = process.env.VAPID_PUBLIC_KEY?.trim() || '';
  const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim() || '';
  const envSubject = process.env.VAPID_SUBJECT?.trim() || 'mailto:info@kararmatab.com';

  if (envPublic && envPrivate) {
    return {
      publicKey: envPublic,
      privateKey: envPrivate,
      subject: envSubject,
      mode: 'env',
    };
  }

  const row = db
    .prepare('SELECT value_json FROM store_settings WHERE key = ?')
    .get('vapid_keys') as { value_json: string } | undefined;
  const saved = safeJsonParse<{ publicKey?: string; privateKey?: string; subject?: string }>(
    row?.value_json,
    {}
  );
  if (saved.publicKey && saved.privateKey) {
    return {
      publicKey: saved.publicKey,
      privateKey: saved.privateKey,
      subject: saved.subject || envSubject,
      mode: 'generated-server-fallback',
    };
  }

  const generated = webpush.generateVAPIDKeys();
  db.prepare(
    'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
  ).run(
    'vapid_keys',
    JSON.stringify({
      publicKey: generated.publicKey,
      privateKey: generated.privateKey,
      subject: envSubject,
    })
  );
  return {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
    subject: envSubject,
    mode: 'generated-server-fallback',
  };
}

function getSupabaseAdminClient() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function isSafeRelativeOrHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) return '/updates';
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (trimmed.startsWith('#')) return `/${trimmed}`;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
  } catch {
    // invalid url
  }
  return '/updates';
}

function isSafePushEndpoint(raw: unknown): boolean {
  if (typeof raw !== 'string' || raw.length < 16 || raw.length > 2048) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host === '::1' ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function mapAppUpdateRow(row: Record<string, unknown>) {
  return {
    id: String(row.id || ''),
    version: String(row.version || '1.0.0'),
    title: String(row.title || ''),
    description: String(row.description || ''),
    releaseNotes: String(row.release_notes || ''),
    targetUrl: String(row.target_url || '/updates'),
    isPublished: Boolean(row.is_published ?? true),
    pushSentCount: Number(row.push_sent_count || 0),
    pushFailedCount: Number(row.push_failed_count || 0),
    publishedBy: String(row.published_by || 'Karar Matab'),
    publishedAt: String(row.published_at || row.created_at || new Date().toISOString()),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

async function verifyAdminBearer(req: Request): Promise<{ email: string; name: string } | null> {
  const header = req.headers.authorization;
  const token = header && header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
  if (!token) return null;

  // 1. Check local signed session JWT
  const localVerified = verifySessionToken(token);
  if (localVerified && localVerified.role === 'admin') {
    return { email: localVerified.email, name: localVerified.name };
  }

  // 2. Check Supabase Auth JWT if configured
  const supaUrl = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).trim();
  const supaKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (supaUrl && supaKey) {
    try {
      const resp = await fetch(`${supaUrl.replace(/\/$/, '')}/auth/v1/user`, {
        headers: {
          Authorization: `Bearer ${token}`,
          apikey: supaKey,
        },
      });
      if (resp.ok) {
        const userJson = (await resp.json()) as {
          email?: string;
          user_metadata?: { full_name?: string };
        };
        const userEmail = (userJson.email || '').trim().toLowerCase();
        const allowedAdmins = new Set(
          [
            process.env.ADMIN_EMAIL?.trim().toLowerCase() || '',
            'mushahidrafiqe744@gmail.com',
          ].filter(Boolean)
        );
        if (userEmail && allowedAdmins.has(userEmail)) {
          return {
            email: userEmail,
            name: userJson.user_metadata?.full_name || userEmail.split('@')[0],
          };
        }
      }
    } catch {
      // ignore remote verification failure
    }
  }
  return null;
}

async function requireAdminStrict(req: Request, res: Response, next: NextFunction) {
  const admin = await verifyAdminBearer(req);
  if (!admin) {
    return res.status(401).json({ error: 'Admin authentication required for this action.' });
  }
  (req as Request & { adminUser?: { email: string; name: string } }).adminUser = admin;
  next();
}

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
    p.image || '/src/assets/images/best_pure_shilajit_1798115738409.jpg',
    JSON.stringify(p.gallery && p.gallery.length > 0 ? p.gallery : [p.image || '/src/assets/images/best_pure_shilajit_1798115738409.jpg']),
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

  // Remove legacy invented starter affiliate links if present
  const legacyPlaceholderIds = [
    'aff-partner-1',
    'aff-partner-2',
    'aff-partner-3',
    'aff-partner-4',
    'aff-partner-5',
  ];
  db.prepare(
    `DELETE FROM affiliate_products WHERE id IN (${legacyPlaceholderIds.map(() => '?').join(', ')})`
  ).run(...legacyPlaceholderIds);
  if (settingsRow) {
    const parsedCfg = safeJsonParse<Partial<StoreConfig>>(settingsRow.value_json, {});
    if (Array.isArray(parsedCfg.affiliateProducts)) {
      const cleaned = parsedCfg.affiliateProducts.filter(
        (item) => !legacyPlaceholderIds.includes(String(item?.id || ''))
      );
      if (cleaned.length !== parsedCfg.affiliateProducts.length) {
        db.prepare('UPDATE store_settings SET value_json = ? WHERE key = ?').run(
          JSON.stringify({ ...parsedCfg, affiliateProducts: cleaned }),
          'store_config'
        );
      }
    }
  }

  // Seed the 32 affiliate products once when catalog is empty
  const demoSeedFlag = db
    .prepare('SELECT value_json FROM store_settings WHERE key = ?')
    .get('affiliate_demo_seeded_v1') as { value_json: string } | undefined;
  const affCountRow = db
    .prepare('SELECT COUNT(*) as cnt FROM affiliate_products')
    .get() as { cnt: number };
  if (!demoSeedFlag && affCountRow.cnt === 0 && DEFAULT_AFFILIATE_PRODUCTS.length > 0) {
    const insertAffStmt = db.prepare(
      `INSERT OR IGNORE INTO affiliate_products
       (id, name, description, price, original_price, currency, country, image, supplier_name, tracking_url, category, short_description, is_demo, is_featured_on_home, is_active, clicks_count, last_clicked_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, '', ?, ?)`
    );
    const nowIso = new Date().toISOString();
    for (const item of DEFAULT_AFFILIATE_PRODUCTS) {
      const url = sanitizeTrackingExternalUrl(item.trackingUrl) || '';
      const isDemoFlag = url ? (item.isDemo === true ? 1 : 0) : 1;
      insertAffStmt.run(
        item.id,
        item.name,
        item.description || item.shortDescription || '',
        Number(item.price) || 0,
        item.originalPrice != null ? Number(item.originalPrice) : null,
        item.currency || 'PKR',
        item.country || 'Pakistan',
        item.image,
        item.supplierName,
        url,
        item.category,
        item.shortDescription || item.description || '',
        isDemoFlag,
        item.isFeaturedOnHome !== false ? 1 : 0,
        item.isActive !== false ? 1 : 0,
        item.createdAt || nowIso,
        nowIso
      );
    }
    db.prepare(
      'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
    ).run('affiliate_demo_seeded_v1', JSON.stringify({ seededAt: nowIso, count: DEFAULT_AFFILIATE_PRODUCTS.length }));
    db.prepare(
      'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
    ).run('affiliate_demo_urls_seeded_v2', JSON.stringify({ seededAt: nowIso, count: DEFAULT_AFFILIATE_PRODUCTS.length }));

    const currentSettingsRow = db
      .prepare('SELECT value_json FROM store_settings WHERE key = ?')
      .get('store_config') as { value_json: string } | undefined;
    if (currentSettingsRow) {
      const cfg = safeJsonParse<Partial<StoreConfig>>(currentSettingsRow.value_json, {});
      db.prepare('UPDATE store_settings SET value_json = ? WHERE key = ?').run(
        JSON.stringify({ ...cfg, affiliateProducts: DEFAULT_AFFILIATE_PRODUCTS, updatedAt: nowIso }),
        'store_config'
      );
    }
  } else {
    // One-time backfill to add store URLs onto previously empty-URL demo items
    const urlBackfillFlag = db
      .prepare('SELECT value_json FROM store_settings WHERE key = ?')
      .get('affiliate_demo_urls_seeded_v2') as { value_json: string } | undefined;
    if (!urlBackfillFlag && DEFAULT_AFFILIATE_PRODUCTS.length > 0) {
      const nowIso = new Date().toISOString();
      const updateUrlStmt = db.prepare(
        `UPDATE affiliate_products
         SET tracking_url = ?, is_demo = 0, updated_at = ?
         WHERE id = ? AND (tracking_url IS NULL OR TRIM(tracking_url) = '')`
      );
      for (const item of DEFAULT_AFFILIATE_PRODUCTS) {
        const url = sanitizeTrackingExternalUrl(item.trackingUrl);
        if (url) {
          updateUrlStmt.run(url, nowIso, item.id);
        }
      }
      db.prepare(
        'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
      ).run('affiliate_demo_urls_seeded_v2', JSON.stringify({ updatedAt: nowIso, count: DEFAULT_AFFILIATE_PRODUCTS.length }));

      const currentSettingsRow = db
        .prepare('SELECT value_json FROM store_settings WHERE key = ?')
        .get('store_config') as { value_json: string } | undefined;
      if (currentSettingsRow) {
        const cfg = safeJsonParse<Partial<StoreConfig>>(currentSettingsRow.value_json, {});
        const rows = db.prepare('SELECT * FROM affiliate_products ORDER BY created_at DESC').all() as Record<string, unknown>[];
        const freshList = rows.map((r) => ({
          id: String(r.id || ''),
          name: String(r.name || ''),
          description: r.description ? String(r.description) : undefined,
          shortDescription: r.short_description ? String(r.short_description) : undefined,
          price: Number(r.price || 0),
          originalPrice: r.original_price != null ? Number(r.original_price) : undefined,
          currency: String(r.currency || 'PKR').toUpperCase(),
          country: String(r.country || 'Pakistan'),
          image: String(r.image || ''),
          supplierName: String(r.supplier_name || ''),
          trackingUrl: String(r.tracking_url || ''),
          category: String(r.category || 'Health & Wellness'),
          isDemo: Boolean(r.is_demo) || !String(r.tracking_url || '').trim(),
          isFeaturedOnHome: Boolean(r.is_featured_on_home),
          isActive: r.is_active !== 0,
          clickCount: Number(r.clicks_count || 0),
          lastClickedAt: r.last_clicked_at ? String(r.last_clicked_at) : undefined,
          createdAt: r.created_at ? String(r.created_at) : undefined,
          updatedAt: r.updated_at ? String(r.updated_at) : undefined,
        }));
        db.prepare('UPDATE store_settings SET value_json = ? WHERE key = ?').run(
          JSON.stringify({ ...cfg, affiliateProducts: freshList, updatedAt: nowIso }),
          'store_config'
        );
      }
    }
  }
}

seedDatabaseIfEmpty();

function rowToAffiliateProduct(row: Record<string, unknown>): AffiliateProduct {
  const desc = row.description
    ? String(row.description)
    : row.short_description
    ? String(row.short_description)
    : undefined;
  return {
    id: String(row.id || ''),
    name: String(row.name || ''),
    description: desc,
    shortDescription: desc,
    price: Number(row.price || 0),
    originalPrice: row.original_price != null ? Number(row.original_price) : undefined,
    currency: String(row.currency || 'PKR').toUpperCase(),
    country: String(row.country || 'Pakistan'),
    image: String(row.image || ''),
    supplierName: String(row.supplier_name || ''),
    trackingUrl: String(row.tracking_url || ''),
    category: String(row.category || 'Health & Wellness'),
    isDemo: Boolean(row.is_demo) || !String(row.tracking_url || '').trim(),
    isFeaturedOnHome: Boolean(row.is_featured_on_home),
    isActive: row.is_active !== 0,
    clickCount: Number(row.clicks_count || 0),
    lastClickedAt: row.last_clicked_at ? String(row.last_clicked_at) : undefined,
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function listAffiliateProducts(
  includeInactive = false,
  filters?: { country?: string; currency?: string; category?: string }
): AffiliateProduct[] {
  const where: string[] = [];
  const params: Array<string | number> = [];

  if (!includeInactive) {
    where.push('is_active = 1');
  }
  if (filters?.country && filters.country !== 'All') {
    where.push('LOWER(country) = LOWER(?)');
    params.push(filters.country.trim());
  }
  if (filters?.currency && filters.currency !== 'All') {
    where.push('UPPER(currency) = UPPER(?)');
    params.push(filters.currency.trim());
  }
  if (filters?.category && filters.category !== 'All') {
    where.push('LOWER(category) = LOWER(?)');
    params.push(filters.category.trim());
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const sql = `SELECT * FROM affiliate_products ${whereClause} ORDER BY created_at DESC`;
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  return rows.map(rowToAffiliateProduct);
}

function sanitizeTrackingExternalUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript|file|blob|mailto|tel):/i.test(trimmed)) return null;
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
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.trim().toLowerCase();
    if (!host || host === 'localhost' || !host.includes('.')) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function isValidUrlOrLocalPath(val: unknown): boolean {
  if (typeof val !== 'string' || !val.trim()) return false;
  const trimmed = val.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i.test(trimmed)) return true;
  return Boolean(sanitizeTrackingExternalUrl(trimmed));
}

function normalizeImageValue(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i.test(trimmed)) return trimmed;
  return sanitizeTrackingExternalUrl(trimmed) || '';
}

function getDeletedAffiliateIds(): string[] {
  const row = db
    .prepare('SELECT value_json FROM store_settings WHERE key = ?')
    .get('deleted_affiliate_ids') as { value_json: string } | undefined;
  const parsed = safeJsonParse<unknown>(row?.value_json, []);
  return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string' && Boolean(id.trim())) : [];
}

function saveDeletedAffiliateIds(ids: string[]) {
  const unique = Array.from(new Set(ids.filter(Boolean))).slice(-500);
  db.prepare(
    'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
  ).run('deleted_affiliate_ids', JSON.stringify(unique));
}

function getDeletedReviewIds(): string[] {
  const row = db
    .prepare('SELECT value_json FROM store_settings WHERE key = ?')
    .get('deleted_review_ids') as { value_json: string } | undefined;
  const parsed = safeJsonParse<unknown>(row?.value_json, []);
  return Array.isArray(parsed)
    ? parsed.filter((id): id is string => typeof id === 'string' && Boolean(id.trim()))
    : [];
}

function saveDeletedReviewIds(ids: string[]) {
  const unique = Array.from(new Set(ids.filter(Boolean))).slice(-1000);
  db.prepare(
    'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
  ).run('deleted_review_ids', JSON.stringify(unique));
}

let lastSupaAffSyncMs = 0;
async function syncCustomAffiliateProductsFromSupabase(force = false): Promise<void> {
  const nowMs = Date.now();
  if (!force && nowMs - lastSupaAffSyncMs < 15_000) return;
  lastSupaAffSyncMs = nowMs;

  const supaUrl = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const supaKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!supaUrl || !supaKey) return;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const resp = await fetch(
      `${supaUrl}/rest/v1/site_settings?key=eq.store_config&select=value,updated_at`,
      {
        headers: {
          apikey: supaKey,
          Authorization: `Bearer ${supaKey}`,
          Accept: 'application/json',
        },
        signal: controller.signal,
      }
    );
    if (!resp.ok) return;
    const rows = (await resp.json()) as Array<{
      value?: { affiliateProducts?: AffiliateProduct[]; deletedAffiliateIds?: string[] };
    }>;
    const cfg = rows[0]?.value;
    if (!cfg || !Array.isArray(cfg.affiliateProducts)) return;

    const deletedSet = new Set(getDeletedAffiliateIds());
    if (Array.isArray(cfg.deletedAffiliateIds)) {
      for (const delId of cfg.deletedAffiliateIds) {
        if (typeof delId === 'string' && delId.trim()) deletedSet.add(delId.trim());
      }
    }

    const existsStmt = db.prepare('SELECT id FROM affiliate_products WHERE id = ?');
    const insertStmt = db.prepare(
      `INSERT INTO affiliate_products
       (id, name, description, price, original_price, currency, country, image, supplier_name, tracking_url, category, short_description, is_demo, is_featured_on_home, is_active, clicks_count, last_clicked_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const raw of cfg.affiliateProducts) {
      if (!raw || typeof raw.id !== 'string') continue;
      const id = raw.id.trim();
      if (!id || id.startsWith('demo-aff-') || deletedSet.has(id)) continue;
      if (existsStmt.get(id)) continue;

      const name = typeof raw.name === 'string' ? raw.name.trim() : '';
      const supplierName = typeof raw.supplierName === 'string' ? raw.supplierName.trim() : '';
      const price = Number(raw.price);
      if (!name || !supplierName || !Number.isFinite(price) || price < 0) continue;

      const safeTrack = raw.trackingUrl ? sanitizeTrackingExternalUrl(raw.trackingUrl) || '' : '';
      const safeImg =
        normalizeImageValue(raw.image) || '/src/assets/images/best_pure_shilajit_1798115738409.jpg';
      const desc = typeof raw.description === 'string'
        ? raw.description.trim()
        : typeof raw.shortDescription === 'string'
        ? raw.shortDescription.trim()
        : '';
      const origPrice =
        raw.originalPrice != null && Number.isFinite(Number(raw.originalPrice)) && Number(raw.originalPrice) > price
          ? Number(raw.originalPrice)
          : null;
      const createdAt = raw.createdAt || new Date().toISOString();
      const updatedAt = raw.updatedAt || createdAt;
      const isDemo = safeTrack ? Boolean(raw.isDemo) : true;

      insertStmt.run(
        id,
        name,
        desc,
        price,
        origPrice,
        String(raw.currency || 'PKR').trim().toUpperCase().slice(0, 6) || 'PKR',
        String(raw.country || 'Pakistan').trim() || 'Pakistan',
        safeImg,
        supplierName,
        safeTrack,
        String(raw.category || 'Health & Wellness').trim() || 'Health & Wellness',
        desc,
        isDemo ? 1 : 0,
        raw.isFeaturedOnHome !== false ? 1 : 0,
        raw.isActive !== false ? 1 : 0,
        Number(raw.clickCount || 0),
        raw.lastClickedAt ? String(raw.lastClickedAt) : '',
        createdAt,
        updatedAt
      );
    }
  } catch {
    // Non-fatal Supabase sync error
  } finally {
    clearTimeout(timer);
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
    affiliateProducts: Array.isArray(parsed.affiliateProducts)
      ? parsed.affiliateProducts
      : listAffiliateProducts(false),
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
    .createHmac('sha256', getSessionSecret())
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
    .createHmac('sha256', getSessionSecret())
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
      const validAdminEmails = [
        envCreds?.email?.trim().toLowerCase(),
        claimed?.email?.trim().toLowerCase(),
      ].filter((e): e is string => Boolean(e));
      const matchedAdminEmail = validAdminEmails.find((e) => safeEqualStrings(normalizedEmail, e));
      if (!matchedAdminEmail) {
        return null;
      }
      return {
        email: matchedAdminEmail,
        name: parsed.name || matchedAdminEmail.split('@')[0],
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
    fastMode?: boolean;
  }
): Promise<{ text: string }> {
  const attempts: { model: string; thinkingLevel: 'low' | 'minimal'; delayMs: number; timeoutMs: number }[] =
    params.fastMode
      ? [{ model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', delayMs: 0, timeoutMs: 3200 }]
      : [
          { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', delayMs: 0, timeoutMs: 4500 },
          { model: 'gemini-4-hydrogen', thinkingLevel: 'low', delayMs: 120, timeoutMs: 6000 },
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
  app.use(
    '/api/webhooks/woocommerce',
    express.raw({ type: '*/*', limit: '2mb' }),
    (err: { type?: string } | null, _req: Request, res: Response, next: express.NextFunction) => {
      if (err && err.type === 'entity.too.large') {
        return res.status(413).json({ error: 'Webhook payload exceeds 2 MB limit.' });
      }
      if (err) {
        return res.status(400).json({ error: 'Could not read webhook request body.' });
      }
      return next();
    }
  );
  app.use('/api/wc-store', (req: Request, res: Response) => {
    void wcStoreProxyHandler(req, res);
  });
  app.use('/api/wc-orders', (req: Request, res: Response) => {
    void wcOrdersProxyHandler(req, res);
  });
  app.use('/api/wc-auth', (req: Request, res: Response) => {
    void wcAuthProxyHandler(req, res);
  });
  const wcAdminExpressHandler = createWcAdminHandler(() => true);
  app.use('/api/wc-admin', requireAdminStrict, (req: Request, res: Response) => {
    void wcAdminExpressHandler(req, res);
  });
  app.use(
    express.json({
      limit: '4mb',
      verify: (req: Request & { rawBody?: Buffer }, _res, buf) => {
        if (
          req.originalUrl?.startsWith('/api/woocommerce/webhook') ||
          req.originalUrl?.startsWith('/api/webhooks/woocommerce')
        ) {
          req.rawBody = Buffer.from(buf);
        }
      },
    })
  );

  const orderStreamClients = new Set<Response>();
  const broadcastOrderEvent = (
    eventName:
      | 'order:created'
      | 'order:updated'
      | 'product:updated'
      | 'product:deleted'
      | 'review:created'
      | 'review:deleted'
      | 'affiliate:updated'
      | 'affiliate:click',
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

  let wooController: ReturnType<typeof registerWooCommerceRoutes> | null = null;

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

  app.get('/api/auth/me', async (req: Request, res: Response) => {
    const header = req.headers.authorization;
    const token = header && header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
    const verified = verifySessionToken(token);
    if (verified) {
      return res.json({ user: verified });
    }
    const supaAdmin = await verifyAdminBearer(req);
    if (supaAdmin) {
      return res.json({ user: { ...supaAdmin, role: 'admin' } });
    }
    return res.status(401).json({ error: 'Invalid or expired session.' });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      revokedTokens.add(header.slice('Bearer '.length).trim());
    }
    return res.json({ ok: true });
  });

  /* --------------------------- PUBLIC STORE ROUTES ------------------------ */
  const dummySeedIds = new Set(ALL_PRODUCTS.map((p) => p.id));

  app.get('/api/products', (req: Request, res: Response) => {
    const realOnly = req.query.realOnly === '1' || req.query.realOnly === 'true';
    const rows = db.prepare('SELECT * FROM products ORDER BY created_at ASC').all() as Record<
      string,
      unknown
    >[];
    const mapped = rows.map(rowToProduct);
    const products = realOnly ? mapped.filter((p) => !dummySeedIds.has(p.id)) : mapped;
    return res.json({ products });
  });

  app.get('/api/settings', (_req: Request, res: Response) => {
    return res.json({ settings: getStoreConfig() });
  });

  /* --------------------------- AFFILIATE PRODUCTS ROUTES ------------------ */
  const syncAffiliateListIntoStoreConfig = () => {
    const currentCfg = getStoreConfig();
    const activeAffiliateList = listAffiliateProducts(false);
    const nextCfg: StoreConfig = {
      ...currentCfg,
      affiliateProducts: activeAffiliateList,
      updatedAt: new Date().toISOString(),
    };
    db.prepare(
      'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
    ).run('store_config', JSON.stringify(nextCfg));
    return activeAffiliateList;
  };

  app.get('/api/affiliate-products', async (req: Request, res: Response) => {
    await syncCustomAffiliateProductsFromSupabase();
    const includeInactive = req.query.includeInactive === '1' || req.query.includeInactive === 'true';
    const country = typeof req.query.country === 'string' ? req.query.country.trim() : undefined;
    const currency = typeof req.query.currency === 'string' ? req.query.currency.trim() : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
    return res.json({
      ok: true,
      affiliateProducts: listAffiliateProducts(includeInactive, { country, currency, category }),
      deletedAffiliateIds: getDeletedAffiliateIds(),
    });
  });

  app.post('/api/affiliate-products', requireAdminStrict, (req: Request, res: Response) => {
    const body = (req.body || {}) as Partial<AffiliateProduct>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const supplierName = typeof body.supplierName === 'string' ? body.supplierName.trim() : '';
    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim()
        : 'Health & Wellness';
    const country =
      typeof body.country === 'string' && body.country.trim() ? body.country.trim() : 'Pakistan';
    const currency =
      typeof body.currency === 'string' && body.currency.trim()
        ? body.currency.trim().toUpperCase().slice(0, 6)
        : 'PKR';
    const descriptionText =
      typeof body.description === 'string'
        ? body.description.trim()
        : typeof body.shortDescription === 'string'
        ? body.shortDescription.trim()
        : '';
    const price = Number(body.price);
    const originalPrice =
      body.originalPrice != null && String(body.originalPrice).trim() !== ''
        ? Number(body.originalPrice)
        : undefined;
    const rawTrackingUrl = typeof body.trackingUrl === 'string' ? body.trackingUrl.trim() : '';
    const trackingUrl = rawTrackingUrl ? sanitizeTrackingExternalUrl(rawTrackingUrl) : '';
    const isDemo = trackingUrl ? body.isDemo === true : true;
    const rawImage =
      typeof body.image === 'string' && body.image.trim()
        ? body.image.trim()
        : '/src/assets/images/best_pure_shilajit_1798115738409.jpg';
    const image = normalizeImageValue(rawImage);

    if (!name || !supplierName || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        error: 'Product name, supplier name, and a valid price are required.',
      });
    }
    if (rawTrackingUrl && !trackingUrl) {
      return res.status(400).json({
        error: 'Please enter a valid affiliate tracking URL (e.g. https://www.daraz.pk/...).',
      });
    }
    if (!rawTrackingUrl && body.isDemo === false) {
      return res.status(400).json({
        error: 'A genuine affiliate tracking URL is required for live products.',
      });
    }
    if (!image) {
      return res.status(400).json({ error: 'Please provide a valid product image URL or upload.' });
    }

    const now = new Date().toISOString();
    const id =
      typeof body.id === 'string' && body.id.trim()
        ? body.id.trim()
        : `aff-${crypto.randomUUID().slice(0, 8)}`;

    db.prepare(
      `INSERT INTO affiliate_products
       (id, name, description, price, original_price, currency, country, image, supplier_name, tracking_url, category, short_description, is_demo, is_featured_on_home, is_active, clicks_count, last_clicked_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, '', ?, ?)`
    ).run(
      id,
      name,
      descriptionText,
      price,
      originalPrice != null && Number.isFinite(originalPrice) && originalPrice > price ? originalPrice : null,
      currency,
      country,
      image,
      supplierName,
      trackingUrl || '',
      category,
      descriptionText,
      isDemo ? 1 : 0,
      body.isFeaturedOnHome !== false ? 1 : 0,
      body.isActive !== false ? 1 : 0,
      now,
      now
    );

    const prevDeleted = getDeletedAffiliateIds();
    if (prevDeleted.includes(id)) {
      saveDeletedAffiliateIds(prevDeleted.filter((delId) => delId !== id));
    }
    const createdRow = db.prepare('SELECT * FROM affiliate_products WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    const created = rowToAffiliateProduct(createdRow);
    const activeList = syncAffiliateListIntoStoreConfig();
    broadcastOrderEvent('affiliate:updated', { affiliateProducts: activeList });
    return res.status(201).json({
      ok: true,
      affiliateProduct: created,
      affiliateProducts: listAffiliateProducts(true),
      deletedAffiliateIds: getDeletedAffiliateIds(),
    });
  });

  app.put('/api/affiliate-products/:id', requireAdminStrict, (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const existingRow = db.prepare('SELECT * FROM affiliate_products WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existingRow) {
      return res.status(404).json({ error: 'Affiliate product not found.' });
    }
    const prev = rowToAffiliateProduct(existingRow);
    const body = (req.body || {}) as Partial<AffiliateProduct>;

    const name = typeof body.name === 'string' ? body.name.trim() : prev.name;
    const supplierName =
      typeof body.supplierName === 'string' ? body.supplierName.trim() : prev.supplierName;
    const category =
      typeof body.category === 'string' && body.category.trim() ? body.category.trim() : prev.category;
    const country =
      typeof body.country === 'string' && body.country.trim() ? body.country.trim() : prev.country;
    const currency =
      typeof body.currency === 'string' && body.currency.trim()
        ? body.currency.trim().toUpperCase().slice(0, 6)
        : prev.currency;
    const descriptionText =
      typeof body.description === 'string'
        ? body.description.trim()
        : typeof body.shortDescription === 'string'
        ? body.shortDescription.trim()
        : prev.description || prev.shortDescription || '';
    const price = body.price != null ? Number(body.price) : prev.price;
    const originalPrice =
      body.originalPrice === undefined
        ? prev.originalPrice
        : body.originalPrice != null && String(body.originalPrice).trim() !== ''
        ? Number(body.originalPrice)
        : undefined;
    const rawTrackingUrl =
      body.trackingUrl !== undefined
        ? (typeof body.trackingUrl === 'string' ? body.trackingUrl.trim() : '')
        : (prev.trackingUrl || '').trim();
    const trackingUrl = rawTrackingUrl ? sanitizeTrackingExternalUrl(rawTrackingUrl) : '';
    const nextIsDemo = trackingUrl
      ? body.isDemo === true
      : body.isDemo !== undefined
      ? Boolean(body.isDemo)
      : true;
    const rawImage =
      typeof body.image === 'string' && body.image.trim() ? body.image.trim() : prev.image;
    const image = normalizeImageValue(rawImage);

    if (!name || !supplierName || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        error: 'Product name, supplier name, and a valid price are required.',
      });
    }
    if (rawTrackingUrl && !trackingUrl) {
      return res.status(400).json({
        error: 'Please enter a valid affiliate tracking URL (e.g. https://www.daraz.pk/...).',
      });
    }
    if (!rawTrackingUrl && body.isDemo === false) {
      return res.status(400).json({
        error: 'A genuine affiliate tracking URL is required for live products.',
      });
    }
    if (!image) {
      return res.status(400).json({ error: 'Please provide a valid product image URL or upload.' });
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE affiliate_products
       SET name = ?, description = ?, price = ?, original_price = ?, currency = ?, country = ?, image = ?, supplier_name = ?, tracking_url = ?, category = ?, short_description = ?, is_demo = ?, is_featured_on_home = ?, is_active = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      name,
      descriptionText,
      price,
      originalPrice != null && Number.isFinite(originalPrice) && originalPrice > price ? originalPrice : null,
      currency,
      country,
      image,
      supplierName,
      trackingUrl || '',
      category,
      descriptionText,
      nextIsDemo ? 1 : 0,
      body.isFeaturedOnHome !== undefined ? (body.isFeaturedOnHome ? 1 : 0) : prev.isFeaturedOnHome ? 1 : 0,
      body.isActive !== undefined ? (body.isActive ? 1 : 0) : prev.isActive !== false ? 1 : 0,
      now,
      id
    );

    const updatedRow = db.prepare('SELECT * FROM affiliate_products WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    const updated = rowToAffiliateProduct(updatedRow);
    const activeList = syncAffiliateListIntoStoreConfig();
    broadcastOrderEvent('affiliate:updated', { affiliateProducts: activeList });
    return res.json({
      ok: true,
      affiliateProduct: updated,
      affiliateProducts: listAffiliateProducts(true),
    });
  });

  app.delete('/api/affiliate-products/:id', requireAdminStrict, (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'Affiliate product ID is required.' });
    }
    const existingRow = db.prepare('SELECT id FROM affiliate_products WHERE id = ?').get(id) as
      | { id: string }
      | undefined;
    if (existingRow) {
      db.prepare('DELETE FROM affiliate_products WHERE id = ?').run(id);
    }
    const nextDeleted = Array.from(new Set([...getDeletedAffiliateIds(), id]));
    saveDeletedAffiliateIds(nextDeleted);
    const activeList = syncAffiliateListIntoStoreConfig();
    broadcastOrderEvent('affiliate:updated', {
      affiliateProducts: activeList,
      deletedAffiliateIds: nextDeleted,
    });
    return res.json({
      ok: true,
      affiliateProducts: listAffiliateProducts(true),
      deletedAffiliateIds: nextDeleted,
    });
  });

  app.post('/api/affiliate-clicks', (req: Request, res: Response) => {
    const body = (req.body || {}) as { productId?: unknown; sourcePage?: unknown };
    const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
    if (!productId) {
      return res.status(400).json({ error: 'Affiliate product ID is required.' });
    }

    const row = db
      .prepare('SELECT * FROM affiliate_products WHERE id = ? AND is_active = 1')
      .get(productId) as Record<string, unknown> | undefined;
    if (!row) {
      return res.status(404).json({ error: 'Affiliate product not found.' });
    }

    const product = rowToAffiliateProduct(row);
    if (product.isDemo || !sanitizeTrackingExternalUrl(product.trackingUrl)) {
      return res.status(400).json({
        error: 'Demo products have Buy Now disabled until a genuine affiliate tracking URL is added.',
      });
    }
    const rawSource = typeof body.sourcePage === 'string' ? body.sourcePage.trim().toLowerCase() : '';
    const sourcePage = ['homepage', 'affiliate-store', 'admin-preview'].includes(rawSource)
      ? rawSource
      : 'affiliate-store';
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 240);
    const now = new Date().toISOString();
    const clickId = `clk-${crypto.randomUUID().slice(0, 12)}`;

    db.prepare(
      `INSERT INTO affiliate_clicks
       (id, product_id, product_name, supplier_name, country, currency, category, tracking_url, source_page, user_agent, clicked_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      clickId,
      product.id,
      product.name,
      product.supplierName,
      product.country || 'Pakistan',
      product.currency || 'PKR',
      product.category || 'Health & Wellness',
      product.trackingUrl,
      sourcePage,
      userAgent,
      now
    );

    db.prepare(
      'UPDATE affiliate_products SET clicks_count = COALESCE(clicks_count, 0) + 1, last_clicked_at = ? WHERE id = ?'
    ).run(now, product.id);

    const updated = db
      .prepare('SELECT clicks_count, last_clicked_at FROM affiliate_products WHERE id = ?')
      .get(product.id) as { clicks_count: number; last_clicked_at: string } | undefined;

    broadcastOrderEvent('affiliate:click', {
      productId: product.id,
      clickCount: Number(updated?.clicks_count || 1),
      lastClickedAt: updated?.last_clicked_at || now,
    });

    return res.status(201).json({
      ok: true,
      clickId,
      productId: product.id,
      clickCount: Number(updated?.clicks_count || 1),
      lastClickedAt: updated?.last_clicked_at || now,
    });
  });

  app.get('/api/affiliate-clicks/report', requireAdminStrict, (_req: Request, res: Response) => {
    const now = Date.now();
    const todayPrefix = new Date(now).toISOString().slice(0, 10);
    const sevenDaysAgoIso = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();

    const totalsRow = db
      .prepare(
        `SELECT
          COUNT(*) as totalClicks,
          SUM(CASE WHEN substr(clicked_at, 1, 10) = ? THEN 1 ELSE 0 END) as clicksToday,
          SUM(CASE WHEN clicked_at >= ? THEN 1 ELSE 0 END) as clicksLast7Days,
          COUNT(DISTINCT product_id) as trackedProductsCount
         FROM affiliate_clicks`
      )
      .get(todayPrefix, sevenDaysAgoIso) as Record<string, unknown>;

    const byProductRows = db
      .prepare(
        `SELECT
          ap.id as productId,
          ap.name as productName,
          ap.supplier_name as supplierName,
          ap.country as country,
          ap.currency as currency,
          ap.category as category,
          ap.price as price,
          COALESCE(ap.clicks_count, 0) as clicks,
          ap.last_clicked_at as lastClickedAt
         FROM affiliate_products ap
         ORDER BY clicks DESC, ap.created_at DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const byCountryRows = db
      .prepare(
        `SELECT country, COUNT(*) as clicks
         FROM affiliate_clicks
         GROUP BY country
         ORDER BY clicks DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const byCategoryRows = db
      .prepare(
        `SELECT category, COUNT(*) as clicks
         FROM affiliate_clicks
         GROUP BY category
         ORDER BY clicks DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const bySupplierRows = db
      .prepare(
        `SELECT supplier_name as supplierName, COUNT(*) as clicks
         FROM affiliate_clicks
         GROUP BY supplier_name
         ORDER BY clicks DESC`
      )
      .all() as Array<Record<string, unknown>>;

    const recentRows = db
      .prepare(
        `SELECT id, product_id as productId, product_name as productName, supplier_name as supplierName,
                country, currency, category, source_page as sourcePage, clicked_at as clickedAt
         FROM affiliate_clicks
         ORDER BY clicked_at DESC
         LIMIT 50`
      )
      .all() as Array<Record<string, unknown>>;

    const report: AffiliateClickReport = {
      totalClicks: Number(totalsRow?.totalClicks || 0),
      clicksToday: Number(totalsRow?.clicksToday || 0),
      clicksLast7Days: Number(totalsRow?.clicksLast7Days || 0),
      trackedProductsCount: Number(totalsRow?.trackedProductsCount || 0),
      byProduct: byProductRows.map((r) => ({
        productId: String(r.productId || ''),
        productName: String(r.productName || ''),
        supplierName: String(r.supplierName || ''),
        country: String(r.country || 'Pakistan'),
        currency: String(r.currency || 'PKR'),
        category: String(r.category || 'Health & Wellness'),
        price: Number(r.price || 0),
        clicks: Number(r.clicks || 0),
        lastClickedAt: r.lastClickedAt ? String(r.lastClickedAt) : undefined,
      })),
      byCountry: byCountryRows.map((r) => ({
        country: String(r.country || 'International'),
        clicks: Number(r.clicks || 0),
      })),
      byCategory: byCategoryRows.map((r) => ({
        category: String(r.category || 'Other'),
        clicks: Number(r.clicks || 0),
      })),
      bySupplier: bySupplierRows.map((r) => ({
        supplierName: String(r.supplierName || 'Partner'),
        clicks: Number(r.clicks || 0),
      })),
      recentClicks: recentRows.map((r) => ({
        id: String(r.id || ''),
        productId: String(r.productId || ''),
        productName: String(r.productName || ''),
        supplierName: String(r.supplierName || ''),
        country: String(r.country || 'Pakistan'),
        currency: String(r.currency || 'PKR'),
        category: String(r.category || 'Health & Wellness'),
        sourcePage: String(r.sourcePage || 'affiliate-store'),
        clickedAt: String(r.clickedAt || ''),
      })),
    };

    return res.json({ ok: true, report });
  });

  const normReviewProdId = (id: string) => id.trim().toLowerCase().replace(/^wc-/, '');
  const cleanReviewText = (raw: unknown) =>
    String(raw || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#0?39;|&#8216;|&#8217;|&#x2018;|&#x2019;|&apos;|&lsquo;|&rsquo;/gi, "'")
      .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/gi, '"')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const fetchWooPublicReviews = async () => {
    const rawUrl = (process.env.WOOCOMMERCE_URL || '').trim().replace(/\/+$/, '');
    const wcBase =
      rawUrl && rawUrl.startsWith('https://') && !rawUrl.includes('.vercel.app')
        ? rawUrl
        : 'https://illustrious-darkviolet-spoonbill-85.hostingersite.com';
    const ck = (process.env.WOOCOMMERCE_CONSUMER_KEY || '').trim();
    const cs = (process.env.WOOCOMMERCE_CONSUMER_SECRET || '').trim();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      let rows: Array<Record<string, unknown>> | null = null;
      if (ck && cs) {
        const auth = `Basic ${Buffer.from(`${ck}:${cs}`).toString('base64')}`;
        const r = await fetch(`${wcBase}/wp-json/wc/v3/products/reviews?per_page=100&status=approved`, {
          headers: { Authorization: auth, Accept: 'application/json' },
          signal: controller.signal,
        });
        if (r.ok) {
          const parsed = (await r.json()) as Array<Record<string, unknown>>;
          if (Array.isArray(parsed)) rows = parsed;
        }
      }
      if (!rows) {
        const storeRes = await fetch(`${wcBase}/wp-json/wc/store/v1/products/reviews?per_page=100`, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (storeRes.ok) {
          const parsed = (await storeRes.json()) as Array<Record<string, unknown>>;
          if (Array.isArray(parsed)) rows = parsed;
        }
      }
      if (!rows) return [];
      return rows.map((row) => ({
        id: `wc-rev-${row.id}`,
        productId: `wc-${row.product_id}`,
        authorName: cleanReviewText(row.reviewer || 'Customer'),
        rating: Math.min(5, Math.max(1, Number(row.rating) || 5)),
        comment: cleanReviewText(row.review),
        verified: Boolean(row.verified ?? true),
        createdAt: String(row.date_created_gmt || row.date_created || new Date().toISOString()),
      }));
    } catch {
      return [];
    } finally {
      clearTimeout(timer);
    }
  };

  app.get('/api/reviews', async (req: Request, res: Response) => {
    const productId = typeof req.query.productId === 'string' ? req.query.productId.trim() : '';
    const rows = db.prepare('SELECT * FROM reviews ORDER BY created_at DESC LIMIT 200').all() as Record<
      string,
      unknown
    >[];
    const localReviews = rows.map((r) => ({
      id: String(r.id),
      productId: String(r.product_id),
      authorName: cleanReviewText(r.author_name),
      rating: Number(r.rating),
      comment: cleanReviewText(r.comment),
      verified: Boolean(r.verified),
      createdAt: String(r.created_at),
    }));

    const wcReviews = await fetchWooPublicReviews();
    const deletedReviewSet = new Set(getDeletedReviewIds());
    const emailRe = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
    const seen = new Set<string>();
    const combined = [];

    for (const r of [...localReviews, ...wcReviews]) {
      if (deletedReviewSet.has(r.id)) continue;
      if (r.authorName.trim().length < 2 || r.comment.trim().length < 4) continue;
      if (emailRe.test(r.authorName) || emailRe.test(r.comment)) continue;
      if (productId && normReviewProdId(r.productId) !== normReviewProdId(productId)) continue;
      const sig = `${normReviewProdId(r.productId)}::${r.authorName.toLowerCase()}::${r.comment.toLowerCase()}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      combined.push(r);
    }

    combined.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return res.json({ ok: true, reviews: combined, deletedReviewIds: Array.from(deletedReviewSet) });
  });

  app.post('/api/reviews', async (req: Request, res: Response) => {
    const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
    const authorName = cleanReviewText(req.body?.authorName);
    const comment = cleanReviewText(req.body?.comment);
    const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating) || 5)));

    if (!productId || authorName.length < 2 || comment.length < 4) {
      return res.status(400).json({
        error: 'Please enter your name, select a product, and write a brief feedback message.',
      });
    }
    if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(authorName) || authorName.includes('@')) {
      return res.status(400).json({ error: 'Please enter a display name instead of an email address.' });
    }
    if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(comment)) {
      return res.status(400).json({ error: 'Please avoid posting email addresses in public reviews.' });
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

    const normId = normReviewProdId(productId);
    const matchingStats = db
      .prepare('SELECT rating FROM reviews WHERE LOWER(REPLACE(product_id, ?, ?)) = LOWER(?)')
      .all('wc-', '', normId) as Array<{ rating: number }>;
    const cnt = matchingStats.length || 1;
    const avg =
      matchingStats.length > 0
        ? matchingStats.reduce((sum, item) => sum + (Number(item.rating) || 5), 0) / cnt
        : rating;

    db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ? OR id = ?').run(
      Number(avg.toFixed(1)),
      cnt,
      productId,
      `wc-${normId}`
    );

    // Optional background write-through to WooCommerce REST API when configured
    const rawUrl = (process.env.WOOCOMMERCE_URL || '').trim().replace(/\/+$/, '');
    const wcBase =
      rawUrl && rawUrl.startsWith('https://') && !rawUrl.includes('.vercel.app')
        ? rawUrl
        : 'https://illustrious-darkviolet-spoonbill-85.hostingersite.com';
    const ck = (process.env.WOOCOMMERCE_CONSUMER_KEY || '').trim();
    const cs = (process.env.WOOCOMMERCE_CONSUMER_SECRET || '').trim();
    if (ck && cs && /^\d+$/.test(normId)) {
      const hash = crypto.createHash('sha256').update(`${authorName}-${Date.now()}`).digest('hex').slice(0, 10);
      fetch(`${wcBase}/wp-json/wc/v3/products/reviews`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${ck}:${cs}`).toString('base64')}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          product_id: Number(normId),
          review: comment,
          reviewer: authorName,
          reviewer_email: `customer+${hash}@kararmatab.com`,
          rating,
          status: 'approved',
          verified: true,
        }),
      }).catch(() => {});
    }

    broadcastOrderEvent('review:created', { productId, review });
    return res.status(201).json({ ok: true, review });
  });

  app.delete('/api/reviews/:id', requireAdminStrict, async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'Review ID is required.' });
    }

    const existing = db.prepare('SELECT id, product_id FROM reviews WHERE id = ?').get(id) as
      | { id: string; product_id: string }
      | undefined;
    if (existing) {
      db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
    }

    let wcDeleted = false;
    const wcMatch = /^wc-rev-(\d+)$/i.exec(id);
    if (wcMatch) {
      const wcReviewId = wcMatch[1];
      const rawUrl = (process.env.WOOCOMMERCE_URL || '').trim().replace(/\/+$/, '');
      const wcBase =
        rawUrl && rawUrl.startsWith('https://') && !rawUrl.includes('.vercel.app')
          ? rawUrl
          : 'https://illustrious-darkviolet-spoonbill-85.hostingersite.com';
      const ck = (process.env.WOOCOMMERCE_CONSUMER_KEY || '').trim();
      const cs = (process.env.WOOCOMMERCE_CONSUMER_SECRET || '').trim();
      if (ck && cs) {
        try {
          const r = await fetch(`${wcBase}/wp-json/wc/v3/products/reviews/${wcReviewId}?force=true`, {
            method: 'DELETE',
            headers: {
              Authorization: `Basic ${Buffer.from(`${ck}:${cs}`).toString('base64')}`,
              Accept: 'application/json',
            },
          });
          wcDeleted = r.ok;
        } catch {
          wcDeleted = false;
        }
      }
    }

    const nextDeleted = Array.from(new Set([...getDeletedReviewIds(), id]));
    saveDeletedReviewIds(nextDeleted);
    broadcastOrderEvent('review:deleted', { id, deletedReviewIds: nextDeleted });
    return res.json({
      ok: true,
      id,
      wcDeleted,
      deletedReviewIds: nextDeleted,
    });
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
    if (wooController) {
      wooController.pushOrderToWooIfConfigured({
        order_id: orderId,
        customer_name: customerName,
        email: createdOrder.email,
        phone,
        country: createdOrder.country,
        city,
        address,
        postal_code: createdOrder.postalCode,
        shipping_method: createdOrder.shippingMethod,
        payment_method: createdOrder.paymentMethod,
        subtotal: createdOrder.subtotal,
        discount: createdOrder.discount,
        tax: createdOrder.tax,
        shipping_fee: createdOrder.shippingFee,
        total: createdOrder.total,
        coupon_code: createdOrder.couponCode,
        items_json: JSON.stringify(items),
        status: createdOrder.status,
        created_at: createdAt,
      });
    }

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
  app.post('/api/products', requireAdmin, async (req: Request, res: Response) => {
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
      image: body.image?.trim() || '/images/cat-pure-herbs.png',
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
    const wcSync = wooController ? await wooController.pushProductToWooIfConfigured(product) : null;
    if (wcSync?.ok && wcSync.wcId && /^\d+$/.test(wcSync.wcId)) {
      product.wcProductId = Number(wcSync.wcId);
    }
    return res.status(201).json({ product, wcSync });
  });

  app.put('/api/products/:id', requireAdmin, async (req: Request, res: Response) => {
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
    const wcSync = wooController ? await wooController.pushProductToWooIfConfigured(updated) : null;
    if (wcSync?.ok && wcSync.wcId && /^\d+$/.test(wcSync.wcId)) {
      updated.wcProductId = Number(wcSync.wcId);
    }
    return res.json({ product: updated, wcSync });
  });

  app.delete('/api/products/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    const prev = existing ? rowToProduct(existing) : null;
    const wcIdHint = prev?.wcProductId || (id.startsWith('wc-') && /^\d+$/.test(id.slice(3)) ? Number(id.slice(3)) : undefined);
    const wcSync = wooController
      ? await wooController.deleteProductInWooIfConfigured(id, wcIdHint)
      : null;
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    return res.json({ ok: true, wcSync });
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
          image: isValidUrlOrLocalPath(raw.image) ? raw.image : '/src/assets/images/best_pure_shilajit_1798115738409.jpg',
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
    const allowed: readonly string[] = WC_STATUS_LIST;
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
      topMarqueeText:
        typeof incoming.topMarqueeText === 'string'
          ? incoming.topMarqueeText.trim().slice(0, 240)
          : current.topMarqueeText,
      topMarqueeEnabled:
        typeof incoming.topMarqueeEnabled === 'boolean'
          ? incoming.topMarqueeEnabled
          : current.topMarqueeEnabled,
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
      affiliateProducts: Array.isArray(incoming.affiliateProducts)
        ? incoming.affiliateProducts
        : current.affiliateProducts || listAffiliateProducts(false),
      updatedAt: incoming.updatedAt || new Date().toISOString(),
    };
    db.prepare(
      'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
    ).run('store_config', JSON.stringify(merged));
    return res.json({ settings: merged });
  });

  function slugifyServerBlog(input: string): string {
    return String(input || '')
      .toLowerCase()
      .trim()
      .replace(/['"`’‘]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 90);
  }

  function normalizePktSchedule(raw?: string): string {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}:00+05:00`;
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}+05:00`;
    const ms = Date.parse(trimmed);
    return Number.isNaN(ms) ? '' : new Date(ms).toISOString();
  }

  function sanitizeBlogHtmlServer(rawHtml: string): string {
    const input = String(rawHtml || '').trim();
    if (!input) return '';
    const allowedTags = new Set([
      'h1', 'h2', 'h3', 'h4', 'p', 'br', 'hr',
      'strong', 'b', 'em', 'i', 'u', 's',
      'ul', 'ol', 'li', 'a', 'img', 'blockquote',
      'div', 'span', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'details', 'summary', 'pre', 'code', 'figure', 'figcaption',
    ]);
    // 1. Strip dangerous tags AND their inner contents
    let cleaned = input.replace(
      /<\s*(script|style|iframe|object|embed|svg|math|form|input|textarea|select|button|noscript|template)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
      ''
    );
    cleaned = cleaned.replace(
      /<\s*(script|style|iframe|object|embed|input|link|meta|base|svg|math|form|button)[^>]*\/?\s*>/gi,
      ''
    );
    // 2. Allowlist tags and safe attributes only
    cleaned = cleaned.replace(/<\s*(\/?)\s*([a-zA-Z0-9-]+)([^>]*)>/g, (_m, slash, tagRaw, attrsRaw) => {
      const tag = String(tagRaw).toLowerCase();
      if (!allowedTags.has(tag)) return '';
      if (slash) return `</${tag}>`;
      const isSelfClose = tag === 'br' || tag === 'hr' || tag === 'img';
      const safeAttrs: string[] = [];
      const attrRegex = /([a-zA-Z0-9-:]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
      let match: RegExpExecArray | null;
      while ((match = attrRegex.exec(String(attrsRaw || ''))) !== null) {
        const attrName = match[1].toLowerCase();
        const attrVal = (match[2] ?? match[3] ?? match[4] ?? '').trim();
        if (attrName.startsWith('on') || attrName === 'style' || attrName === 'srcdoc') continue;
        if (attrName === 'class') {
          const safeClass = attrVal.replace(/[^a-zA-Z0-9_\-:\/\[\]#.\s]/g, '').slice(0, 320);
          if (safeClass) safeAttrs.push(`class="${safeClass}"`);
        } else if (tag === 'a' && attrName === 'href') {
          const ok =
            attrVal.startsWith('/') ||
            attrVal.startsWith('#') ||
            /^https?:\/\//i.test(attrVal) ||
            /^mailto:/i.test(attrVal) ||
            /^tel:/i.test(attrVal);
          if (ok) {
            const escaped = attrVal.replace(/"/g, '&quot;');
            safeAttrs.push(`href="${escaped}"`);
            if (/^https?:\/\//i.test(attrVal)) safeAttrs.push('rel="noopener noreferrer"');
          }
        } else if (tag === 'a' && attrName === 'target' && (attrVal === '_blank' || attrVal === '_self')) {
          safeAttrs.push(`target="${attrVal}"`);
        } else if (tag === 'img' && attrName === 'src') {
          const ok =
            attrVal.startsWith('/') ||
            /^https?:\/\//i.test(attrVal) ||
            /^data:image\/(png|jpe?g|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(attrVal);
          if (ok) safeAttrs.push(`src="${attrVal.replace(/"/g, '&quot;')}"`);
        } else if (
          (tag === 'img' && ['alt', 'title', 'width', 'height', 'loading'].includes(attrName)) ||
          (tag === 'div' && ['data-block', 'data-product-id'].includes(attrName)) ||
          ((tag === 'td' || tag === 'th') && ['colspan', 'rowspan'].includes(attrName)) ||
          (tag === 'a' && attrName === 'title')
        ) {
          safeAttrs.push(`${attrName}="${attrVal.replace(/"/g, '&quot;').slice(0, 300)}"`);
        }
      }
      return `<${tag}${safeAttrs.length ? ' ' + safeAttrs.join(' ') : ''}${isSelfClose ? ' /' : ''}>`;
    });
    return cleaned.slice(0, 120000);
  }

  function isServerBlogPublic(row: Record<string, unknown>): boolean {
    const status = String(row.status || 'published').toLowerCase();
    if (status === 'draft') return false;
    if (status === 'scheduled') {
      const sched = String(row.scheduled_at || '').trim();
      if (!sched) return false;
      const ms = Date.parse(sched);
      if (Number.isNaN(ms)) return false;
      return ms <= Date.now();
    }
    return true;
  }

  function mapServerBlogRow(r: Record<string, unknown>) {
    const summary = String(r.excerpt || r.summary || '');
    const statusRaw = String(r.status || 'published').toLowerCase();
    const status = statusRaw === 'draft' || statusRaw === 'scheduled' ? statusRaw : 'published';
    const rawContent = safeJsonParse<string[]>(r.content_json, []);
    const slug = String(r.slug || '').trim() || slugifyServerBlog(String(r.title || r.id || ''));
    return {
      id: String(r.id),
      title: String(r.title),
      slug,
      excerpt: summary,
      summary,
      author: String(r.author || 'Karar Matab Editorial'),
      readTime: String(r.read_time || '4 min read'),
      category: String(r.category || "Men's Vitality"),
      content: rawContent,
      contentHtml: String(r.content_html || ''),
      relatedProductId: String(r.related_product_id || ''),
      status,
      scheduledAt: String(r.scheduled_at || ''),
      coverImage: String(r.cover_image || ''),
      seoKeywords: String(r.seo_keywords || ''),
      tags: String(r.tags || ''),
      metaTitle: String(r.meta_title || ''),
      metaDescription: String(r.meta_description || ''),
      canonicalUrl: String(r.canonical_url || ''),
      robotsMeta: String(r.robots_meta || 'index, follow'),
      ogImage: String(r.og_image || ''),
      displayPage: String(r.display_page || 'everywhere'),
      displaySection: String(r.display_section || 'any'),
      featureOn: safeJsonParse<string[]>(r.feature_on_json, []),
      showInRelated: r.show_in_related === undefined ? true : Boolean(r.show_in_related),
      isFeatured: Boolean(r.is_featured),
      viewsCount: Number(r.views_count || 0),
      commentsCount: (() => {
        try {
          const row = db
            .prepare("SELECT COUNT(*) as cnt FROM blog_comments WHERE blog_id = ? AND status = 'approved'")
            .get(String(r.id)) as { cnt: number } | undefined;
          return Number(row?.cnt || 0);
        } catch {
          return 0;
        }
      })(),
      createdAt: String(r.created_at || ''),
      updatedAt: String(r.updated_at || r.created_at || ''),
    };
  }

  function extractServerParagraphs(html: string): string[] {
    return String(html || '')
      .replace(/<\/(p|h1|h2|h3|h4|li|blockquote|div|summary)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .split(/\n+/)
      .map((line) => line.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .slice(0, 40);
  }

  function upsertServerBlog(req: Request, res: Response, forcedId?: string) {
    const body = (req.body || {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const excerptRaw =
      typeof body.excerpt === 'string' && body.excerpt.trim()
        ? body.excerpt.trim()
        : typeof body.summary === 'string'
        ? body.summary.trim()
        : '';
    const author =
      typeof body.author === 'string' && body.author.trim()
        ? body.author.trim()
        : 'Karar Matab Editorial';
    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim()
        : "Men's Vitality";

    if (!title) {
      return res.status(400).json({ error: 'Post title is required.' });
    }
    if (!excerptRaw) {
      return res.status(400).json({ error: 'Excerpt (short summary) is required.' });
    }

    const id =
      forcedId ||
      (typeof body.id === 'string' && body.id.trim()
        ? body.id.trim().replace(/[^a-zA-Z0-9_-]/g, '')
        : `blog-${Date.now()}`);

    const rawSlug = typeof body.slug === 'string' && body.slug.trim() ? body.slug.trim() : title;
    const slug = slugifyServerBlog(rawSlug) || slugifyServerBlog(id);

    const existingSlug = db
      .prepare('SELECT id FROM blogs WHERE LOWER(slug) = LOWER(?) AND id != ? LIMIT 1')
      .get(slug, id) as { id: string } | undefined;
    if (existingSlug) {
      return res.status(409).json({
        error: `Slug "${slug}" is already used by another post. Please choose a unique slug.`,
      });
    }

    const statusInput = String(body.status || 'draft').toLowerCase();
    const status: 'draft' | 'published' | 'scheduled' =
      statusInput === 'published' || statusInput === 'scheduled' ? statusInput : 'draft';
    const scheduledAt = normalizePktSchedule(
      typeof body.scheduledAt === 'string' ? body.scheduledAt : ''
    );
    if (status === 'scheduled' && !scheduledAt) {
      return res.status(400).json({ error: 'Please select a valid schedule date & time (PKT).' });
    }

    const rawHtml = typeof body.contentHtml === 'string' ? body.contentHtml : '';
    const contentHtml = sanitizeBlogHtmlServer(rawHtml);
    const bodyContent = Array.isArray(body.content)
      ? body.content.map((p) => String(p).trim()).filter(Boolean)
      : [];
    const content =
      bodyContent.length > 0
        ? bodyContent
        : contentHtml
        ? extractServerParagraphs(contentHtml)
        : [excerptRaw];

    const plainLen = (contentHtml || content.join(' '))
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(Boolean).length;
    const computedReadTime = `${Math.max(1, Math.round(plainLen / 180))} min read`;
    const readTime =
      typeof body.readTime === 'string' && body.readTime.trim()
        ? body.readTime.trim()
        : computedReadTime;

    const coverImageRaw = typeof body.coverImage === 'string' ? body.coverImage.trim() : '';
    const coverImage =
      !coverImageRaw ||
      coverImageRaw.startsWith('/') ||
      /^https?:\/\//i.test(coverImageRaw) ||
      /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(coverImageRaw)
        ? coverImageRaw
        : '';

    const ogImageRaw = typeof body.ogImage === 'string' ? body.ogImage.trim() : '';
    const ogImage =
      !ogImageRaw ||
      ogImageRaw.startsWith('/') ||
      /^https?:\/\//i.test(ogImageRaw) ||
      /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(ogImageRaw)
        ? ogImageRaw
        : '';

    const relatedProductId =
      typeof body.relatedProductId === 'string' ? body.relatedProductId.trim().slice(0, 100) : '';
    const seoKeywords =
      typeof body.seoKeywords === 'string' ? body.seoKeywords.trim().slice(0, 400) : '';
    const tags = typeof body.tags === 'string' ? body.tags.trim().slice(0, 400) : '';
    const metaTitle =
      typeof body.metaTitle === 'string' ? body.metaTitle.trim().slice(0, 100) : '';
    const metaDescription =
      typeof body.metaDescription === 'string' ? body.metaDescription.trim().slice(0, 220) : '';
    const canonicalUrl =
      typeof body.canonicalUrl === 'string' ? body.canonicalUrl.trim().slice(0, 300) : '';
    const robotsMeta =
      typeof body.robotsMeta === 'string' && body.robotsMeta.trim()
        ? body.robotsMeta.trim().slice(0, 60)
        : 'index, follow';
    const displayPage =
      typeof body.displayPage === 'string' && body.displayPage.trim()
        ? body.displayPage.trim().slice(0, 60)
        : 'everywhere';
    const displaySection =
      typeof body.displaySection === 'string' && body.displaySection.trim()
        ? body.displaySection.trim().slice(0, 60)
        : 'any';
    const featureOn = Array.isArray(body.featureOn)
      ? body.featureOn.map((f) => String(f).trim()).filter(Boolean).slice(0, 12)
      : [];
    const showInRelated = body.showInRelated === undefined ? 1 : body.showInRelated ? 1 : 0;
    const isFeatured = body.isFeatured ? 1 : 0;

    const existingRow = db.prepare('SELECT created_at FROM blogs WHERE id = ?').get(id) as
      | { created_at: string }
      | undefined;
    const nowIso = new Date().toISOString();
    const createdAt = existingRow?.created_at || nowIso;

    db.prepare(`
      INSERT INTO blogs (
        id, title, slug, excerpt, author, read_time, category, summary,
        content_json, content_html, related_product_id, status, scheduled_at,
        cover_image, seo_keywords, tags, meta_title, meta_description,
        canonical_url, robots_meta, og_image, display_page, display_section,
        feature_on_json, show_in_related, is_featured, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        slug = excluded.slug,
        excerpt = excluded.excerpt,
        author = excluded.author,
        read_time = excluded.read_time,
        category = excluded.category,
        summary = excluded.summary,
        content_json = excluded.content_json,
        content_html = excluded.content_html,
        related_product_id = excluded.related_product_id,
        status = excluded.status,
        scheduled_at = excluded.scheduled_at,
        cover_image = excluded.cover_image,
        seo_keywords = excluded.seo_keywords,
        tags = excluded.tags,
        meta_title = excluded.meta_title,
        meta_description = excluded.meta_description,
        canonical_url = excluded.canonical_url,
        robots_meta = excluded.robots_meta,
        og_image = excluded.og_image,
        display_page = excluded.display_page,
        display_section = excluded.display_section,
        feature_on_json = excluded.feature_on_json,
        show_in_related = excluded.show_in_related,
        is_featured = excluded.is_featured,
        updated_at = excluded.updated_at
    `).run(
      id,
      title,
      slug,
      excerptRaw,
      author,
      readTime,
      category,
      excerptRaw,
      JSON.stringify(content),
      contentHtml,
      relatedProductId,
      status,
      scheduledAt,
      coverImage,
      seoKeywords,
      tags,
      metaTitle,
      metaDescription,
      canonicalUrl,
      robotsMeta,
      ogImage,
      displayPage,
      displaySection,
      JSON.stringify(featureOn),
      showInRelated,
      isFeatured,
      createdAt,
      nowIso
    );

    const saved = db.prepare('SELECT * FROM blogs WHERE id = ?').get(id) as Record<string, unknown>;
    return res.status(forcedId ? 200 : 201).json({ blog: mapServerBlogRow(saved) });
  }

  app.get('/api/blogs', async (req: Request, res: Response) => {
    const scope = String(req.query.scope || '').toLowerCase();
    const isAdminScope = scope === 'admin';
    if (isAdminScope) {
      const admin = await verifyAdminBearer(req);
      if (!admin) {
        return res.status(401).json({ error: 'Admin authentication required to view drafts and scheduled posts.' });
      }
    }

    const rows = db
      .prepare('SELECT * FROM blogs ORDER BY is_featured DESC, created_at DESC')
      .all() as Record<string, unknown>[];

    const filtered = isAdminScope ? rows : rows.filter(isServerBlogPublic);
    return res.json({
      blogs: filtered.map(mapServerBlogRow),
    });
  });

  app.post('/api/blogs', requireAdminStrict, (req: Request, res: Response) => {
    try {
      return upsertServerBlog(req, res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create blog post.';
      return res.status(500).json({ error: msg });
    }
  });

  app.put('/api/blogs/:id', requireAdminStrict, (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Blog ID required.' });
    try {
      return upsertServerBlog(req, res, id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update blog post.';
      return res.status(500).json({ error: msg });
    }
  });

  app.delete('/api/blogs/:id', requireAdminStrict, (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Blog ID required.' });
    const existing = db.prepare('SELECT id FROM blogs WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Blog post not found.' });
    db.prepare('DELETE FROM blog_comments WHERE blog_id = ?').run(id);
    db.prepare('DELETE FROM blogs WHERE id = ?').run(id);
    return res.json({ ok: true });
  });

  // In-memory rate limits & helpers for blog views, comments & reactions
  const blogViewThrottle = new Map<string, number>();
  const blogCommentRate = new Map<string, { timestamps: number[] }>();
  const blogReactionThrottle = new Map<string, number>();

  function getClientIp(req: Request): string {
    const xf = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    return xf || req.socket.remoteAddress || 'unknown';
  }

  function hashIp(ip: string): string {
    return crypto.createHash('sha256').update(`km-blog:${ip}`).digest('hex').slice(0, 16);
  }

  function sanitizeCommentPlainText(raw: string, maxLen: number): string {
    return String(raw || '')
      .replace(/<[^>]*>/g, '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
  }

  function mapPublicCommentRow(r: Record<string, unknown>) {
    return {
      id: String(r.id),
      blogId: String(r.blog_id),
      parentId: String(r.parent_id || ''),
      authorName: String(r.author_name || 'Reader'),
      isAdminReply: Boolean(r.is_admin_reply),
      content: String(r.content || ''),
      status: String(r.status || 'pending') as 'pending' | 'approved',
      likes: Number(r.likes || 0),
      dislikes: Number(r.dislikes || 0),
      createdAt: String(r.created_at || ''),
    };
  }

  // Real view increment (rate-limited: 1 count per IP per post per 10 minutes)
  app.post('/api/blogs/:id/view', (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Blog ID required.' });
    const post = db.prepare('SELECT id, status, scheduled_at, views_count FROM blogs WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!post || !isServerBlogPublic(post)) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    const key = `${hashIp(getClientIp(req))}:${id}`;
    const now = Date.now();
    const last = blogViewThrottle.get(key) || 0;
    if (now - last > 10 * 60 * 1000) {
      db.prepare('UPDATE blogs SET views_count = COALESCE(views_count, 0) + 1 WHERE id = ?').run(id);
      blogViewThrottle.set(key, now);
    }
    const updated = db.prepare('SELECT views_count FROM blogs WHERE id = ?').get(id) as
      | { views_count: number }
      | undefined;
    return res.json({ viewsCount: Number(updated?.views_count || 0) });
  });

  // Public approved comments for a post
  app.get('/api/blogs/:id/comments', (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Blog ID required.' });
    const post = db.prepare('SELECT id, status, scheduled_at FROM blogs WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!post || !isServerBlogPublic(post)) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    const rows = db
      .prepare(
        "SELECT id, blog_id, parent_id, author_name, is_admin_reply, content, status, likes, dislikes, created_at FROM blog_comments WHERE blog_id = ? AND status = 'approved' ORDER BY created_at ASC"
      )
      .all(id) as Record<string, unknown>[];
    return res.json({
      comments: rows.map(mapPublicCommentRow),
      total: rows.length,
    });
  });

  // Public submit comment or reply (saved as Pending until admin approves; spam + rate limited)
  app.post('/api/blogs/:id/comments', (req: Request, res: Response) => {
    const blogId = String(req.params.id || '').trim();
    if (!blogId) return res.status(400).json({ error: 'Blog ID required.' });
    const post = db.prepare('SELECT id, status, scheduled_at FROM blogs WHERE id = ?').get(blogId) as
      | Record<string, unknown>
      | undefined;
    if (!post || !isServerBlogPublic(post)) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    // Honeypot anti-spam trap
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return res.status(400).json({ error: 'Comment rejected by spam protection.' });
    }

    const ipKey = hashIp(getClientIp(req));
    const now = Date.now();
    const record = blogCommentRate.get(ipKey) || { timestamps: [] };
    record.timestamps = record.timestamps.filter((t) => now - t < 10 * 60 * 1000);
    if (record.timestamps.length >= 5) {
      return res.status(429).json({ error: 'Too many comments submitted recently. Please wait a few minutes.' });
    }
    const lastTs = record.timestamps[record.timestamps.length - 1] || 0;
    if (now - lastTs < 8 * 1000) {
      return res.status(429).json({ error: 'Please wait a few seconds before posting another comment.' });
    }

    const authorName = sanitizeCommentPlainText(String(body.authorName || ''), 60);
    const authorEmail = sanitizeCommentPlainText(String(body.authorEmail || ''), 120);
    const content = sanitizeCommentPlainText(String(body.content || ''), 1200);
    const parentId = sanitizeCommentPlainText(String(body.parentId || ''), 80);

    if (authorName.length < 2) {
      return res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
    }
    if (content.length < 3) {
      return res.status(400).json({ error: 'Please write a comment (at least 3 characters).' });
    }
    if (authorEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authorEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
    }
    const urlCount = (content.match(/https?:\/\/|www\./gi) || []).length;
    if (urlCount > 2) {
      return res.status(400).json({ error: 'For spam protection, comments may include at most 2 links.' });
    }
    if (parentId) {
      const parent = db
        .prepare("SELECT id FROM blog_comments WHERE id = ? AND blog_id = ? AND status = 'approved'")
        .get(parentId, blogId);
      if (!parent) {
        return res.status(400).json({ error: 'Parent comment not found.' });
      }
    }

    const dup = db
      .prepare(
        'SELECT id FROM blog_comments WHERE blog_id = ? AND ip_hash = ? AND lower(content) = lower(?) AND created_at > ? LIMIT 1'
      )
      .get(blogId, ipKey, content, new Date(now - 2 * 60 * 1000).toISOString());
    if (dup) {
      return res.status(409).json({ error: 'Duplicate comment detected.' });
    }

    const commentId = `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO blog_comments (
        id, blog_id, parent_id, author_name, author_email, is_admin_reply,
        content, status, likes, dislikes, ip_hash, created_at
      ) VALUES (?, ?, ?, ?, ?, 0, ?, 'pending', 0, 0, ?, ?)
    `).run(commentId, blogId, parentId, authorName, authorEmail, content, ipKey, createdAt);

    record.timestamps.push(now);
    blogCommentRate.set(ipKey, record);

    return res.status(201).json({
      ok: true,
      pending: true,
      message: 'Thank you! Your comment has been submitted and is awaiting admin approval.',
    });
  });

  // Public like / dislike reaction on an approved comment (rate-limited per IP per comment)
  app.post('/api/blog-comments/:commentId/react', (req: Request, res: Response) => {
    const commentId = String(req.params.commentId || '').trim();
    const reaction = String((req.body as { reaction?: string })?.reaction || '').toLowerCase();
    if (!commentId || (reaction !== 'like' && reaction !== 'dislike')) {
      return res.status(400).json({ error: 'Valid comment ID and reaction ("like" or "dislike") required.' });
    }
    const existing = db
      .prepare("SELECT id, likes, dislikes FROM blog_comments WHERE id = ? AND status = 'approved'")
      .get(commentId) as { id: string; likes: number; dislikes: number } | undefined;
    if (!existing) {
      return res.status(404).json({ error: 'Comment not found.' });
    }
    const throttleKey = `${hashIp(getClientIp(req))}:${commentId}:${reaction}`;
    const now = Date.now();
    const last = blogReactionThrottle.get(throttleKey) || 0;
    if (now - last < 60 * 60 * 1000) {
      return res.json({ id: existing.id, likes: Number(existing.likes || 0), dislikes: Number(existing.dislikes || 0), alreadyReacted: true });
    }
    const col = reaction === 'like' ? 'likes' : 'dislikes';
    db.prepare(`UPDATE blog_comments SET ${col} = COALESCE(${col}, 0) + 1 WHERE id = ?`).run(commentId);
    blogReactionThrottle.set(throttleKey, now);
    const updated = db
      .prepare('SELECT id, likes, dislikes FROM blog_comments WHERE id = ?')
      .get(commentId) as { id: string; likes: number; dislikes: number };
    return res.json({ id: updated.id, likes: Number(updated.likes || 0), dislikes: Number(updated.dislikes || 0) });
  });

  // Admin: fetch all comments (pending + approved) for a post
  app.get('/api/admin/blogs/:id/comments', requireAdminStrict, (req: Request, res: Response) => {
    const blogId = String(req.params.id || '').trim();
    if (!blogId) return res.status(400).json({ error: 'Blog ID required.' });
    const rows = db
      .prepare(
        'SELECT id, blog_id, parent_id, author_name, author_email, is_admin_reply, content, status, likes, dislikes, created_at FROM blog_comments WHERE blog_id = ? ORDER BY created_at DESC'
      )
      .all(blogId) as Record<string, unknown>[];
    const mapped = rows.map((r) => ({
      ...mapPublicCommentRow(r),
      authorEmail: String(r.author_email || ''),
    }));
    const pending = mapped.filter((c) => c.status === 'pending').length;
    const approved = mapped.filter((c) => c.status === 'approved').length;
    return res.json({
      comments: mapped,
      counts: { total: mapped.length, pending, approved },
    });
  });

  // Admin: approve or revert a comment to pending
  app.patch('/api/admin/blog-comments/:commentId', requireAdminStrict, (req: Request, res: Response) => {
    const commentId = String(req.params.commentId || '').trim();
    const statusRaw = String((req.body as { status?: string })?.status || '').toLowerCase();
    if (!commentId || (statusRaw !== 'approved' && statusRaw !== 'pending')) {
      return res.status(400).json({ error: 'Valid status ("approved" or "pending") required.' });
    }
    const existing = db.prepare('SELECT id FROM blog_comments WHERE id = ?').get(commentId);
    if (!existing) return res.status(404).json({ error: 'Comment not found.' });
    db.prepare('UPDATE blog_comments SET status = ? WHERE id = ?').run(statusRaw, commentId);
    const updated = db
      .prepare('SELECT * FROM blog_comments WHERE id = ?')
      .get(commentId) as Record<string, unknown>;
    return res.json({ comment: { ...mapPublicCommentRow(updated), authorEmail: String(updated.author_email || '') } });
  });

  // Admin: post an official reply (automatically approved)
  app.post('/api/admin/blogs/:id/comments/reply', requireAdminStrict, (req: Request, res: Response) => {
    const blogId = String(req.params.id || '').trim();
    const body = (req.body || {}) as { parentId?: string; content?: string; authorName?: string };
    const parentId = sanitizeCommentPlainText(String(body.parentId || ''), 80);
    const content = sanitizeCommentPlainText(String(body.content || ''), 1200);
    const adminUser = (req as Request & { adminUser?: { name: string; email: string } }).adminUser;
    const authorName = sanitizeCommentPlainText(
      String(body.authorName || adminUser?.name || 'Karar Matab Admin'),
      60
    );
    if (!blogId || !content) {
      return res.status(400).json({ error: 'Reply text is required.' });
    }
    const post = db.prepare('SELECT id FROM blogs WHERE id = ?').get(blogId);
    if (!post) return res.status(404).json({ error: 'Blog post not found.' });
    if (parentId) {
      // Ensure parent comment is approved if admin replies directly to it
      db.prepare("UPDATE blog_comments SET status = 'approved' WHERE id = ? AND blog_id = ?").run(parentId, blogId);
    }
    const replyId = `cmt-adm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO blog_comments (
        id, blog_id, parent_id, author_name, author_email, is_admin_reply,
        content, status, likes, dislikes, ip_hash, created_at
      ) VALUES (?, ?, ?, ?, ?, 1, ?, 'approved', 0, 0, 'admin', ?)
    `).run(replyId, blogId, parentId, authorName, adminUser?.email || '', content, createdAt);
    const saved = db.prepare('SELECT * FROM blog_comments WHERE id = ?').get(replyId) as Record<string, unknown>;
    return res.status(201).json({
      comment: { ...mapPublicCommentRow(saved), authorEmail: String(saved.author_email || '') },
    });
  });

  // Admin: delete a comment and its nested replies
  app.delete('/api/admin/blog-comments/:commentId', requireAdminStrict, (req: Request, res: Response) => {
    const commentId = String(req.params.commentId || '').trim();
    if (!commentId) return res.status(400).json({ error: 'Comment ID required.' });
    const existing = db.prepare('SELECT id FROM blog_comments WHERE id = ?').get(commentId);
    if (!existing) return res.status(404).json({ error: 'Comment not found.' });
    db.prepare('DELETE FROM blog_comments WHERE parent_id = ?').run(commentId);
    db.prepare('DELETE FROM blog_comments WHERE id = ?').run(commentId);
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
Write headline and reasons in ${language}. Keep advice wellness-oriented (non-diagnostic, no cure claims).
If the goal involves pregnancy, children, high fever, chest pain, or chronic medication, include a brief reminder in the headline to consult a qualified physician or Hakeem first.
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
      .slice(-6);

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
        benefits: (p.benefits || []).slice(0, 2),
        description: (p.shortDescription || p.description || '').slice(0, 65),
      });
    }

    for (const item of clientCatalog.slice(0, 25)) {
      if (item && typeof item.id === 'string' && typeof item.name === 'string') {
        mergedMap.set(item.id, {
          id: item.id,
          name: item.name,
          category: String(item.category || 'Unani Herbal'),
          price: Number(item.price) || 0,
          stock: item.stock != null ? Number(item.stock) : 25,
          benefits: Array.isArray(item.benefits) ? item.benefits.slice(0, 2) : [],
          description: String(item.description || '').slice(0, 65),
        });
      }
    }

    const catalogSnapshot = Array.from(mergedMap.values());
    const storeConfig = getStoreConfig();
    const latestUserQuestion =
      [...cleanedMessages].reverse().find((m) => m.role === 'user')?.text || '';

    const queryLower = latestUserQuestion.toLowerCase();
    const queryTokens = queryLower
      .split(/[^a-z0-9\u0600-\u06FF]+/)
      .filter((t) => t.length >= 3);
    const prioritizedCatalog = catalogSnapshot
      .map((p, index) => {
        const hay = `${p.name} ${p.category} ${p.description} ${p.benefits.join(' ')}`.toLowerCase();
        let score = index < 4 ? 1 : 0;
        for (const tok of queryTokens) {
          if (hay.includes(tok)) score += 3;
        }
        return { p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(({ p }) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        price: p.price,
      }));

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

    const systemInstruction = `You are "Karar Matab AI Assistant" for Karar Matab (100% Pure Unani Herbal Care, Pakistan).
Rules:
1. Answer EVERY question directly, accurately, and concisely (2-3 sentences). Never refuse or bounce the user away.
2. Reply in the EXACT language/script of the customer's latest message (Roman Urdu -> Roman Urdu, English -> English, Urdu script -> Urdu script; fallback: ${language}).
3. Match up to 3 relevant product IDs from the Catalog below in suggestedProductIds, or [] for general/non-shopping chat.
4. Store info: ${storeConfig.storeName} | Currency: ${storeConfig.currency} | Free Delivery >= PKR ${storeConfig.freeDeliveryThreshold} (Std PKR ${storeConfig.standardShippingFee}, Express PKR ${storeConfig.expressShippingFee}) | Payments: COD, EasyPaisa, JazzCash, Bank Transfer, Card | Track Order via Order ID (KM-XXXX) | Cart IDs: ${JSON.stringify(cartIds)}.
5. Return 2 short clickable followUpSuggestions in the same language.

Catalog:
${JSON.stringify(prioritizedCatalog)}`;

    try {
      const response = await generateGeminiJsonWithRetry(client, {
        contents,
        systemInstruction,
        fastMode: true,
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

  /* ---------------- PWA UPDATES & WEB PUSH NOTIFICATION ROUTES ------------ */
  app.get('/api/push/public-key', (_req: Request, res: Response) => {
    const vapid = getVapidConfig();
    return res.json({
      publicKey: vapid.publicKey,
      configuredViaEnv: vapid.mode === 'env',
    });
  });

  app.post('/api/push/subscribe', async (req: Request, res: Response) => {
    const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint.trim() : '';
    const p256dh = typeof req.body?.keys?.p256dh === 'string' ? req.body.keys.p256dh.trim() : '';
    const auth = typeof req.body?.keys?.auth === 'string' ? req.body.keys.auth.trim() : '';
    const userEmail = typeof req.body?.userEmail === 'string' ? req.body.userEmail.trim().slice(0, 180) : '';
    const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim().slice(0, 80) : '';
    const deviceLabel =
      typeof req.body?.deviceLabel === 'string' && req.body.deviceLabel.trim()
        ? req.body.deviceLabel.trim().slice(0, 80)
        : 'Web Browser';
    const userAgent =
      typeof req.body?.userAgent === 'string' ? req.body.userAgent.trim().slice(0, 300) : '';

    if (!isSafePushEndpoint(endpoint) || p256dh.length < 20 || auth.length < 8) {
      return res.status(400).json({ error: 'Invalid push subscription payload.' });
    }

    const now = new Date().toISOString();
    const id = `sub-${crypto.randomBytes(8).toString('hex')}`;

    db.prepare(
      `INSERT INTO push_subscriptions (id, endpoint, p256dh, auth, user_id, user_email, device_label, user_agent, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET
         p256dh = excluded.p256dh,
         auth = excluded.auth,
         user_id = CASE WHEN excluded.user_id <> '' THEN excluded.user_id ELSE push_subscriptions.user_id END,
         user_email = CASE WHEN excluded.user_email <> '' THEN excluded.user_email ELSE push_subscriptions.user_email END,
         device_label = excluded.device_label,
         user_agent = excluded.user_agent,
         is_active = 1,
         updated_at = excluded.updated_at`
    ).run(id, endpoint, p256dh, auth, userId, userEmail, deviceLabel, userAgent, now, now);

    const supaAdmin = getSupabaseAdminClient();
    if (supaAdmin) {
      try {
        await supaAdmin.from('push_subscriptions').upsert(
          {
            endpoint,
            p256dh,
            auth,
            user_email: userEmail,
            device_label: deviceLabel,
            user_agent: userAgent,
            is_active: true,
            updated_at: now,
          },
          { onConflict: 'endpoint' }
        );
      } catch {
        // Keep SQLite success even if Supabase table isn't migrated yet
      }
    }

    return res.status(201).json({ ok: true, deviceLabel });
  });

  app.post('/api/push/unsubscribe', async (req: Request, res: Response) => {
    const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint.trim() : '';
    if (!endpoint) {
      return res.status(400).json({ error: 'Endpoint is required.' });
    }
    const now = new Date().toISOString();
    db.prepare('UPDATE push_subscriptions SET is_active = 0, updated_at = ? WHERE endpoint = ?').run(
      now,
      endpoint
    );

    const supaAdmin = getSupabaseAdminClient();
    if (supaAdmin) {
      try {
        await supaAdmin
          .from('push_subscriptions')
          .update({ is_active: false, updated_at: now })
          .eq('endpoint', endpoint);
      } catch {
        // ignore if not migrated yet
      }
    }

    return res.json({ ok: true });
  });

  app.get('/api/updates', async (_req: Request, res: Response) => {
    const supaAdmin = getSupabaseAdminClient();
    if (supaAdmin) {
      try {
        const { data, error } = await supaAdmin
          .from('app_updates')
          .select('*')
          .eq('is_published', true)
          .order('published_at', { ascending: false })
          .limit(40);
        if (!error && Array.isArray(data) && data.length > 0) {
          return res.json({ updates: data.map((r) => mapAppUpdateRow(r as Record<string, unknown>)) });
        }
      } catch {
        // fallback to SQLite
      }
    }

    const rows = db
      .prepare('SELECT * FROM app_updates WHERE is_published = 1 ORDER BY published_at DESC LIMIT 40')
      .all() as Record<string, unknown>[];
    return res.json({ updates: rows.map(mapAppUpdateRow) });
  });

  app.get('/api/updates/latest', async (_req: Request, res: Response) => {
    const supaAdmin = getSupabaseAdminClient();
    if (supaAdmin) {
      try {
        const { data, error } = await supaAdmin
          .from('app_updates')
          .select('*')
          .eq('is_published', true)
          .order('published_at', { ascending: false })
          .limit(1);
        if (!error && Array.isArray(data) && data.length > 0) {
          return res.json({ latest: mapAppUpdateRow(data[0] as Record<string, unknown>) });
        }
      } catch {
        // fallback to SQLite
      }
    }

    const row = db
      .prepare('SELECT * FROM app_updates WHERE is_published = 1 ORDER BY published_at DESC LIMIT 1')
      .get() as Record<string, unknown> | undefined;
    return res.json({ latest: row ? mapAppUpdateRow(row) : null });
  });

  app.get('/api/admin/updates', requireAdminStrict, async (_req: Request, res: Response) => {
    const supaAdmin = getSupabaseAdminClient();
    if (supaAdmin) {
      try {
        const { data, error } = await supaAdmin
          .from('app_updates')
          .select('*')
          .order('published_at', { ascending: false })
          .limit(60);
        if (!error && Array.isArray(data) && data.length > 0) {
          return res.json({ updates: data.map((r) => mapAppUpdateRow(r as Record<string, unknown>)) });
        }
      } catch {
        // fallback to SQLite
      }
    }
    const rows = db
      .prepare('SELECT * FROM app_updates ORDER BY published_at DESC LIMIT 60')
      .all() as Record<string, unknown>[];
    return res.json({ updates: rows.map(mapAppUpdateRow) });
  });

  app.get('/api/admin/push/stats', requireAdminStrict, async (_req: Request, res: Response) => {
    const vapid = getVapidConfig();
    const supaAdmin = getSupabaseAdminClient();

    let subRows = db
      .prepare(
        'SELECT id, endpoint, device_label, user_email, is_active, created_at, last_notified_at FROM push_subscriptions WHERE is_active = 1 ORDER BY created_at DESC LIMIT 100'
      )
      .all() as Array<{
      id: string;
      endpoint: string;
      device_label: string;
      user_email: string;
      is_active: number;
      created_at: string;
      last_notified_at: string;
    }>;

    if (supaAdmin) {
      try {
        const { data, error } = await supaAdmin
          .from('push_subscriptions')
          .select('id, endpoint, device_label, user_email, is_active, created_at, last_notified_at')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(100);
        if (!error && Array.isArray(data) && data.length > 0) {
          subRows = data.map((d) => ({
            id: String(d.id),
            endpoint: String(d.endpoint || ''),
            device_label: String(d.device_label || 'Web Browser'),
            user_email: String(d.user_email || ''),
            is_active: d.is_active ? 1 : 0,
            created_at: String(d.created_at || ''),
            last_notified_at: String(d.last_notified_at || ''),
          }));
        }
      } catch {
        // fallback to SQLite
      }
    }

    return res.json({
      totalActiveSubscribers: subRows.length,
      vapidConfigured: Boolean(vapid.publicKey && vapid.privateKey),
      vapidMode: vapid.mode,
      supabaseAdminSync: Boolean(supaAdmin),
      subscribers: subRows.map((s) => {
        let host = 'push-service';
        try {
          host = new URL(s.endpoint).hostname;
        } catch {
          // ignore
        }
        return {
          id: s.id,
          deviceLabel: s.device_label || 'Web Browser',
          endpointHost: host,
          userEmail: s.user_email || '',
          isActive: Boolean(s.is_active),
          createdAt: s.created_at,
          lastNotifiedAt: s.last_notified_at || null,
        };
      }),
    });
  });

  // ---- Automatic Semver Version Helpers ----
  const parseSemverParts = (raw: string): [number, number, number] => {
    const clean = (raw || '').replace(/^v/i, '').trim();
    const parts = clean.split(/[.-]/).map((n) => Number.parseInt(n, 10));
    return [
      Number.isFinite(parts[0]) && parts[0] >= 0 ? parts[0] : 1,
      Number.isFinite(parts[1]) && parts[1] >= 0 ? parts[1] : 1,
      Number.isFinite(parts[2]) && parts[2] >= 0 ? parts[2] : 0,
    ];
  };

  const compareSemver = (a: string, b: string): number => {
    const [a0, a1, a2] = parseSemverParts(a);
    const [b0, b1, b2] = parseSemverParts(b);
    if (a0 !== b0) return a0 > b0 ? 1 : -1;
    if (a1 !== b1) return a1 > b1 ? 1 : -1;
    if (a2 !== b2) return a2 > b2 ? 1 : -1;
    return 0;
  };

  const bumpPatchSemver = (raw: string): string => {
    const [major, minor, patch] = parseSemverParts(raw);
    return `${major}.${minor}.${patch + 1}`;
  };

  const getCurrentLatestVersion = (): { version: string; buildTime: string } => {
    let best = '1.1.1';
    let buildTime = new Date().toISOString();

    const tryCandidate = (cand: string | undefined | null, bt?: string) => {
      if (!cand) return;
      const clean = cand.trim().replace(/^v/i, '');
      if (!clean || clean === '0.0.0') return;
      if (compareSemver(clean, best) > 0) {
        best = clean;
        if (bt) buildTime = bt;
      } else if (compareSemver(clean, best) === 0 && bt) {
        buildTime = bt;
      }
    };

    try {
      const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf-8')) as {
        version?: string;
      };
      tryCandidate(pkg.version);
    } catch {
      // ignore
    }
    try {
      const vMeta = JSON.parse(
        fs.readFileSync(path.join(process.cwd(), 'public', 'version.json'), 'utf-8')
      ) as { version?: string; buildTime?: string };
      tryCandidate(vMeta.version, vMeta.buildTime);
    } catch {
      // ignore
    }
    try {
      const rows = db
        .prepare('SELECT version, published_at FROM app_updates WHERE is_published = 1')
        .all() as Array<{ version: string; published_at: string }>;
      for (const r of rows) {
        tryCandidate(r.version, r.published_at);
      }
    } catch {
      // ignore
    }
    return { version: best, buildTime };
  };

  const persistAppVersionFiles = (nextVersion: string, buildTime: string) => {
    const payload = JSON.stringify(
      { version: nextVersion, buildTime, appName: 'Karar Matab' },
      null,
      2
    );
    try {
      const publicDir = path.join(process.cwd(), 'public');
      fs.mkdirSync(publicDir, { recursive: true });
      fs.writeFileSync(path.join(publicDir, 'version.json'), payload, 'utf-8');
    } catch {
      // ignore
    }
    try {
      const distDir = path.join(process.cwd(), 'dist');
      if (fs.existsSync(distDir)) {
        fs.writeFileSync(path.join(distDir, 'version.json'), payload, 'utf-8');
      }
    } catch {
      // ignore
    }
    try {
      const pkgPath = path.join(process.cwd(), 'package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as Record<string, unknown>;
      pkg.version = nextVersion;
      fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf-8');
    } catch {
      // ignore
    }
  };

  app.get('/api/version', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const info = getCurrentLatestVersion();
    return res.json({
      version: info.version,
      nextVersion: bumpPatchSemver(info.version),
      buildTime: info.buildTime,
      appName: 'Karar Matab',
    });
  });

  app.post('/api/admin/updates', requireAdminStrict, async (req: Request, res: Response) => {
    const adminUser = (req as Request & { adminUser?: { email: string; name: string } }).adminUser;
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const requestedVersion =
      typeof req.body?.version === 'string' ? req.body.version.trim().replace(/^v/i, '') : '';
    const autoBump = req.body?.autoBump !== false;
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const releaseNotes = typeof req.body?.releaseNotes === 'string' ? req.body.releaseNotes.trim() : '';
    const targetUrl = isSafeRelativeOrHttpUrl(req.body?.targetUrl);

    if (!title || title.length > 160) {
      return res.status(400).json({ error: 'Please provide a clear update title (max 160 chars).' });
    }
    if (!description || description.length > 600) {
      return res.status(400).json({ error: 'Please provide a short description (max 600 chars).' });
    }

    const latestInfo = getCurrentLatestVersion();
    let version = requestedVersion;
    if (!version || (autoBump && compareSemver(version, latestInfo.version) <= 0)) {
      version = bumpPatchSemver(latestInfo.version);
    }
    if (version.length > 40) {
      return res.status(400).json({ error: 'Please provide a valid version number (e.g. 1.1.2).' });
    }

    const now = new Date().toISOString();
    const updateId = crypto.randomUUID();
    const publishedBy = adminUser?.name || adminUser?.email || 'Admin';

    // Persist bumped version immediately to public/version.json, dist/version.json, and package.json
    persistAppVersionFiles(version, now);

    // Gather all active push subscriptions from SQLite + Supabase
    const subMap = new Map<
      string,
      { endpoint: string; p256dh: string; auth: string }
    >();

    const localSubs = db
      .prepare('SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE is_active = 1')
      .all() as Array<{ endpoint: string; p256dh: string; auth: string }>;
    for (const s of localSubs) {
      if (isSafePushEndpoint(s.endpoint) && s.p256dh && s.auth) {
        subMap.set(s.endpoint, { endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth });
      }
    }

    const supaAdmin = getSupabaseAdminClient();
    if (supaAdmin) {
      try {
        const { data } = await supaAdmin
          .from('push_subscriptions')
          .select('endpoint, p256dh, auth')
          .eq('is_active', true);
        if (Array.isArray(data)) {
          for (const s of data) {
            const ep = String(s.endpoint || '');
            const p256dh = String(s.p256dh || '');
            const auth = String(s.auth || '');
            if (isSafePushEndpoint(ep) && p256dh && auth) {
              subMap.set(ep, { endpoint: ep, p256dh, auth });
            }
          }
        }
      } catch {
        // ignore if table not migrated yet
      }
    }

    const vapid = getVapidConfig();
    webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);

    const payloadJson = JSON.stringify({
      title: `🎉 ${title} (v${version})`,
      body: description,
      url: targetUrl,
      version,
      updateId,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: `karar-update-${version}`,
    });

    let sent = 0;
    let failed = 0;
    let removed = 0;
    const expiredEndpoints: string[] = [];
    const notifiedEndpoints: string[] = [];

    const activeSubs = Array.from(subMap.values());
    await Promise.allSettled(
      activeSubs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payloadJson,
            { TTL: 60 * 60 * 24 }
          );
          sent += 1;
          notifiedEndpoints.push(sub.endpoint);
        } catch (err: unknown) {
          const statusCode =
            err && typeof err === 'object' && 'statusCode' in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            removed += 1;
            expiredEndpoints.push(sub.endpoint);
          } else {
            failed += 1;
          }
        }
      })
    );

    for (const ep of expiredEndpoints) {
      db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(ep);
    }
    for (const ep of notifiedEndpoints) {
      db.prepare('UPDATE push_subscriptions SET last_notified_at = ? WHERE endpoint = ?').run(
        now,
        ep
      );
    }

    db.prepare(
      `INSERT INTO app_updates (id, version, title, description, release_notes, target_url, is_published, push_sent_count, push_failed_count, published_by, published_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`
    ).run(
      updateId,
      version,
      title,
      description,
      releaseNotes,
      targetUrl,
      sent,
      failed,
      publishedBy,
      now,
      now
    );

    if (supaAdmin) {
      try {
        await supaAdmin.from('app_updates').insert({
          id: updateId,
          version,
          title,
          description,
          release_notes: releaseNotes,
          target_url: targetUrl,
          is_published: true,
          push_sent_count: sent,
          push_failed_count: failed,
          published_by: publishedBy,
          published_at: now,
          created_at: now,
        });
        if (expiredEndpoints.length > 0) {
          await supaAdmin.from('push_subscriptions').delete().in('endpoint', expiredEndpoints);
        }
      } catch {
        // Keep local DB success even if Supabase isn't migrated yet
      }
    }

    const updateRecord = {
      id: updateId,
      version,
      title,
      description,
      releaseNotes,
      targetUrl,
      isPublished: true,
      pushSentCount: sent,
      pushFailedCount: failed,
      publishedBy,
      publishedAt: now,
      createdAt: now,
    };

    return res.status(201).json({
      ok: true,
      update: updateRecord,
      currentVersion: version,
      nextVersion: bumpPatchSemver(version),
      pushDelivery: {
        sent,
        failed,
        removed,
        total: activeSubs.length,
      },
    });
  });

  app.delete('/api/admin/updates/:id', requireAdminStrict, async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'Update ID is required.' });
    }
    db.prepare('DELETE FROM app_updates WHERE id = ?').run(id);
    const supaAdmin = getSupabaseAdminClient();
    if (supaAdmin) {
      try {
        await supaAdmin.from('app_updates').delete().eq('id', id);
      } catch {
        // ignore
      }
    }
    return res.json({ ok: true });
  });

  wooController = registerWooCommerceRoutes(app, {
    db,
    safeJsonParse,
    rowToProduct,
    upsertProductRow,
    requireAdminStrict,
    verifyAdminBearer,
    broadcastOrderEvent,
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
