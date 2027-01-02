import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BellRing,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Film,
  Filter,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
  BookOpen,
} from 'lucide-react';
import {
  AffiliateProduct,
  CustomHomepageSection,
  DealMediaItem,
  DEFAULT_AFFILIATE_PRODUCTS,
  DEFAULT_DEAL_MEDIA_ITEMS,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_STORE_CONFIG,
  HEALTH_CATEGORIES,
  HomepageSectionsConfig,
  Product,
  ProductReview,
  ProductType,
  StoreConfig,
  TOP_BRANDS,
  formatStorePrice,
} from '../data/products';
import { PlacedOrder } from './StoreModals';
import { BlogArticle, INITIAL_BLOG_ARTICLES } from './SitePages';
import { ThermalReceiptPrinter } from './ThermalReceiptPrinter';
import { SendAnimatedButton } from './SendAnimatedButton';
import { GoldCoinEmblem } from './DailyRewardCoinsModal';
import { AdminUpdatesSection } from './AdminUpdatesSection';
import { AdminWooCommerceSection } from './AdminWooCommerceSection';
import { AdminAffiliateSection } from './AdminAffiliateSection';
import { supabase } from '../lib/supabase';
import {
  CategoryRecord,
  CouponItem,
  ContactMessageItem,
  UserProfile,
  bulkSaveSupabaseProducts,
  deleteCoupon,
  deleteReview,
  deleteSupabaseCategory,
  deleteSupabaseProduct,
  fetchAllAdminOrders,
  fetchAllContactMessages,
  fetchAllCoupons,
  fetchReviews,
  fetchSupabaseCategories,
  fetchSupabaseSettings,
  getAllCustomers,
  inferCategoryIconType,
  saveCoupon,
  saveSupabaseCategory,
  saveSupabaseProduct,
  saveSupabaseSettings,
  seedStoreDefaultsIfEmpty,
  submitReview,
  updateContactMessageStatus,
  updateOrderStatus,
  uploadProductImage,
} from '../lib/supabaseService';
import { normalizeImageUrlInput } from '../lib/storefrontSanitize';

const FEMALE_VOICE_HINT_RE =
  /\b(female|woman|girl|aria|jenny|ava|emma|michelle|ana|zira|hazel|susan|libby|sonia|natasha|clara|neerja|swara|heera|kalpana|samantha|victoria|karen|tessa|moira|fiona|serena|kate|allison|veena|nicky|kathy|shelley|sandy|flo|grandma)\b|google uk english female|(^|[-_])(sfg|iob|tpf|gba|gbc|ena|enc|aua|auc)([-_]|$)/i;

const GOOGLE_US_FEMALE_RE = /^google us english$/i;

const MALE_VOICE_EXCLUDE_RE =
  /\b(male|man|boy|david|mark|george|daniel|james|alex|fred|paul|richard|ryan|guy|christopher|eric|steffan|roger|thomas|oliver|rishi|aaron|arthur|bruce|lee|prabhat|hemant|ravi|brian|andrew|amit|william|liam|noah|benjamin|lucas|mason|ethan|jacob|michael|matthew|joshua|edward|albert|junior|ralph|reed|eddy|rocko|grandpa)\b|google uk english male|(^|[-_])(iom|iol|tpd|gbb|gbd|end|ene|aub|aud)([-_]|$)/i;

let cachedVoices: SpeechSynthesisVoice[] = [];

function refreshCachedVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  try {
    const list = window.speechSynthesis.getVoices();
    if (list && list.length > 0) {
      cachedVoices = list;
    }
    return cachedVoices.length > 0 ? cachedVoices : list || [];
  } catch {
    return cachedVoices;
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshCachedVoices();
  try {
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshCachedVoices);
  } catch {
    // ignore
  }
}

function pickBestFemaleEnglishVoice(voices: SpeechSynthesisVoice[]): {
  voice: SpeechSynthesisVoice | null;
  isVerifiedFemale: boolean;
  isMaleFallback: boolean;
} {
  if (!voices || voices.length === 0) {
    return { voice: null, isVerifiedFemale: false, isMaleFallback: false };
  }

  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;
  let bestIsFemale = false;
  let bestIsMale = false;

  for (const voice of voices) {
    const name = `${voice.name || ''} ${voice.voiceURI || ''}`;
    const lang = voice.lang || '';
    const isEnglish = /^en([-_]|$)/i.test(lang);
    const isMale = MALE_VOICE_EXCLUDE_RE.test(name);
    const isExplicitFemale = !isMale && FEMALE_VOICE_HINT_RE.test(name);
    const isGoogleUsFemale = !isMale && GOOGLE_US_FEMALE_RE.test((voice.name || '').trim());

    let score = 0;
    if (isEnglish) score += 500;
    if (isExplicitFemale) score += 300;
    else if (isGoogleUsFemale) score += 240;

    if (isMale) score -= 250;

    if (/^en[-_](US|GB|AU|CA|IN)/i.test(lang)) score += 20;
    if (/natural|neural|online|enhanced|premium/i.test(name)) score += 25;
    if (/google/i.test(voice.name || '')) score += 12;

    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
      bestIsFemale = isExplicitFemale || isGoogleUsFemale;
      bestIsMale = isMale;
    }
  }

  return { voice: bestVoice, isVerifiedFemale: bestIsFemale, isMaleFallback: bestIsMale };
}

function speakAdminLoginGreeting(adminName: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
    const textToSpeak = `Welcome back administrator ${adminName}. Admin dashboard is now active.`;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = 'en-US';
    utterance.rate = 0.95;
    utterance.volume = 1;

    const voices = refreshCachedVoices();
    const { voice, isVerifiedFemale, isMaleFallback } = pickBestFemaleEnglishVoice(voices);
    if (voice) {
      utterance.voice = voice;
      if (voice.lang) utterance.lang = voice.lang;
      utterance.pitch = isVerifiedFemale ? 1.18 : isMaleFallback ? 1.65 : 1.5;
    } else {
      utterance.pitch = 1.52;
    }

    synth.speak(utterance);
    if (synth.paused) {
      synth.resume();
    }
  } catch {
    // ignore
  }
}

interface AdminAnalytics {
  totalOrders: number;
  totalRevenue: number;
  totalProducts: number;
  lowStockCount: number;
  subscribers: number;
  consultations: number;
  reviews: number;
}

const SECTION_LABELS: { key: keyof HomepageSectionsConfig; label: string }[] = [
  { key: 'announcementBar', label: '1. Top Announcement Bar' },
  { key: 'hero', label: '2. Hero Banner Carousel' },
  { key: 'categories', label: '3. Shop by Health Category' },
  { key: 'flashCountdown', label: '4. Flash Sale Countdown Strip' },
  { key: 'todaysDeals', label: "5. Today's Bundle & Super Deals" },
  { key: 'videoDeals', label: '5B. Videos & Images Showcase' },
  { key: 'customBaskets', label: '6. Custom 3-Piece Herbal Baskets' },
  { key: 'trustBar', label: '7. Trust & Purity Feature Bar' },
  { key: 'featuredProducts', label: '8. Featured Products' },
  { key: 'bestsellingAndRecent', label: '9. Best Selling & Recently Viewed' },
  { key: 'newArrivals', label: '10. New Herbal Arrivals' },
  { key: 'trendingProducts', label: '11. Trending Unani Remedies' },
  { key: 'flashGrid', label: '12. 6-Column Flash Offers Grid' },
  { key: 'recommendedProducts', label: '13. Recommended Products' },
  { key: 'affiliateProducts', label: '13B. Affiliate Products Showcase' },
  { key: 'aiRecommended', label: '14. AI Wellness Concierge' },
  { key: 'topBrands', label: '15. Trusted Unani Brands' },
  { key: 'customerReviews', label: '16. Verified Customer Reviews' },
  { key: 'upcomingFormulations', label: '17. Upcoming Formulations' },
  { key: 'socialShowcase', label: '18. Dispensary & Social Showcase' },
];

export function AdminDashboardPage({
  catalog,
  storeConfig,
  user,
  authToken,
  blogs = INITIAL_BLOG_ARTICLES,
  onAddBlog,
  onDeleteBlog,
  onLogin,
  onLogout,
  onRefreshCatalog,
  onRefreshCategories,
  onRefreshReviews,
  onUpdateConfig,
  onBackHome,
  onNotify,
  liveOrders = [],
  ownerCoins = 0,
  ownerClaimedToday = false,
  ownerStreakDay = 1,
  onOpenDailyReward,
  browserNotifPerm = 'unsupported',
  onRequestBrowserNotifications,
  onOpenPublicUpdates,
  affiliateProducts = DEFAULT_AFFILIATE_PRODUCTS,
  onUpdateAffiliateProducts,
  onOpenPublicAffiliatePage,
}: {
  catalog: Product[];
  storeConfig: StoreConfig;
  user: { name: string; email: string } | null;
  authToken: string | null;
  blogs?: BlogArticle[];
  onAddBlog?: (b: Omit<BlogArticle, 'id'>) => Promise<void> | void;
  onDeleteBlog?: (id: string) => Promise<void> | void;
  onLogin: (user: { name: string; email: string }, token: string) => void;
  onLogout: () => void;
  onRefreshCatalog: () => Promise<void>;
  onRefreshCategories: () => Promise<void>;
  onRefreshReviews: () => Promise<void>;
  onUpdateConfig: (next: StoreConfig) => void;
  onBackHome: () => void;
  onNotify: (msg: string) => void;
  liveOrders?: PlacedOrder[];
  ownerCoins?: number;
  ownerClaimedToday?: boolean;
  ownerStreakDay?: number;
  onOpenDailyReward?: () => void;
  browserNotifPerm?: NotificationPermission | 'unsupported';
  onRequestBrowserNotifications?: () => void;
  onOpenPublicUpdates?: () => void;
  affiliateProducts?: AffiliateProduct[];
  onUpdateAffiliateProducts?: (next: AffiliateProduct[]) => void;
  onOpenPublicAffiliatePage?: () => void;
}) {
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [authFullName, setAuthFullName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const prefersReduced = useReducedMotion();
  const [authError, setAuthError] = useState<string | null>(null);

  // Blog form state
  const [isAddingBlog, setIsAddingBlog] = useState(false);
  const [newBlogTitle, setNewBlogTitle] = useState('');
  const [newBlogCategory, setNewBlogCategory] = useState("Men's Vitality");
  const [customBlogCategoryMode, setCustomBlogCategoryMode] = useState(false);
  const [newBlogReadTime, setNewBlogReadTime] = useState('4 min read');
  const [newBlogSummary, setNewBlogSummary] = useState('');
  const [newBlogContent, setNewBlogContent] = useState('');
  const [newBlogRelatedId, setNewBlogRelatedId] = useState(catalog[0]?.id || 'best-1');
  const [savingBlog, setSavingBlog] = useState(false);

  const blogCategoryOptions = useMemo(() => {
    const defaults = [
      "Men's Vitality",
      'Piles & Gut Care',
      'Herbal Oils',
      'Immunity & Stamina',
      'Digestive Care',
      'Joint & Pain Relief',
      'Skin & Hair Care',
      'Women’s Wellness',
      'Weight & Metabolism',
      'General Wellness',
    ];
    const set = new Set<string>(defaults);
    for (const post of blogs || INITIAL_BLOG_ARTICLES) {
      if (post.category?.trim()) set.add(post.category.trim());
    }
    for (const p of catalog) {
      if (p.category?.trim()) set.add(p.category.trim());
    }
    return Array.from(set);
  }, [blogs, catalog]);

  const handleSaveNewBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlogTitle.trim() || !newBlogSummary.trim()) {
      onNotify('Please enter blog title and summary.');
      return;
    }
    const paragraphs = newBlogContent
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean);
    if (paragraphs.length === 0) {
      paragraphs.push(newBlogSummary.trim());
    }
    setSavingBlog(true);
    try {
      await onAddBlog?.({
        title: newBlogTitle.trim(),
        category: newBlogCategory.trim(),
        readTime: newBlogReadTime.trim() || '4 min read',
        summary: newBlogSummary.trim(),
        content: paragraphs,
        relatedProductId: newBlogRelatedId,
      });
      setNewBlogTitle('');
      setNewBlogSummary('');
      setNewBlogContent('');
      setCustomBlogCategoryMode(false);
      setIsAddingBlog(false);
    } finally {
      setSavingBlog(false);
    }
  };
  const [authLoading, setAuthLoading] = useState(false);
  const [authPhase, setAuthPhase] = useState<'idle' | 'loading' | 'success'>('idle');
  const [rememberMe, setRememberMe] = useState(true);

  // 13 Admin Tabs
  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'products'
    | 'categories'
    | 'orders'
    | 'customers'
    | 'inventory'
    | 'coupons'
    | 'reviews'
    | 'messages'
    | 'blogs'
    | 'dealsMedia'
    | 'sections'
    | 'affiliate'
    | 'woocommerce'
    | 'updates'
    | 'homepage'
  >('overview');

  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [adminOrders, setAdminOrders] = useState<PlacedOrder[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  const [categoriesList, setCategoriesList] = useState<CategoryRecord[]>(HEALTH_CATEGORIES);
  const [newCatName, setNewCatName] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingHakeemPhoto, setUploadingHakeemPhoto] = useState(false);
  const [adminErrorBanner, setAdminErrorBanner] = useState<string | null>(null);

  // Customer profiles
  const [customersList, setCustomersList] = useState<UserProfile[]>([]);

  // Coupons
  const [couponsList, setCouponsList] = useState<CouponItem[]>([
    {
      id: 'c1',
      code: 'HIKMAT10',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 1500,
      maxDiscount: 500,
      usageLimit: 1000,
      usageCount: 14,
      isActive: true,
    },
    {
      id: 'c2',
      code: 'KARAR200',
      discountType: 'fixed',
      discountValue: 200,
      minOrderAmount: 2000,
      maxDiscount: 200,
      usageLimit: 500,
      usageCount: 28,
      isActive: true,
    },
    {
      id: 'c3',
      code: 'FREESHIP',
      discountType: 'fixed',
      discountValue: 200,
      minOrderAmount: 1000,
      usageLimit: 1000,
      usageCount: 42,
      isActive: true,
    },
  ]);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [newCouponVal, setNewCouponVal] = useState<number>(10);
  const [newCouponMin, setNewCouponMin] = useState<number>(1500);

  // Reviews
  const [reviewsList, setReviewsList] = useState<ProductReview[]>([]);
  const [newRevProductId, setNewRevProductId] = useState(catalog[0]?.id || 'best-1');
  const [newRevAuthor, setNewRevAuthor] = useState('');
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevComment, setNewRevComment] = useState('');

  // Messages
  const [messagesList, setMessagesList] = useState<ContactMessageItem[]>([]);

  // Product editor modal/drawer state
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [productSyncState, setProductSyncState] = useState<'idle' | 'syncing' | 'synced' | 'not_configured' | 'error'>('idle');
  const [productSyncMessage, setProductSyncMessage] = useState<string>('Ready to sync with WooCommerce');
  const [lastProductSyncAt, setLastProductSyncAt] = useState<string | null>(null);

  const handleSyncProducts = async () => {
    if (!authToken || productSyncState === 'syncing') return;
    setProductSyncState('syncing');
    setProductSyncMessage('Syncing products between Karar Matab and WooCommerce…');
    setAdminErrorBanner(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      };
      // Prefer full two-way Express sync endpoint first
      let res = await fetch('/api/admin/woocommerce/sync/products', { method: 'POST', headers });
      let json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        notConfigured?: boolean;
        message?: string;
        pulled?: number;
        pushed?: number;
        total?: number;
        syncedAt?: string;
      };

      if (res.status === 404 || json.notConfigured) {
        // Fallback to serverless WC REST proxy sync endpoint
        res = await fetch('/api/wc-admin/sync/products', { method: 'POST', headers });
        json = (await res.json().catch(() => ({}))) as typeof json;
      }

      if (res.ok && json.ok) {
        const ts = json.syncedAt || new Date().toISOString();
        setLastProductSyncAt(ts);
        setProductSyncState('synced');
        const msg =
          json.message ||
          `Synced ${json.total ?? json.pulled ?? catalog.length} product(s) with WooCommerce.`;
        setProductSyncMessage(msg);
        await onRefreshCatalog();
        await loadAdminData();
        onNotify(msg);
        return;
      }

      if (json.notConfigured || res.status === 503) {
        await onRefreshCatalog();
        setProductSyncState('not_configured');
        const msg =
          json.error ||
          'Add WOOCOMMERCE_CONSUMER_KEY & SECRET in Settings → Secrets for two-way write sync. Storefront refreshed via public Store API.';
        setProductSyncMessage(msg);
        onNotify('Storefront refreshed. Add WooCommerce REST secrets for two-way write sync.');
        return;
      }

      const errMsg = json.error || `Sync failed (HTTP ${res.status}).`;
      setProductSyncState('error');
      setProductSyncMessage(errMsg);
      setAdminErrorBanner(errMsg);
      onNotify(errMsg);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Network error during product sync.';
      setProductSyncState('error');
      setProductSyncMessage(errMsg);
      setAdminErrorBanner(errMsg);
      onNotify(errMsg);
    }
  };
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');
  const [bulkImportText, setBulkImportText] = useState('');
  const [showBulkBox, setShowBulkBox] = useState(false);

  // Orders search & status filter
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [confirmingOrderId, setConfirmingOrderId] = useState<string | null>(null);
  const [openReceiptOrderId, setOpenReceiptOrderId] = useState<string | null>(null);
  const [emailNotices, setEmailNotices] = useState<
    Record<string, { sent: boolean; message: string; mailtoHref?: string }>
  >({});

  // Settings & Custom Sections state
  const normalizeStoreConfig = (cfg: StoreConfig): StoreConfig => ({
    ...DEFAULT_STORE_CONFIG,
    ...cfg,
    sections: {
      ...DEFAULT_HOMEPAGE_SECTIONS,
      ...(cfg.sections || {}),
    },
    hakeemProfile: {
      ...(DEFAULT_STORE_CONFIG.hakeemProfile || {}),
      ...(cfg.hakeemProfile || {}),
    },
    customSections: Array.isArray(cfg.customSections) ? cfg.customSections : [],
    dealMediaItems: Array.isArray(cfg.dealMediaItems)
      ? cfg.dealMediaItems
      : DEFAULT_DEAL_MEDIA_ITEMS,
  });

  const [configDraft, setConfigDraft] = useState<StoreConfig>(() => normalizeStoreConfig(storeConfig));
  const [savingConfig, setSavingConfig] = useState(false);
  const [savingSections, setSavingSections] = useState(false);
  const [editingCustomSection, setEditingCustomSection] = useState<Partial<CustomHomepageSection> | null>(null);
  const [editingDealMedia, setEditingDealMedia] = useState<Partial<DealMediaItem> | null>(null);
  const [dealMediaSourceMode, setDealMediaSourceMode] = useState<'upload' | 'link'>('upload');
  const [uploadingDealMedia, setUploadingDealMedia] = useState<'media' | 'poster' | null>(null);

  useEffect(() => {
    setConfigDraft(normalizeStoreConfig(storeConfig));
  }, [storeConfig]);

  useEffect(() => {
    if (authToken) return;
    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((d: { needsSetup?: boolean }) => setNeedsSetup(Boolean(d.needsSetup)))
      .catch(() => setNeedsSetup(false));
  }, [authToken]);

  const loadAdminData = async () => {
    if (!authToken || !supabase) return;
    setLoadingAdminData(true);
    setAdminErrorBanner(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        setAdminErrorBanner('Supabase Auth session expired. Please sign out and sign in again.');
        return;
      }

      const seedRes = await seedStoreDefaultsIfEmpty();
      if (!seedRes.ok && seedRes.error) {
        setAdminErrorBanner(`Seed warning: ${seedRes.error}`);
      }

      const wcOrdersPromise = fetch('/api/wc-admin/orders?per_page=100', {
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then(async (r) => {
          const d = (await r.json().catch(() => ({}))) as {
            ok?: boolean;
            orders?: PlacedOrder[];
            code?: string;
            error?: string;
          };
          return { status: r.status, data: d };
        })
        .catch(() => null);

      const [wcOrdersRes, supaOrders, customers, coupons, reviews, msgs, supaCats, supaCfg] = await Promise.all([
        wcOrdersPromise,
        fetchAllAdminOrders(),
        getAllCustomers(),
        fetchAllCoupons(),
        fetchReviews(),
        fetchAllContactMessages(),
        fetchSupabaseCategories(),
        fetchSupabaseSettings(),
      ]);

      if (wcOrdersRes?.status === 200 && wcOrdersRes.data.ok && Array.isArray(wcOrdersRes.data.orders)) {
        setAdminOrders(wcOrdersRes.data.orders);
      } else {
        setAdminOrders(supaOrders);
        if (wcOrdersRes?.data?.code === 'WC_REST_NOT_CONFIGURED') {
          setAdminErrorBanner(
            'WooCommerce Storefront is active, but admin order/product write access needs WOOCOMMERCE_CONSUMER_KEY & WOOCOMMERCE_CONSUMER_SECRET on the server.'
          );
        }
      }
      setCustomersList(customers);
      if (coupons.length > 0) setCouponsList(coupons);
      setReviewsList(reviews);
      setMessagesList(msgs);
      if (supaCats.length > 0) setCategoriesList(supaCats);
      if (supaCfg) {
        const normalized = normalizeStoreConfig(supaCfg);
        onUpdateConfig(normalized);
        setConfigDraft(normalized);
      }

      await Promise.all([onRefreshCatalog(), onRefreshCategories(), onRefreshReviews()]);
    } finally {
      setLoadingAdminData(false);
    }
  };

  useEffect(() => {
    if (authToken && user?.email?.toLowerCase() === 'mushahidrafiqe744@gmail.com') {
      loadAdminData();
    }
  }, [authToken, user?.email]);

  useEffect(() => {
    if (!Array.isArray(liveOrders) || liveOrders.length === 0) return;
    setAdminOrders((prev) => {
      const nextMap = new Map<string, PlacedOrder>();
      for (const ord of prev) {
        nextMap.set(ord.orderId, ord);
      }
      let changed = false;
      for (const incoming of liveOrders) {
        if (!incoming?.orderId) continue;
        const existing = nextMap.get(incoming.orderId);
        if (!existing) {
          nextMap.set(incoming.orderId, incoming);
          changed = true;
        } else if (existing.status !== incoming.status) {
          nextMap.set(incoming.orderId, { ...existing, ...incoming });
          changed = true;
        }
      }
      if (!changed) return prev;
      return Array.from(nextMap.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });
  }, [liveOrders]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authPhase !== 'idle') return;
    setAuthError(null);
    setAuthLoading(true);
    setAuthPhase('loading');

    const emailTrimmed = authEmail.trim().toLowerCase();
    const passwordTrimmed = authPassword.trim();

    if (emailTrimmed !== 'mushahidrafiqe744@gmail.com') {
      setAuthError('Access denied. Only authorized store admin can sign in here.');
      setAuthLoading(false);
      setAuthPhase('idle');
      return;
    }

    if (!supabase) {
      setAuthError('Supabase client is not initialized.');
      setAuthLoading(false);
      setAuthPhase('idle');
      return;
    }

    try {
      const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
        email: emailTrimmed,
        password: passwordTrimmed,
      });

      if (signInErr || !signInData.session || !signInData.user) {
        setAuthError(signInErr?.message || 'Invalid admin email or password.');
        setAuthLoading(false);
        setAuthPhase('idle');
        return;
      }

      setAuthPhase('success');
      setAuthLoading(false);
      setAuthPassword('');

      const loggedUser = {
        name:
          (signInData.user.user_metadata?.full_name as string) || 'Mushahid Rafiqe',
        email: signInData.user.email || emailTrimmed,
      };
      const accessToken = signInData.session.access_token;

      if (prefersReduced) {
        onLogin(loggedUser, accessToken);
      } else {
        window.setTimeout(() => {
          onLogin(loggedUser, accessToken);
          setAuthPhase('idle');
        }, 680);
      }
    } catch {
      setAuthError('Unable to reach Supabase authentication server. Please check your connection.');
      setAuthLoading(false);
      setAuthPhase('idle');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !editingProduct) return;
    setAdminErrorBanner(null);

    const isExisting = Boolean(editingProduct.id && catalog.some((p) => p.id === editingProduct.id));
    if (!editingProduct.name?.trim() || !editingProduct.category?.trim() || editingProduct.price == null) {
      onNotify('Error: Name, category, and price are required.');
      return;
    }

    const normalizedImage =
      normalizeImageUrlInput(editingProduct.image?.trim() || '') ||
      '/src/assets/images/best_pure_shilajit_1798115738409.jpg';

    const fullProd: Product = {
      id: editingProduct.id || `km-${Date.now()}`,
      name: editingProduct.name.trim(),
      subtitle: editingProduct.subtitle?.trim() || undefined,
      slug:
        editingProduct.slug ||
        editingProduct.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      sku: editingProduct.sku?.trim() || `KM-${Math.floor(1000 + Math.random() * 9000)}`,
      productType: editingProduct.productType || 'physical',
      category: editingProduct.category.trim(),
      subcategory: editingProduct.subcategory,
      brand: editingProduct.brand?.trim() || 'Karar Matab Classical',
      price: Number(editingProduct.price),
      originalPrice:
        editingProduct.originalPrice != null ? Number(editingProduct.originalPrice) : undefined,
      rating: editingProduct.rating ?? 4.8,
      reviewCount: editingProduct.reviewCount ?? 0,
      badge: editingProduct.badge?.trim() || undefined,
      image: normalizedImage,
      gallery:
        editingProduct.gallery && editingProduct.gallery.length > 0
          ? editingProduct.gallery.map((g) => normalizeImageUrlInput(g) || g)
          : [normalizedImage],
      shortDescription: editingProduct.shortDescription,
      description: editingProduct.description?.trim() || editingProduct.name.trim(),
      specifications: editingProduct.specifications || [],
      benefits:
        editingProduct.benefits && editingProduct.benefits.length > 0
          ? editingProduct.benefits
          : ['100% Pure Unani Herbs'],
      stock: editingProduct.stock ?? 25,
      lowStockThreshold: editingProduct.lowStockThreshold ?? 5,
      section: editingProduct.section || 'flash-grid',
      isFeatured: Boolean(editingProduct.isFeatured),
      isNewArrival: Boolean(editingProduct.isNewArrival),
      isTrending: Boolean(editingProduct.isTrending),
    };

    if (editingProduct.wcProductId) {
      try {
        const priceVal = Number(editingProduct.price);
        const origVal =
          editingProduct.originalPrice != null ? Number(editingProduct.originalPrice) : undefined;
        const regularPrice = origVal != null && origVal > priceVal ? origVal : priceVal;
        const salePrice = origVal != null && origVal > priceVal ? priceVal : null;
        const stockVal = Math.max(0, Number(editingProduct.stock ?? 0));

        const wcRes = await fetch(`/api/wc-admin/products/${editingProduct.wcProductId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            name: editingProduct.name.trim(),
            sku: editingProduct.sku?.trim() || undefined,
            regular_price: regularPrice,
            sale_price: salePrice,
            manage_stock: true,
            stock_quantity: stockVal,
            stock_status: stockVal > 0 ? 'instock' : 'outofstock',
            description: editingProduct.description?.trim() || editingProduct.name.trim(),
            short_description: editingProduct.shortDescription?.trim() || '',
          }),
        });
        const wcJson = (await wcRes.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!wcRes.ok || !wcJson.ok) {
          const errMsg = `Failed to update WooCommerce product: ${wcJson.error || `HTTP ${wcRes.status}`}`;
          setAdminErrorBanner(errMsg);
          onNotify(errMsg);
          return;
        }
        setEditingProduct(null);
        await onRefreshCatalog();
        await loadAdminData();
        onNotify('Product updated in WooCommerce!');
        return;
      } catch (err) {
        const errMsg = `Failed to update WooCommerce product: ${err instanceof Error ? err.message : 'Network error'}`;
        setAdminErrorBanner(errMsg);
        onNotify(errMsg);
        return;
      }
    }

    // For brand-new products, create in WooCommerce first when REST API v3 credentials are configured
    if (!isExisting && authToken) {
      try {
        const priceVal = Number(editingProduct.price);
        const origVal =
          editingProduct.originalPrice != null ? Number(editingProduct.originalPrice) : undefined;
        const regularPrice = origVal != null && origVal > priceVal ? origVal : priceVal;
        const salePrice = origVal != null && origVal > priceVal ? priceVal : null;
        const stockVal = Math.max(0, Number(editingProduct.stock ?? 0));
        const imgUrl = fullProd.image && /^https:\/\//i.test(fullProd.image) ? fullProd.image : undefined;

        const createRes = await fetch('/api/wc-admin/products', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            local_id: fullProd.id,
            name: fullProd.name,
            sku: fullProd.sku,
            regular_price: regularPrice,
            sale_price: salePrice,
            manage_stock: true,
            stock_quantity: stockVal,
            stock_status: stockVal > 0 ? 'instock' : 'outofstock',
            description: fullProd.description,
            short_description: fullProd.shortDescription || '',
            images: imgUrl ? [imgUrl] : undefined,
          }),
        });
        const createJson = (await createRes.json().catch(() => ({}))) as {
          ok?: boolean;
          notConfigured?: boolean;
          error?: string;
          deduplicated?: boolean;
          product?: { wcProductId?: number };
        };

        if (createRes.ok && createJson.ok) {
          setEditingProduct(null);
          setProductSyncState('synced');
          setLastProductSyncAt(new Date().toISOString());
          setProductSyncMessage(
            createJson.deduplicated
              ? `Linked existing WooCommerce product "${fullProd.name}".`
              : `Created "${fullProd.name}" in WooCommerce & synced to storefront.`
          );
          await onRefreshCatalog();
          await loadAdminData();
          onNotify(
            createJson.deduplicated
              ? 'Matched existing WooCommerce product (no duplicate created).'
              : 'New product created in WooCommerce & synced to Karar Matab!'
          );
          return;
        }

        if (!createJson.notConfigured && createRes.status !== 503 && createRes.status !== 404) {
          const errMsg = `Failed to create product in WooCommerce: ${createJson.error || `HTTP ${createRes.status}`}`;
          setAdminErrorBanner(errMsg);
          onNotify(errMsg);
          return;
        }
      } catch {
        // Fall through to local/Express creation when serverless proxy is unreachable
      }
    }

    // Try Express /api/products (auto-syncs to WooCommerce when server env secrets are set)
    if (authToken) {
      try {
        const apiMethod = isExisting ? 'PUT' : 'POST';
        const apiUrl = isExisting ? `/api/products/${encodeURIComponent(fullProd.id)}` : '/api/products';
        const localRes = await fetch(apiUrl, {
          method: apiMethod,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(fullProd),
        });
        if (localRes.ok) {
          const localJson = (await localRes.json().catch(() => ({}))) as {
            wcSync?: { ok?: boolean; action?: string; error?: string } | null;
          };
          setEditingProduct(null);
          await onRefreshCatalog();
          await loadAdminData();
          if (localJson.wcSync?.ok) {
            setProductSyncState('synced');
            setLastProductSyncAt(new Date().toISOString());
            setProductSyncMessage(`"${fullProd.name}" ${localJson.wcSync.action || 'synced'} with WooCommerce.`);
            onNotify(`Product ${isExisting ? 'updated' : 'created'} in Karar Matab & WooCommerce!`);
          } else {
            onNotify(isExisting ? 'Product updated!' : 'New product saved!');
          }
          return;
        }
        if (
          localRes.status === 400 ||
          localRes.status === 401 ||
          localRes.status === 403 ||
          localRes.status === 413
        ) {
          const errBody = (await localRes.json().catch(() => ({}))) as { error?: string };
          const errMsg = errBody.error || `Failed to save product (HTTP ${localRes.status}).`;
          setAdminErrorBanner(errMsg);
          onNotify(errMsg);
          return;
        }
      } catch {
        // Fall through to Supabase persistence below
      }
    }

    const saveRes = await saveSupabaseProduct(fullProd);
    if (!saveRes.ok) {
      const errMsg = `Failed to save product to Supabase: ${saveRes.error}`;
      setAdminErrorBanner(errMsg);
      onNotify(errMsg);
      return;
    }

    setEditingProduct(null);
    await onRefreshCatalog();
    await loadAdminData();
    onNotify(isExisting ? 'Product updated in Supabase & live storefront!' : 'New product published to Supabase & live storefront!');
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadingImage(true);
    setAdminErrorBanner(null);
    try {
      const res = await uploadProductImage(file);
      if (!res.ok || !res.data?.url) {
        const msg = res.error || 'Image upload failed.';
        setAdminErrorBanner(msg);
        onNotify(msg);
        return;
      }
      setEditingProduct((prev) => (prev ? { ...prev, image: res.data!.url } : prev));
      onNotify('Image uploaded to Supabase Storage!');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleHakeemPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHakeemPhoto(true);
    setAdminErrorBanner(null);
    try {
      const res = await uploadProductImage(file);
      if (!res.ok || !res.data?.url) {
        const msg = res.error || 'Hakeem photo upload failed.';
        setAdminErrorBanner(msg);
        onNotify(msg);
        return;
      }
      setConfigDraft((prev) => ({
        ...prev,
        hakeemProfile: {
          ...(prev.hakeemProfile || {}),
          photoUrl: res.data!.url,
        },
      }));
      onNotify('Hakeem photo uploaded! Click "Save Settings" to publish.');
    } finally {
      setUploadingHakeemPhoto(false);
      e.target.value = '';
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!authToken) return;
    setAdminErrorBanner(null);

    const matched = catalog.find((p) => p.id === id);
    const mappedWcId =
      matched?.wcProductId || (id.startsWith('wc-') ? Number(id.slice(3)) : 0);

    if (Number.isInteger(mappedWcId) && mappedWcId > 0) {
      const wcRes = await fetch(`/api/wc-admin/products/${mappedWcId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const wcJson = (await wcRes.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!wcRes.ok || !wcJson.ok) {
        const msg = `Failed to trash "${name}" in WooCommerce: ${wcJson.error || `HTTP ${wcRes.status}`}`;
        setAdminErrorBanner(msg);
        onNotify(msg);
        return;
      }
      setProductSyncState('synced');
      setLastProductSyncAt(new Date().toISOString());
      setProductSyncMessage(`Moved "${name}" to WooCommerce trash safely.`);
      await onRefreshCatalog();
      await loadAdminData();
      onNotify(`Moved "${name}" to WooCommerce trash.`);
      return;
    }

    // Try Express DELETE /api/products/:id (safely trashes mapped WC product too)
    try {
      const delApi = await fetch(`/api/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (delApi.ok) {
        await onRefreshCatalog();
        await loadAdminData();
        onNotify(`Deleted "${name}".`);
        return;
      }
    } catch {
      // fall through to Supabase delete
    }

    const res = await deleteSupabaseProduct(id);
    if (!res.ok) {
      const msg = `Failed to delete "${name}": ${res.error}`;
      setAdminErrorBanner(msg);
      onNotify(msg);
      return;
    }
    await onRefreshCatalog();
    await loadAdminData();
    onNotify(`Deleted "${name}" from Supabase & store catalog.`);
  };

  const handleUpdateStockQuick = async (product: Product, newStock: number) => {
    setAdminErrorBanner(null);
    const safeStock = Math.max(0, newStock);

    if (product.wcProductId && authToken) {
      const wcRes = await fetch(`/api/wc-admin/products/${product.wcProductId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          manage_stock: true,
          stock_quantity: safeStock,
          stock_status: safeStock > 0 ? 'instock' : 'outofstock',
        }),
      });
      const wcJson = (await wcRes.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!wcRes.ok || !wcJson.ok) {
        const msg = `Failed to update WooCommerce stock for "${product.name}": ${wcJson.error || `HTTP ${wcRes.status}`}`;
        setAdminErrorBanner(msg);
        onNotify(msg);
        return;
      }
      await onRefreshCatalog();
      onNotify(`WooCommerce stock for "${product.name}" updated to ${safeStock}`);
      return;
    }

    const updated = { ...product, stock: safeStock };
    const res = await saveSupabaseProduct(updated);
    if (!res.ok) {
      const msg = `Failed to update stock for "${product.name}": ${res.error}`;
      setAdminErrorBanner(msg);
      onNotify(msg);
      return;
    }
    await onRefreshCatalog();
    onNotify(`Stock for "${product.name}" updated to ${updated.stock}`);
  };

  const handleBulkImport = async () => {
    if (!authToken || !bulkImportText.trim()) return;
    setAdminErrorBanner(null);
    try {
      const parsed = JSON.parse(bulkImportText);
      const list = Array.isArray(parsed) ? parsed : parsed.products;
      const res = await bulkSaveSupabaseProducts(list);
      if (!res.ok) {
        const msg = `Bulk import failed: ${res.error}`;
        setAdminErrorBanner(msg);
        onNotify(msg);
        return;
      }
      setShowBulkBox(false);
      setBulkImportText('');
      await onRefreshCatalog();
      await loadAdminData();
      onNotify(`Imported ${res.data?.count || 0} product(s) to Supabase!`);
    } catch {
      onNotify('Invalid JSON format. Provide an array of product objects.');
    }
  };

  const handleExportCatalog = () => {
    const blob = new Blob([JSON.stringify(catalog, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `karar-matab-catalog-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Catalog JSON exported!');
  };

  const buildCustomerMailtoHref = (ord: PlacedOrder, nextStatus: string): string | undefined => {
    if (!ord.email) return undefined;
    const itemLines = ord.items
      .map((it) => `- ${it.name} x${it.quantity} (Rs. ${(it.price * it.quantity).toLocaleString()})`)
      .join('\n');
    const subject = `Karar Matab — Your Order #${ord.orderId} is ${nextStatus}`;
    const body = [
      `Assalam-o-Alaikum ${ord.customerName},`,
      '',
      `Your Karar Matab order #${ord.orderId} has been updated to: ${nextStatus}.`,
      '',
      'Order Summary:',
      itemLines || '- Herbal Remedies Pack',
      '',
      `Total Payable: Rs. ${ord.total.toLocaleString()} (${ord.paymentMethod || 'Cash on Delivery'})`,
      `Delivery Address: ${ord.address}, ${ord.city}`,
      '',
      'You can track your live order progress anytime on our Track Order page.',
      'JazakAllah Khair,',
      'Karar Matab — Pure Unani Herbal Care',
    ].join('\n');
    return `mailto:${encodeURIComponent(ord.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    if (!authToken) return;
    setAdminErrorBanner(null);
    setConfirmingOrderId(orderId);
    const targetOrder = adminOrders.find((o) => o.orderId === orderId);
    const notesText = `Confirmed by Admin (${new Date().toLocaleString()})`;

    try {
      const isWcOrder = Boolean(targetOrder?.wcOrderId || targetOrder?.source === 'woocommerce');
      if (isWcOrder) {
        const wcId = targetOrder?.wcOrderId || Number(orderId);
        const wcRes = await fetch(`/api/wc-admin/orders/${encodeURIComponent(String(wcId))}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ status, customer_note: notesText }),
        });
        const wcJson = (await wcRes.json().catch(() => ({}))) as {
          ok?: boolean;
          order?: PlacedOrder;
          error?: string;
        };
        if (!wcRes.ok || !wcJson.ok) {
          const msg = `Failed to update WooCommerce order #${orderId}: ${wcJson.error || `HTTP ${wcRes.status}`}`;
          setAdminErrorBanner(msg);
          onNotify(msg);
          return;
        }
        setAdminOrders((prev) =>
          prev.map((o) =>
            o.orderId === orderId
              ? wcJson.order
                ? { ...o, ...wcJson.order, awaitingConfirmation: false }
                : {
                    ...o,
                    status: status as PlacedOrder['status'],
                    awaitingConfirmation: false,
                    notes: notesText,
                  }
              : o
          )
        );
      } else {
        const res = await updateOrderStatus(orderId, status, notesText);
        if (!res.ok) {
          const msg = `Failed to update order #${orderId}: ${res.error}`;
          setAdminErrorBanner(msg);
          onNotify(msg);
          return;
        }

        setAdminOrders((prev) =>
          prev.map((o) =>
            o.orderId === orderId
              ? {
                  ...o,
                  status: status as PlacedOrder['status'],
                  awaitingConfirmation: false,
                  notes: notesText,
                }
              : o
          )
        );

        // Broadcast real-time status update to SSE listeners & update local SQLite order record
        fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          },
          body: JSON.stringify({ status }),
        }).catch(() => {});
      }

      if (status !== 'Cancelled') {
        setOpenReceiptOrderId(orderId);
      }

      if (targetOrder?.email) {
        const mailtoHref = buildCustomerMailtoHref(targetOrder, status);
        try {
          const emailRes = await fetch('/api/orders/notify-email', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              orderId,
              customerName: targetOrder.customerName,
              email: targetOrder.email,
              status,
              total: targetOrder.total,
              city: targetOrder.city,
              address: targetOrder.address,
              items: targetOrder.items,
            }),
          });
          const emailJson = (await emailRes.json().catch(() => ({}))) as {
            sent?: boolean;
            reason?: string;
          };
          if (emailRes.ok && emailJson.sent) {
            setEmailNotices((prev) => ({
              ...prev,
              [orderId]: { sent: true, message: `Email sent to ${targetOrder.email}` },
            }));
            onNotify(`Order #${orderId} updated (${status}) & email sent to ${targetOrder.email}!`);
            return;
          }
        } catch {
          // fallback to mailto prompt below
        }

        setEmailNotices((prev) => ({
          ...prev,
          [orderId]: {
            sent: false,
            message: `Order confirmed! Click "Email Customer" to send notification to ${targetOrder.email}`,
            mailtoHref,
          },
        }));
        onNotify(
          `Order #${orderId} updated to "${status}". Click "Email Customer" on the order card to send email to ${targetOrder.email}.`
        );
      } else {
        onNotify(`Order #${orderId} status saved as "${status}"`);
      }
    } finally {
      setConfirmingOrderId(null);
    }
  };

  const syncSettingsToServer = async (cfg: StoreConfig): Promise<boolean> => {
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ settings: cfg }),
      });
      return res.ok;
    } catch {
      return false;
    }
  };

  const handleSaveConfig = async () => {
    if (!authToken) return;
    setSavingConfig(true);
    setAdminErrorBanner(null);
    const stamped: StoreConfig = {
      ...configDraft,
      updatedAt: new Date().toISOString(),
    };
    try {
      setConfigDraft(stamped);
      onUpdateConfig(stamped);
      const [supaRes, apiOk] = await Promise.all([
        saveSupabaseSettings(stamped),
        syncSettingsToServer(stamped),
      ]);
      if (!supaRes.ok && !apiOk) {
        const msg = `Failed to save settings: ${supaRes.error || 'Database unreachable'}`;
        setAdminErrorBanner(msg);
        onNotify(msg);
        return;
      }
      if (!supaRes.ok && supaRes.error) {
        setAdminErrorBanner(`Saved to server API, but Supabase sync failed (${supaRes.error}). Ensure you ran supabase/schema.sql in Supabase SQL Editor.`);
      }
      onNotify('Store & Homepage settings saved live for all visitors!');
    } finally {
      setSavingConfig(false);
    }
  };

  const persistSectionConfig = async (nextConfig: StoreConfig, successMsg: string) => {
    const stamped: StoreConfig = {
      ...nextConfig,
      updatedAt: new Date().toISOString(),
    };
    setConfigDraft(stamped);
    onUpdateConfig(stamped);
    setSavingSections(true);
    setAdminErrorBanner(null);
    try {
      const [supaRes, apiOk] = await Promise.all([
        saveSupabaseSettings(stamped),
        syncSettingsToServer(stamped),
      ]);
      if (!supaRes.ok && !apiOk) {
        const msg = `${successMsg} (Saved locally only · Supabase error: ${supaRes.error})`;
        setAdminErrorBanner(msg);
        onNotify(msg);
      } else if (!supaRes.ok) {
        setAdminErrorBanner(`Saved to server API, but Supabase sync failed (${supaRes.error}). Visitors on shared links use Supabase — check supabase/schema.sql policies.`);
        onNotify(`${successMsg} (Server synced · Supabase note: ${supaRes.error})`);
      } else {
        onNotify(successMsg);
      }
    } finally {
      setSavingSections(false);
    }
  };

  const handleSaveCustomSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomSection) return;
    const title = (editingCustomSection.title || '').trim();
    if (!title) {
      onNotify('Please enter a section title.');
      return;
    }

    const existingList = configDraft.customSections || [];
    const isEdit = Boolean(
      editingCustomSection.id && existingList.some((s) => s.id === editingCustomSection.id)
    );

    const nextSection: CustomHomepageSection = {
      id: editingCustomSection.id || `sec-${Date.now()}`,
      title,
      badgeText: editingCustomSection.badgeText?.trim() || undefined,
      subtitle: editingCustomSection.subtitle?.trim() || undefined,
      layoutType: editingCustomSection.layoutType || 'products',
      categoryFilter: editingCustomSection.categoryFilter || 'All',
      productIds:
        editingCustomSection.productIds && editingCustomSection.productIds.length > 0
          ? editingCustomSection.productIds
          : undefined,
      bgStyle: editingCustomSection.bgStyle || 'mint',
      placement: editingCustomSection.placement || 'top',
      ctaLabel: editingCustomSection.ctaLabel?.trim() || undefined,
      ctaPage: editingCustomSection.ctaPage || 'deals',
      isVisible: editingCustomSection.isVisible ?? true,
      showInNavbar: editingCustomSection.showInNavbar !== false,
      showInFooter: editingCustomSection.showInFooter !== false,
    };

    const nextCustomSections = isEdit
      ? existingList.map((s) => (s.id === nextSection.id ? nextSection : s))
      : [nextSection, ...existingList];

    const nextConfig: StoreConfig = {
      ...configDraft,
      customSections: nextCustomSections,
    };

    setEditingCustomSection(null);
    await persistSectionConfig(
      nextConfig,
      isEdit
        ? `Section "${nextSection.title}" updated & live on website!`
        : `New section "${nextSection.title}" added & live on website!`
    );
  };

  const handleRemoveCustomSection = async (secId: string, title: string) => {
    const nextCustomSections = (configDraft.customSections || []).filter((s) => s.id !== secId);
    const nextConfig: StoreConfig = {
      ...configDraft,
      customSections: nextCustomSections,
    };
    await persistSectionConfig(nextConfig, `Section "${title}" permanently removed from storefront.`);
  };

  const handleToggleCustomSection = async (secId: string) => {
    const nextCustomSections = (configDraft.customSections || []).map((s) =>
      s.id === secId ? { ...s, isVisible: !s.isVisible } : s
    );
    const toggled = nextCustomSections.find((s) => s.id === secId);
    const nextConfig: StoreConfig = {
      ...configDraft,
      customSections: nextCustomSections,
    };
    await persistSectionConfig(
      nextConfig,
      toggled?.isVisible
        ? `Section "${toggled.title}" restored on homepage.`
        : `Section "${toggled?.title || ''}" hidden from homepage.`
    );
  };

  const handleToggleBuiltInSection = async (
    key: keyof HomepageSectionsConfig,
    label: string,
    visible: boolean
  ) => {
    const nextConfig: StoreConfig = {
      ...configDraft,
      sections: {
        ...configDraft.sections,
        [key]: visible,
      },
    };
    await persistSectionConfig(
      nextConfig,
      visible
        ? `"${label}" restored on homepage.`
        : `"${label}" removed from homepage.`
    );
  };

  const handleSetAllBuiltInSections = async (visible: boolean) => {
    const nextSections = { ...configDraft.sections };
    (Object.keys(DEFAULT_HOMEPAGE_SECTIONS) as (keyof HomepageSectionsConfig)[]).forEach((k) => {
      nextSections[k] = visible;
    });
    const nextConfig: StoreConfig = {
      ...configDraft,
      sections: nextSections,
    };
    await persistSectionConfig(
      nextConfig,
      visible
        ? `All ${SECTION_LABELS.length} built-in homepage sections restored!`
        : `All ${SECTION_LABELS.length} built-in homepage sections removed/hidden!`
    );
  };

  const handleUploadDealMediaFile = async (
    file: File,
    target: 'media' | 'poster'
  ) => {
    if (!file) return;
    if (file.size > 44 * 1024 * 1024) {
      onNotify('File is too large. Please keep deal video or image files under 44 MB.');
      return;
    }
    const isVideoFile =
      file.type.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v|ogg)$/i.test(file.name);

    setUploadingDealMedia(target);
    try {
      // For image files, prefer Supabase Storage first so URLs resolve across shared links & devices
      if (!isVideoFile) {
        const supaImg = await uploadProductImage(file);
        if (supaImg.ok && supaImg.data?.url && /^https?:\/\//i.test(supaImg.data.url)) {
          setEditingDealMedia((prev) => ({
            ...(prev || { mediaType: 'image', isVisible: true }),
            ...(target === 'poster'
              ? { posterUrl: supaImg.data!.url }
              : { mediaUrl: supaImg.data!.url, mediaType: 'image' }),
          }));
          onNotify(target === 'poster' ? 'Video thumbnail uploaded!' : 'Image uploaded & synced!');
          return;
        }
      }

      const res = await fetch('/api/admin/upload-media', {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
          'X-File-Name': encodeURIComponent(file.name),
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: file,
      });

      if (res.ok) {
        const data = (await res.json()) as { url?: string };
        if (data.url) {
          setEditingDealMedia((prev) => ({
            ...(prev || { mediaType: isVideoFile ? 'video' : 'image', isVisible: true }),
            ...(target === 'poster'
              ? { posterUrl: data.url }
              : {
                  mediaUrl: data.url,
                  mediaType: isVideoFile ? 'video' : 'image',
                }),
          }));
          onNotify(
            target === 'poster'
              ? 'Video thumbnail uploaded!'
              : isVideoFile
                ? 'Video uploaded!'
                : 'Image uploaded!'
          );
          return;
        }
      }

      if (!isVideoFile) {
        const fallback = await uploadProductImage(file);
        if (fallback.ok && fallback.data?.url) {
          setEditingDealMedia((prev) => ({
            ...(prev || { mediaType: 'image', isVisible: true }),
            ...(target === 'poster'
              ? { posterUrl: fallback.data!.url }
              : { mediaUrl: fallback.data!.url, mediaType: 'image' }),
          }));
          onNotify('Image ready!');
          return;
        }
      }

      onNotify('Media upload failed. You can also paste a direct MP4, YouTube, or Image URL.');
    } catch {
      onNotify('Upload failed. Please check file format or paste a direct video/image URL.');
    } finally {
      setUploadingDealMedia(null);
    }
  };

  const handleSaveDealMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDealMedia) return;
    const title = (editingDealMedia.title || '').trim();
    const rawMediaUrl = (editingDealMedia.mediaUrl || '').trim();
    const isValidUrlOrPath = /^(https?:\/\/|\/|data:|blob:)/i.test(rawMediaUrl);

    if (!title) {
      onNotify('Please enter a title.');
      return;
    }
    if (!rawMediaUrl || !isValidUrlOrPath) {
      onNotify(
        dealMediaSourceMode === 'upload'
          ? 'Please upload a video or image file first (or switch to Add Link).'
          : 'Please paste a valid video or image link starting with https:// or /'
      );
      return;
    }

    const existingList = configDraft.dealMediaItems || DEFAULT_DEAL_MEDIA_ITEMS;
    const isEdit = Boolean(
      editingDealMedia.id && existingList.some((item) => item.id === editingDealMedia.id)
    );
    const existingItem = existingList.find((item) => item.id === editingDealMedia.id);

    const nextItem: DealMediaItem = {
      id: editingDealMedia.id || `media-${Date.now()}`,
      title,
      subtitle: editingDealMedia.subtitle?.trim() || undefined,
      mediaType: editingDealMedia.mediaType === 'video' ? 'video' : 'image',
      mediaUrl: rawMediaUrl,
      posterUrl:
        editingDealMedia.mediaType === 'video'
          ? editingDealMedia.posterUrl?.trim() || undefined
          : undefined,
      isVisible: editingDealMedia.isVisible !== false,
      createdAt: existingItem?.createdAt || new Date().toISOString(),
    };

    const nextItems = isEdit
      ? existingList.map((item) => (item.id === nextItem.id ? nextItem : item))
      : [nextItem, ...existingList];

    const nextConfig: StoreConfig = {
      ...configDraft,
      sections: {
        ...configDraft.sections,
        videoDeals: true,
      },
      dealMediaItems: nextItems,
    };

    setEditingDealMedia(null);
    await persistSectionConfig(
      nextConfig,
      isEdit
        ? `"${nextItem.title}" updated in Videos & Images!`
        : `New ${nextItem.mediaType} "${nextItem.title}" published live!`
    );
  };

  const handleToggleDealMedia = async (itemId: string) => {
    const existingList = configDraft.dealMediaItems || DEFAULT_DEAL_MEDIA_ITEMS;
    const nextItems = existingList.map((item) =>
      item.id === itemId ? { ...item, isVisible: !item.isVisible } : item
    );
    const target = nextItems.find((item) => item.id === itemId);
    await persistSectionConfig(
      { ...configDraft, dealMediaItems: nextItems },
      target?.isVisible
        ? `"${target.title}" is now visible in Videos & Images.`
        : `"${target?.title || 'Item'}" hidden from website.`
    );
  };

  const handleDeleteDealMedia = async (itemId: string, title: string) => {
    const existingList = configDraft.dealMediaItems || DEFAULT_DEAL_MEDIA_ITEMS;
    const nextItems = existingList.filter((item) => item.id !== itemId);
    await persistSectionConfig(
      { ...configDraft, dealMediaItems: nextItems },
      `"${title}" deleted from Videos & Images.`
    );
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setAdminErrorBanner(null);
    const slug =
      newCatSlug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-') ||
      newCatName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const id = editingCategoryId || slug;
    const existing = categoriesList.find((c) => c.id === id);
    const catRecord: CategoryRecord = {
      id,
      name: newCatName.trim(),
      slug,
      description: existing?.description || `${newCatName.trim()} — Pure Unani herbal formulations`,
      icon: existing?.icon || inferCategoryIconType({ id, slug, name: newCatName.trim() }),
      iconType: existing?.iconType || inferCategoryIconType({ id, slug, name: newCatName.trim() }),
      image: existing?.image || '',
      productCount: existing?.productCount || 0,
      displayOrder: existing?.displayOrder || categoriesList.length + 1,
    };

    const res = await saveSupabaseCategory(catRecord);
    if (!res.ok) {
      const msg = `Failed to save category: ${res.error}`;
      setAdminErrorBanner(msg);
      onNotify(msg);
      return;
    }

    setNewCatName('');
    setNewCatSlug('');
    setEditingCategoryId(null);
    await onRefreshCategories();
    await loadAdminData();
    onNotify(`Category "${catRecord.name}" saved to Supabase & live storefront!`);
  };

  const handleDeleteCategory = async (cat: CategoryRecord) => {
    setAdminErrorBanner(null);
    const res = await deleteSupabaseCategory(cat.id);
    if (!res.ok) {
      const msg = `Failed to delete category "${cat.name}": ${res.error}`;
      setAdminErrorBanner(msg);
      onNotify(msg);
      return;
    }
    await onRefreshCategories();
    await loadAdminData();
    onNotify(`Category "${cat.name}" deleted from Supabase.`);
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode.trim() || newCouponVal <= 0) return;
    setAdminErrorBanner(null);
    const cleanCode = newCouponCode.trim().toUpperCase();
    const res = await saveCoupon({
      code: cleanCode,
      discountType: newCouponType,
      discountValue: newCouponVal,
      minOrderAmount: newCouponMin,
    });
    if (!res.ok || !res.data) {
      const msg = `Failed to save coupon: ${res.error}`;
      setAdminErrorBanner(msg);
      onNotify(msg);
      return;
    }
    setCouponsList((prev) => [res.data!, ...prev.filter((c) => c.code !== cleanCode)]);
    setNewCouponCode('');
    onNotify(`Coupon "${cleanCode}" saved to Supabase and active!`);
  };

  const handleDeleteCoupon = async (id: string, code: string) => {
    setAdminErrorBanner(null);
    const res = await deleteCoupon(id);
    if (!res.ok) {
      const msg = `Failed to delete coupon "${code}": ${res.error}`;
      setAdminErrorBanner(msg);
      onNotify(msg);
      return;
    }
    setCouponsList((prev) => prev.filter((c) => c.id !== id));
    onNotify(`Coupon "${code}" deleted from Supabase.`);
  };

  const handleDeleteReview = async (id: string) => {
    setAdminErrorBanner(null);
    const res = await deleteReview(id, authToken);
    if (!res.ok) {
      const msg = `Failed to delete review: ${res.error}`;
      setAdminErrorBanner(msg);
      onNotify(msg);
      return;
    }
    setReviewsList((prev) => prev.filter((r) => r.id !== id));
    const existingDeleted = Array.isArray(configDraft.deletedReviewIds)
      ? configDraft.deletedReviewIds
      : [];
    const nextDeleted = Array.from(new Set([...existingDeleted, id]));
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!isUuid) {
      await persistSectionConfig(
        {
          ...configDraft,
          deletedReviewIds: nextDeleted,
        },
        'Customer review deleted permanently.'
      );
    } else {
      onNotify('Customer review deleted.');
    }
    await onRefreshReviews();
  };

  const handleAddAdminReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRevAuthor.trim() || newRevComment.trim().length < 4) {
      onNotify('Author name and review comment (min 4 chars) are required.');
      return;
    }
    setAdminErrorBanner(null);
    const res = await submitReview({
      productId: newRevProductId || catalog[0]?.id || 'best-1',
      authorName: newRevAuthor.trim(),
      rating: newRevRating,
      comment: newRevComment.trim(),
    });
    if (!res.ok || !res.data) {
      const msg = `Failed to save review: ${res.error}`;
      setAdminErrorBanner(msg);
      onNotify(msg);
      return;
    }
    setReviewsList((prev) => [res.data!, ...prev]);
    setNewRevAuthor('');
    setNewRevComment('');
    setNewRevRating(5);
    await onRefreshReviews();
    onNotify('Customer review added to Supabase and published on live website!');
  };

  const handleUpdateMessageStatus = async (id: string, status: ContactMessageItem['status']) => {
    setAdminErrorBanner(null);
    const res = await updateContactMessageStatus(id, status);
    if (!res.ok) {
      const msg = `Failed to update message status: ${res.error}`;
      setAdminErrorBanner(msg);
      onNotify(msg);
      return;
    }
    setMessagesList((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    onNotify(`Message marked as ${status}`);
  };

  const filteredProducts = catalog.filter((p) => {
    const matchesSearch =
      !productSearch.trim() ||
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.category.toLowerCase().includes(productSearch.toLowerCase());
    const matchesCat = selectedCategoryFilter === 'all' || p.category === selectedCategoryFilter;
    return matchesSearch && matchesCat;
  });

  const filteredOrders = adminOrders.filter((o) => {
    const matchesSearch =
      !orderSearch.trim() ||
      o.orderId.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.phone.includes(orderSearch);
    const matchesStatus = orderStatusFilter === 'All' || o.status === orderStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const lowStockProducts = catalog.filter(
    (p) => (p.stock ?? 25) <= (p.lowStockThreshold ?? 5)
  );

  const isAuthorizedAdmin = Boolean(
    authToken && user && user.email.toLowerCase() === 'mushahidrafiqe744@gmail.com'
  );

  useEffect(() => {
    if (isAuthorizedAdmin) {
      const adminName = user?.name || 'Mushahid';
      window.setTimeout(() => speakAdminLoginGreeting(adminName), 400);
    }
  }, [isAuthorizedAdmin, user?.name]);

  /* -------------------------- ADMIN LOGIN FORM -------------------------- */
  if (!isAuthorizedAdmin) {
    return (
      <main className="flex-1 min-h-screen bg-[#074d1b] flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="max-w-[1100px] w-full bg-[#074d1b] rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0 border border-emerald-800">
          
          {/* LEFT SECTION (col-span-7) */}
          <div 
            className="lg:col-span-7 p-8 sm:p-12 text-white flex flex-col justify-between relative overflow-hidden bg-cover bg-center"
            style={{ backgroundImage: `url('/images/admin-bg.jpg')` }}
          >
            <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none z-0" />
            
            <div className="relative z-10">
              <div className="flex items-center gap-3.5 mb-8">
                <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center p-1.5 shadow-lg shrink-0 overflow-hidden">
                  <img src="/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png" alt="Karar Matab Logo" className="w-full h-full object-contain rounded-full" />
                </div>
                <div>
                  <h2 className="font-display font-black text-xl tracking-wide text-white">Karar Matab</h2>
                  <p className="text-[11.5px] font-medium text-amber-300 tracking-wider">Pure Unani Herbal Care</p>
                </div>
              </div>

              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#dcb555]/20 border border-[#dcb555]/50 text-[#facc15] text-[11.5px] font-bold mb-6 tracking-wide">
                <span className="w-2 h-2 rounded-full bg-[#facc15] animate-pulse" />
                ADMIN PORTAL
              </div>

              <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white leading-tight mb-4">
                Welcome to Your <span className="text-[#facc15]">Admin</span> Dashboard
              </h1>
              
              <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed mb-8 max-w-lg">
                Manage products, orders, customers and store operations securely from one central hub.
              </p>

              <div className="space-y-3.5 max-w-md">
                {[
                  { title: 'Products & Inventory', desc: 'Catalog, stock levels & variations', icon: <Package className="w-5 h-5 text-amber-300" /> },
                  { title: 'Orders & Customers', desc: 'Fulfillment & customer records', icon: <ShoppingBag className="w-5 h-5 text-amber-300" /> },
                  { title: 'Reports & Analytics', desc: 'Revenue, sales & insights', icon: <BarChart3 className="w-5 h-5 text-amber-300" /> },
                  { title: 'Store Settings', desc: 'Homepage sections & configurations', icon: <Settings className="w-5 h-5 text-amber-300" /> },
                ].map((item, idx) => (
                  <div 
                    key={idx}
                    className="flex items-center gap-4 p-3.5 rounded-2xl bg-black/25 backdrop-blur-md border border-white/10 hover:border-amber-400/40 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-950/60 flex items-center justify-center shrink-0 border border-white/10">
                      {item.icon}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">{item.title}</h4>
                      <p className="text-xs text-emerald-200/80">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative z-10 pt-8 mt-8 border-t border-white/10 text-xs text-emerald-200/60">
              © {new Date().getFullYear()} Karar Matab. All rights reserved.
            </div>
          </div>

          {/* RIGHT SECTION - LOGIN FORM (col-span-5) */}
          <div className="lg:col-span-5 bg-white dark:bg-[#0c1811] p-8 sm:p-12 flex flex-col justify-center relative">
            <div className="w-full max-w-sm mx-auto">
              
              <div className="text-center mb-8">
                <div className="w-14 h-14 rounded-full bg-[#f0f9f3] dark:bg-emerald-950/80 mx-auto flex items-center justify-center p-2 mb-3 shadow-inner border border-emerald-100 dark:border-emerald-900 overflow-hidden">
                  <img src="/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png" alt="Karar Matab" className="w-full h-full object-contain rounded-full" />
                </div>
                <h3 className="font-display font-black text-2xl text-gray-900 dark:text-white tracking-tight">Karar Matab</h3>
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider mt-0.5">Pure Unani Herbal Care</p>
                <div className="w-12 h-1 bg-amber-400 mx-auto mt-2 rounded-full" />
                
                <h2 className="font-display font-extrabold text-xl text-gray-900 dark:text-white mt-6 mb-1">
                  Admin Login
                </h2>
                <p className="text-xs text-gray-500 dark:text-emerald-300/80">
                  Sign in to manage your store
                </p>
              </div>

              <AnimatePresence mode="wait">
                {authError && (
                  <motion.div
                    key={authError}
                    initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -8 }}
                    animate={
                      prefersReduced
                        ? { opacity: 1 }
                        : { opacity: 1, x: [0, -6, 6, -4, 4, 0] }
                    }
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.36 }}
                    className="mb-5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-300 font-medium leading-relaxed"
                  >
                    {authError}
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                <div>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      disabled={authPhase !== 'idle'}
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="Admin Email"
                      className="w-full pl-10 pr-4 py-3 text-sm border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#13241b] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b] transition-shadow disabled:opacity-75"
                    />
                  </div>
                </div>

                <div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      disabled={authPhase !== 'idle'}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Password"
                      className="w-full pl-10 pr-10 py-3 text-sm border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#13241b] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b] transition-shadow disabled:opacity-75"
                    />
                    <motion.button
                      whileHover={{ scale: 1.12 }}
                      whileTap={{ scale: 0.88 }}
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#074d1b] dark:hover:text-[#facc15] cursor-pointer transition-colors"
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {showPassword ? (
                          <motion.span
                            key="eye-off"
                            initial={{ opacity: 0, scale: 0.75, rotate: -15 }}
                            animate={{ opacity: 1, scale: 1, rotate: 0 }}
                            exit={{ opacity: 0, scale: 0.75, rotate: 15 }}
                            transition={{ duration: 0.16 }}
                            className="block"
                          >
                            <EyeOff className="w-4 h-4" />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="eye-on"
                            initial={{ opacity: 0, scale: 0.75, rotate: 15 }}
                            animate={{ opacity: 1, scale: 1, rotate: 0 }}
                            exit={{ opacity: 0, scale: 0.75, rotate: -15 }}
                            transition={{ duration: 0.16 }}
                            className="block"
                          >
                            <Eye className="w-4 h-4" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-600 dark:text-emerald-300/80 pt-1">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={rememberMe}
                    onClick={() => setRememberMe((v) => !v)}
                    className="flex items-center gap-2 cursor-pointer select-none group"
                  >
                    <motion.span
                      animate={{
                        backgroundColor: rememberMe ? '#074d1b' : 'transparent',
                        borderColor: rememberMe ? '#074d1b' : '#9ca3af',
                        scale: rememberMe ? [1, 1.14, 1] : 1,
                      }}
                      transition={{ duration: 0.22 }}
                      className="w-4 h-4 rounded flex items-center justify-center border transition-colors"
                    >
                      <svg viewBox="0 0 16 16" className="w-3 h-3 fill-none stroke-white stroke-[2.4]" strokeLinecap="round" strokeLinejoin="round">
                        <motion.path
                          d="M3.5 8.5L6.5 11.5L12.5 4.5"
                          initial={false}
                          animate={{ pathLength: rememberMe ? 1 : 0, opacity: rememberMe ? 1 : 0 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </svg>
                    </motion.span>
                    <span>Remember Me</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNotify('Please contact the store administrator to reset your admin password.')}
                    className="hover:underline text-[#074d1b] dark:text-[#facc15] font-semibold cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>

                {/* Morphing Sign-In Button: Full Pill -> Rotating Spinner Circle -> Checkmark Circle */}
                <div className="flex justify-center pt-1">
                  <motion.button
                    type="submit"
                    disabled={authLoading || authPhase !== 'idle'}
                    layout
                    initial={false}
                    animate={{
                      width: authPhase === 'idle' ? '100%' : '48px',
                      height: '48px',
                      borderRadius: authPhase === 'idle' ? '12px' : '9999px',
                      backgroundColor:
                        authPhase === 'success'
                          ? '#065f46'
                          : authPhase === 'loading'
                          ? '#04371d'
                          : '#074d1b',
                    }}
                    whileHover={authPhase === 'idle' ? { scale: 1.015, y: -1 } : undefined}
                    whileTap={authPhase === 'idle' ? { scale: 0.97 } : undefined}
                    transition={{
                      width: { duration: prefersReduced ? 0.15 : 0.38, ease: [0.22, 1, 0.36, 1] },
                      borderRadius: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
                      backgroundColor: { duration: 0.28 },
                    }}
                    className="relative overflow-hidden text-white font-bold text-sm flex items-center justify-center shadow-lg hover:shadow-emerald-900/25 cursor-pointer disabled:cursor-default"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {authPhase === 'idle' && (
                        <motion.span
                          key="sign-in-label"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          transition={{ duration: 0.18 }}
                          className="inline-flex items-center justify-center gap-2 whitespace-nowrap px-4"
                        >
                          <span>Sign In</span>
                          <span className="text-amber-400 font-bold">→</span>
                        </motion.span>
                      )}

                      {authPhase === 'loading' && (
                        <motion.span
                          key="sign-in-spinner"
                          initial={{ opacity: 0, scale: 0.6 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.6 }}
                          transition={{ duration: 0.2 }}
                          className="relative w-7 h-7 flex items-center justify-center"
                        >
                          <motion.span
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 0.85, ease: 'linear' }}
                            className="w-6 h-6 rounded-full border-2 border-emerald-300/25 border-t-[#facc15] border-r-emerald-300 block"
                          />
                        </motion.span>
                      )}

                      {authPhase === 'success' && (
                        <motion.span
                          key="sign-in-success"
                          initial={{ opacity: 0, scale: 0.6 }}
                          animate={{ opacity: 1, scale: [0.85, 1.12, 1] }}
                          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                          className="relative flex items-center justify-center"
                        >
                          <motion.span
                            initial={{ scale: 0.6, opacity: 0.7 }}
                            animate={{ scale: 1.9, opacity: 0 }}
                            transition={{ duration: 0.55, ease: 'easeOut' }}
                            className="absolute inset-0 rounded-full border-2 border-[#facc15]"
                          />
                          <svg
                            viewBox="0 0 24 24"
                            className="w-6 h-6 fill-none stroke-[#facc15] stroke-[2.8]"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <motion.path
                              d="M5 13l4 4L19 7"
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                            />
                          </svg>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </div>
              </form>

              <div className="relative my-6 text-center">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200 dark:border-emerald-900/60" /></div>
                <span className="relative bg-white dark:bg-[#0c1811] px-3 text-[11px] uppercase tracking-wider text-gray-400">OR</span>
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={onBackHome}
                  className="text-xs font-bold text-[#074d1b] dark:text-emerald-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Website Store</span>
                </button>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-gray-200 dark:border-emerald-900/60 flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4 text-[#074d1b] dark:text-amber-400" />
              <span>Secure Admin Access — Karar Matab Unani Hub</span>
            </div>
          </div>

        </div>
      </main>
    );
  }

  const adminUser = user || {
    name: 'Mushahid Rafiqe',
    email: 'mushahidrafiqe744@gmail.com',
  };

  /* --------------------------- AUTHENTICATED ADMIN PANEL --------------------- */
  return (
    <main className="flex-1 min-h-screen bg-[#f5f7f5] dark:bg-[#0b1610] pb-10">
      {/* Top Bar */}
      <div className="bg-[#043c22] text-white py-5 border-b border-emerald-900">
        <div className="max-w-[1100px] mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#facc15]">
              Store Operations · {adminUser.email}
            </p>
            <h1 className="font-display font-extrabold text-xl sm:text-2xl">
              Karar Matab Admin Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onRequestBrowserNotifications && browserNotifPerm === 'default' && (
              <button
                type="button"
                onClick={onRequestBrowserNotifications}
                className="px-3 py-1.5 rounded-lg bg-[#facc15] hover:bg-[#eab308] text-[#142611] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Enable Order Alerts</span>
              </button>
            )}
            <span className="px-2.5 py-1.5 rounded-lg bg-emerald-900/70 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Live Order Alerts</span>
            </span>
            <button
              type="button"
              onClick={loadAdminData}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`} />
              <span>Sync Supabase</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="px-3 py-1.5 rounded-lg bg-[#dcb555] text-[#142611] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>View Storefront</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* 10 Navigation Tabs */}
      <div className="bg-white dark:bg-[#102017] border-b border-gray-200 dark:border-emerald-900 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-[1100px] mx-auto px-4 flex flex-wrap gap-1.5 py-2 overflow-x-auto">
          {[
            { id: 'overview' as const, label: 'Overview', icon: <BarChart3 className="w-3.5 h-3.5" /> },
            { id: 'products' as const, label: `Products (${catalog.length})`, icon: <Package className="w-3.5 h-3.5" /> },
            { id: 'categories' as const, label: `Categories (${categoriesList.length})`, icon: <Layers className="w-3.5 h-3.5" /> },
            { id: 'orders' as const, label: `Orders (${adminOrders.length})`, icon: <ShoppingBag className="w-3.5 h-3.5" /> },
            { id: 'customers' as const, label: `Customers (${customersList.length})`, icon: <Users className="w-3.5 h-3.5" /> },
            { id: 'inventory' as const, label: `Inventory (${lowStockProducts.length} low)`, icon: <AlertTriangle className="w-3.5 h-3.5" /> },
            { id: 'coupons' as const, label: `Coupons (${couponsList.length})`, icon: <Tag className="w-3.5 h-3.5" /> },
            { id: 'reviews' as const, label: `Reviews (${reviewsList.length})`, icon: <Star className="w-3.5 h-3.5" /> },
            { id: 'messages' as const, label: `Messages (${messagesList.length})`, icon: <MessageSquare className="w-3.5 h-3.5" /> },
            { id: 'blogs' as const, label: `Blogs (${blogs?.length || 4})`, icon: <BookOpen className="w-3.5 h-3.5" /> },
            { id: 'dealsMedia' as const, label: `Videos & Images (${(configDraft.dealMediaItems || DEFAULT_DEAL_MEDIA_ITEMS).length})`, icon: <Film className="w-3.5 h-3.5" /> },
            { id: 'sections' as const, label: `Sections (${SECTION_LABELS.length + (configDraft.customSections?.length || 0)})`, icon: <LayoutGrid className="w-3.5 h-3.5" /> },
            { id: 'affiliate' as const, label: `Affiliate Store (${affiliateProducts.length})`, icon: <Link2 className="w-3.5 h-3.5" /> },
            { id: 'woocommerce' as const, label: 'WooCommerce', icon: <Globe className="w-3.5 h-3.5" /> },
            { id: 'updates' as const, label: 'App Updates & Notifications', icon: <BellRing className="w-3.5 h-3.5" /> },
            { id: 'homepage' as const, label: 'Store Settings', icon: <Settings className="w-3.5 h-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#074d1b] text-white shadow-xs'
                  : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-emerald-950'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-[1100px] mx-auto px-4 pt-6 space-y-6">
        {adminErrorBanner && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2 font-medium">
            <span>{adminErrorBanner}</span>
            <button
              type="button"
              onClick={() => setAdminErrorBanner(null)}
              className="text-red-500 hover:text-red-700 font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                {
                  label: 'Total Revenue',
                  val: formatStorePrice(
                    adminOrders.reduce((sum, o) => sum + Number(o.total || 0), 0) || analytics?.totalRevenue || 0,
                    storeConfig.currency
                  ),
                },
                { label: 'Database Orders', val: String(adminOrders.length) },
                { label: 'Catalog Products', val: String(catalog.length) },
                {
                  label: 'Low Stock Alerts',
                  val: String(lowStockProducts.length),
                  alert: lowStockProducts.length > 0,
                },
              ].map((card, i) => (
                <div
                  key={i}
                  className={`bg-white dark:bg-[#13241b] rounded-2xl border p-4 space-y-1 shadow-2xs ${
                    card.alert
                      ? 'border-amber-400 bg-amber-50/50 dark:bg-amber-950/20'
                      : 'border-gray-200 dark:border-emerald-900'
                  }`}
                >
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{card.label}</p>
                  <p className="text-xl font-display font-extrabold text-[#054223] dark:text-white tabular-nums">
                    {card.val}
                  </p>
                </div>
              ))}

              <div className="col-span-2 md:col-span-1 bg-gradient-to-br from-[#fefce8] to-[#fffbeb] dark:from-amber-950/40 dark:to-[#13241b] rounded-2xl border border-amber-300 dark:border-amber-700/70 p-4 space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-amber-900 dark:text-amber-300 font-bold">Owner Coin Vault</p>
                  <GoldCoinEmblem className="w-5 h-5 shrink-0" />
                </div>
                <p className="text-xl font-display font-black text-[#054223] dark:text-white tabular-nums">
                  {ownerCoins.toLocaleString()}
                </p>
                {onOpenDailyReward && (
                  <button
                    type="button"
                    onClick={onOpenDailyReward}
                    className="text-[11px] font-extrabold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                  >
                    {ownerClaimedToday ? `Day ${ownerStreakDay} Collected ✓` : 'Claim Daily Coins →'}
                  </button>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15]">Quick Operations</h3>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct({
                      category: 'Men\'s Vitality',
                      brand: 'Karar Matab Classical',
                      benefits: ['100% Pure Unani Herbs'],
                      stock: 25,
                      lowStockThreshold: 5,
                      section: 'flash-grid',
                      price: 999,
                      image: '/src/assets/images/best_pure_shilajit_1798115738409.jpg',
                    });
                    setActiveTab('products');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#074d1b] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Product</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="px-3.5 py-2 rounded-lg bg-[#dcb555] text-[#142611] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Manage Orders</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('inventory')}
                  className="px-3.5 py-2 rounded-lg border border-amber-400 text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Check Low Stock</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('coupons')}
                  className="px-3.5 py-2 rounded-lg border border-gray-300 dark:border-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Tag className="w-4 h-4" />
                  <span>Create Discount Coupon</span>
                </button>
              </div>
            </div>

            {/* Recent Orders Overview */}
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm text-[#054223] dark:text-white">Recent Customer Orders</h3>
                <button
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                >
                  View All Orders →
                </button>
              </div>
              {adminOrders.length === 0 ? (
                <p className="text-xs text-gray-500 py-4 text-center">No orders recorded in database yet.</p>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-emerald-900/50">
                  {adminOrders.slice(0, 5).map((ord) => (
                    <div key={ord.orderId} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-[#054223] dark:text-[#facc15]">#{ord.orderId}</span>
                        <span className="text-gray-500 dark:text-gray-400 ml-2">{ord.customerName} · {ord.city}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-extrabold tabular-nums">{formatStorePrice(ord.total, storeConfig.currency)}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#eef8eb] text-[#074d1b]">
                          {ord.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PRODUCTS */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            {/* Two-Way WooCommerce Sync Controls & Status */}
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-emerald-200 dark:border-emerald-900 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-[#033F12] dark:text-emerald-300">
                    WooCommerce Sync Status:
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      productSyncState === 'synced'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                        : productSyncState === 'syncing'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
                        : productSyncState === 'error'
                        ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-200'
                        : productSyncState === 'not_configured'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-200'
                        : 'bg-gray-100 text-gray-700 dark:bg-emerald-950 dark:text-gray-200'
                    }`}
                  >
                    {productSyncState === 'syncing'
                      ? 'Syncing…'
                      : productSyncState === 'synced'
                      ? 'Synced'
                      : productSyncState === 'error'
                      ? 'Sync Error'
                      : productSyncState === 'not_configured'
                      ? 'Read-Only (Add Secrets)'
                      : 'Ready'}
                  </span>
                  {lastProductSyncAt && (
                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                      Last synced: {new Date(lastProductSyncAt).toLocaleTimeString()}
                    </span>
                  )}
                </div>
                <p className="text-[11.5px] text-gray-600 dark:text-gray-300 mt-1">
                  {productSyncMessage}
                </p>
              </div>
              <button
                type="button"
                disabled={productSyncState === 'syncing'}
                onClick={() => void handleSyncProducts()}
                className="px-4 py-2 rounded-xl bg-[#033F12] hover:bg-[#074d1b] text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${productSyncState === 'syncing' ? 'animate-spin' : ''}`} />
                <span>{productSyncState === 'syncing' ? 'Syncing…' : 'Sync Products'}</span>
              </button>
            </div>

            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search catalog products..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                  />
                </div>
                <select
                  value={selectedCategoryFilter}
                  onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                >
                  <option value="all">All Categories</option>
                  {categoriesList.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setEditingProduct({
                      category: 'Men\'s Vitality',
                      brand: 'Karar Matab Classical',
                      benefits: ['100% Pure Unani Herbs'],
                      stock: 25,
                      lowStockThreshold: 5,
                      section: 'flash-grid',
                      price: 999,
                      image: '/src/assets/images/best_pure_shilajit_1798115738409.jpg',
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#074d1b] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Product</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkBox((v) => !v)}
                  className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-emerald-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Bulk Import</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCatalog}
                  className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-emerald-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>
              </div>
            </div>

            {/* Bulk Import Drawer */}
            {showBulkBox && (
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 rounded-2xl p-4 space-y-3">
                <h4 className="font-bold text-xs text-amber-900 dark:text-amber-200">Paste Products JSON Array</h4>
                <textarea
                  rows={4}
                  value={bulkImportText}
                  onChange={(e) => setBulkImportText(e.target.value)}
                  placeholder={'[ { "name": "Herbal Formulation", "category": "Men\'s Vitality", "price": 1200, "stock": 30 } ]'}
                  className="w-full p-2.5 text-xs font-mono border rounded-lg bg-white dark:bg-[#0c1811]"
                />
                <div className="flex gap-2">
                  <button
                    onClick={handleBulkImport}
                    className="px-3.5 py-1.5 rounded-lg bg-[#074d1b] text-white text-xs font-bold cursor-pointer"
                  >
                    Import to Database
                  </button>
                  <button
                    onClick={() => setShowBulkBox(false)}
                    className="px-3 py-1.5 rounded-lg border text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Products Table */}
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#f5f7f5] dark:bg-emerald-950/50 text-gray-600 dark:text-gray-300 font-bold border-b border-gray-200 dark:border-emerald-900">
                    <tr>
                      <th className="p-3">Product</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Stock</th>
                      <th className="p-3">Badges / Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-emerald-900/40">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50/50 dark:hover:bg-emerald-950/20">
                        <td className="p-3 flex items-center gap-2.5">
                          <img src={p.image} alt={p.name} className="w-10 h-10 object-contain rounded border bg-white p-0.5" />
                          <div>
                            <p className="font-bold text-gray-900 dark:text-white">{p.name}</p>
                            <p className="text-[11px] text-gray-400">SKU: {p.sku || p.id}</p>
                          </div>
                        </td>
                        <td className="p-3">{p.category}</td>
                        <td className="p-3 font-bold tabular-nums">Rs. {p.price.toLocaleString()}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            (p.stock ?? 25) <= (p.lowStockThreshold ?? 5)
                              ? 'bg-red-100 text-red-700'
                              : 'bg-green-100 text-green-700'
                          }`}>
                            {p.stock ?? 25} in stock
                          </span>
                        </td>
                        <td className="p-3">
                          {p.badge && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold mr-1">
                              {p.badge}
                            </span>
                          )}
                          {p.isFeatured && <span className="text-[10px] text-emerald-600 font-bold mr-1">Featured</span>}
                        </td>
                        <td className="p-3 text-right space-x-1">
                          <button
                            type="button"
                            onClick={() => setEditingProduct({ ...p })}
                            className="p-1 rounded hover:bg-gray-100 dark:hover:bg-emerald-900 text-[#074d1b] dark:text-[#facc15] cursor-pointer"
                            title="Edit Product"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/50 text-red-600 cursor-pointer"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Product Edit Modal */}
            {editingProduct && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
                <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-emerald-900">
                    <h3 className="font-display font-extrabold text-base text-[#054223] dark:text-white">
                      {editingProduct.id ? `Edit "${editingProduct.name}"` : 'Add New Unani Product'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-emerald-900 cursor-pointer"
                    >
                      <X className="w-5 h-5 text-gray-500" />
                    </button>
                  </div>

                  <form onSubmit={handleSaveProduct} className="space-y-3.5 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold mb-1">Product Name *</label>
                        <input
                          required
                          value={editingProduct.name || ''}
                          onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                          className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                        />
                      </div>
                      <div>
                        <label className="block font-bold mb-1">Category *</label>
                        <select
                          value={editingProduct.category || ''}
                          onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                          className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                        >
                          {categoriesList.map((c) => (
                            <option key={c.id} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold mb-1">Price (PKR) *</label>
                        <input
                          type="number"
                          required
                          value={editingProduct.price ?? ''}
                          onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                          className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                        />
                      </div>
                      <div>
                        <label className="block font-bold mb-1">Original Price</label>
                        <input
                          type="number"
                          value={editingProduct.originalPrice ?? ''}
                          onChange={(e) => setEditingProduct({ ...editingProduct, originalPrice: e.target.value ? Number(e.target.value) : undefined })}
                          className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                        />
                      </div>
                      <div>
                        <label className="block font-bold mb-1">Stock Units</label>
                        <input
                          type="number"
                          value={editingProduct.stock ?? 25}
                          onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                          className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold mb-1">Homepage Section</label>
                        <select
                          value={editingProduct.section || 'flash-grid'}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              section: e.target.value as Product['section'],
                            })
                          }
                          className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                        >
                          <option value="flash-grid">Flash Offers &amp; Best Selling Grid</option>
                          <option value="bundle">Today&apos;s Bundle Deals</option>
                          <option value="super">Today&apos;s Super Deals</option>
                          <option value="bestselling-top">Best Selling Top 4</option>
                          <option value="buy-again">Buy Again / Popular</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold mb-1">Badge (Optional)</label>
                        <input
                          value={editingProduct.badge || ''}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, badge: e.target.value })
                          }
                          placeholder="e.g. OFFER, BEST SELLER, NEW"
                          className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold mb-1">Subtitle / Pack</label>
                        <input
                          value={editingProduct.subtitle || ''}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, subtitle: e.target.value })
                          }
                          placeholder="e.g. (3 Pieces)"
                          className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                        />
                      </div>
                      <div>
                        <label className="block font-bold mb-1">SKU</label>
                        <input
                          value={editingProduct.sku || ''}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, sku: e.target.value })
                          }
                          placeholder="KM-101"
                          className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                        />
                      </div>
                      <div>
                        <label className="block font-bold mb-1">Brand</label>
                        <input
                          value={editingProduct.brand || 'Karar Matab Classical'}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, brand: e.target.value })
                          }
                          className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold mb-1">Image URL or Upload to Supabase Storage *</label>
                      <div className="flex flex-wrap gap-2">
                        <input
                          required
                          value={editingProduct.image || ''}
                          onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })}
                          placeholder="/src/assets/images/best_pure_shilajit_1798115738409.jpg or https://..."
                          className="flex-1 min-w-[200px] px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                        />
                        <label className="px-3 py-2 rounded-lg bg-[#eef8eb] text-[#074d1b] border border-[#b5dcb0] font-bold cursor-pointer inline-flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingImage}
                            onChange={handleImageFileUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold mb-1">Description</label>
                      <textarea
                        rows={3}
                        value={editingProduct.description || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                      />
                    </div>

                    <div className="flex items-center gap-4 pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingProduct.isFeatured)}
                          onChange={(e) => setEditingProduct({ ...editingProduct, isFeatured: e.target.checked })}
                          className="rounded text-[#074d1b]"
                        />
                        <span>Featured</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingProduct.isNewArrival)}
                          onChange={(e) => setEditingProduct({ ...editingProduct, isNewArrival: e.target.checked })}
                          className="rounded text-[#074d1b]"
                        />
                        <span>New Arrival</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingProduct.isTrending)}
                          onChange={(e) => setEditingProduct({ ...editingProduct, isTrending: e.target.checked })}
                          className="rounded text-[#074d1b]"
                        />
                        <span>Trending</span>
                      </label>
                    </div>

                    <div className="flex gap-2 pt-4">
                      <button
                        type="submit"
                        className="flex-1 py-2.5 rounded-lg bg-[#074d1b] hover:bg-[#053b14] text-white font-bold cursor-pointer"
                      >
                        Save Product to Supabase
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingProduct(null)}
                        className="px-4 py-2.5 rounded-lg border cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
              <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15]">
                {editingCategoryId ? 'Edit Health Category' : 'Add New Health Category'}
              </h3>
              <form onSubmit={handleAddCategory} className="flex flex-wrap gap-3 items-end text-xs">
                <div className="flex-1 min-w-[180px]">
                  <label className="block font-bold mb-1">Category Name</label>
                  <input
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g. Digestive Health"
                    className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                  />
                </div>
                <div className="flex-1 min-w-[180px]">
                  <label className="block font-bold mb-1">URL Slug</label>
                  <input
                    value={newCatSlug}
                    onChange={(e) => setNewCatSlug(e.target.value)}
                    placeholder="e.g. digestive-health"
                    className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#074d1b] text-white font-bold cursor-pointer"
                >
                  {editingCategoryId ? 'Update Category' : 'Save Category'}
                </button>
                {editingCategoryId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategoryId(null);
                      setNewCatName('');
                      setNewCatSlug('');
                    }}
                    className="px-3 py-2 rounded-lg border text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </form>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {categoriesList.map((cat) => {
                const count = catalog.filter((p) => p.category === cat.name).length;
                return (
                  <div
                    key={cat.id}
                    className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4 flex items-center justify-between gap-2"
                  >
                    <div>
                      <h4 className="font-bold text-xs text-gray-900 dark:text-white">{cat.name}</h4>
                      <p className="text-[11px] text-gray-500">{count} products assigned</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategoryId(cat.id);
                          setNewCatName(cat.name);
                          setNewCatSlug(cat.slug || cat.id);
                        }}
                        className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-emerald-900 text-[#074d1b] dark:text-[#facc15] cursor-pointer"
                        title="Edit Category"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/50 text-red-600 cursor-pointer"
                        title="Delete Category"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search by Order ID, customer name, or phone..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                >
                  <option value="All">All Statuses</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Preparing Herbal Pack">Preparing Herbal Pack</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Pending payment">Pending payment</option>
                  <option value="Processing">Processing</option>
                  <option value="On hold">On hold</option>
                  <option value="Completed">Completed</option>
                  <option value="Refunded">Refunded</option>
                  <option value="Failed">Failed</option>
                </select>
              </div>
            </div>

            <div className="space-y-3">
              {filteredOrders.length === 0 ? (
                <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-8 text-center text-xs text-gray-500">
                  No matching orders found.
                </div>
              ) : (
                filteredOrders.map((ord) => (
                  <div
                    key={ord.orderId}
                    className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-100 dark:border-emerald-900/50">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-[#054223] dark:text-[#facc15]">#{ord.orderId}</span>
                        {ord.awaitingConfirmation && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 text-[10px] font-extrabold">
                            Pending Confirmation
                          </span>
                        )}
                        <span className="text-gray-400">·</span>
                        <span className="text-gray-500">{new Date(ord.createdAt).toLocaleDateString()}</span>
                        <span className="text-gray-400">·</span>
                        <span className="font-bold text-gray-700 dark:text-gray-300">{ord.paymentMethod || 'Cash on Delivery'}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {ord.awaitingConfirmation && (
                          <SendAnimatedButton
                            type="button"
                            size="xs"
                            variant="emerald"
                            label="Confirm Order & Email"
                            sentLabel="Sent!"
                            isSending={confirmingOrderId === ord.orderId}
                            disabled={confirmingOrderId === ord.orderId}
                            onClick={() => handleUpdateOrderStatus(ord.orderId, 'Confirmed')}
                            className="text-[#facc15]!"
                          />
                        )}
                        {ord.email && (
                          <a
                            href={buildCustomerMailtoHref(ord, ord.status)}
                            className="px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0c1811] text-[#054223] dark:text-emerald-200 hover:bg-emerald-50 text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" />
                            <span>Email Customer</span>
                          </a>
                        )}
                        <label className="font-bold text-gray-500">Status:</label>
                        <select
                          value={ord.status}
                          disabled={confirmingOrderId === ord.orderId}
                          onChange={(e) => handleUpdateOrderStatus(ord.orderId, e.target.value)}
                          className="px-2.5 py-1 rounded-lg border font-bold text-xs bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 text-[#074d1b] dark:text-[#facc15]"
                        >
                          <option value="Confirmed">Confirmed</option>
                          <option value="Preparing Herbal Pack">Preparing Herbal Pack</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                          <option value="Pending payment">Pending payment</option>
                          <option value="Processing">Processing</option>
                          <option value="On hold">On hold</option>
                          <option value="Completed">Completed</option>
                          <option value="Refunded">Refunded</option>
                          <option value="Failed">Failed</option>
                        </select>
                        {!ord.awaitingConfirmation && (
                          <button
                            type="button"
                            onClick={() =>
                              setOpenReceiptOrderId((prev) =>
                                prev === ord.orderId ? null : ord.orderId
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              openReceiptOrderId === ord.orderId
                                ? 'bg-[#074d1b] text-[#facc15] border-[#074d1b]'
                                : 'bg-white dark:bg-[#0c1811] text-[#054223] dark:text-emerald-200 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50'
                            }`}
                          >
                            <Printer className="w-3 h-3" />
                            <span>Receipt</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {emailNotices[ord.orderId] && (
                      <div
                        className={`px-3 py-2 rounded-lg text-[11px] font-semibold flex flex-wrap items-center justify-between gap-2 ${
                          emailNotices[ord.orderId].sent
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[#054223] dark:text-emerald-200'
                            : 'bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          <span>{emailNotices[ord.orderId].message}</span>
                        </span>
                        {emailNotices[ord.orderId].mailtoHref && (
                          <a
                            href={emailNotices[ord.orderId].mailtoHref}
                            className="px-2.5 py-1 rounded bg-[#074d1b] text-white font-bold text-[10.5px] hover:bg-[#053b14]"
                          >
                            Open Email App →
                          </a>
                        )}
                      </div>
                    )}

                    <div className="grid sm:grid-cols-3 gap-3">
                      <div>
                        <p className="font-bold text-gray-500">Customer</p>
                        <p className="font-bold text-gray-900 dark:text-white">{ord.customerName}</p>
                        <p className="text-gray-600 dark:text-gray-400">{ord.phone}</p>
                        {ord.email && <p className="text-gray-400 text-[11px]">{ord.email}</p>}
                      </div>
                      <div>
                        <p className="font-bold text-gray-500">Delivery Address</p>
                        <p className="text-gray-800 dark:text-gray-200">{ord.address}</p>
                        <p className="text-gray-600 dark:text-gray-400">{ord.city}, {ord.country || 'Pakistan'}</p>
                      </div>
                      <div className="text-right sm:border-l sm:pl-3 border-gray-100 dark:border-emerald-900/50">
                        <p className="font-bold text-gray-500">Total Payable</p>
                        <p className="font-extrabold text-base text-[#054223] dark:text-white tabular-nums">
                          {formatStorePrice(ord.total, storeConfig.currency)}
                        </p>
                        {ord.couponCode && (
                          <span className="text-[10px] text-emerald-600 font-bold">Coupon: {ord.couponCode}</span>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-gray-100 dark:border-emerald-900/40">
                      <p className="font-bold text-gray-500 mb-1">Items ({ord.items.length}):</p>
                      <div className="flex flex-wrap gap-2">
                        {ord.items.map((it, idx) => (
                          <span key={idx} className="px-2 py-1 rounded bg-gray-100 dark:bg-emerald-950/40 text-[11px]">
                            {it.name} <strong className="text-[#054223] dark:text-[#facc15]">x{it.quantity}</strong> (Rs. {it.price.toLocaleString()})
                          </span>
                        ))}
                      </div>
                    </div>

                    {openReceiptOrderId === ord.orderId && (
                      <div className="pt-3 border-t border-emerald-200/70 dark:border-emerald-900/60">
                        <ThermalReceiptPrinter
                          order={ord}
                          locked={Boolean(ord.awaitingConfirmation)}
                          autoPrint={!ord.awaitingConfirmation}
                          autoPrintOnUnlock={true}
                          compact={true}
                        />
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: CUSTOMERS */}
        {activeTab === 'customers' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5">
              <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15] mb-3">
                Registered Customer Profiles
              </h3>
              {customersList.length === 0 ? (
                <div className="text-center py-8 text-xs text-gray-500 space-y-2">
                  <p>Customer accounts created via Supabase Auth will appear here automatically.</p>
                  <p className="text-gray-400">Authorized Admin: {adminUser.email}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#f5f7f5] dark:bg-emerald-950/50 font-bold border-b border-gray-200 dark:border-emerald-900">
                      <tr>
                        <th className="p-3">Customer</th>
                        <th className="p-3">Email</th>
                        <th className="p-3">Phone</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-emerald-900/40">
                      {customersList.map((cust) => (
                        <tr key={cust.id} className="hover:bg-gray-50 dark:hover:bg-emerald-950/20">
                          <td className="p-3 font-bold">{cust.fullName}</td>
                          <td className="p-3 text-gray-600 dark:text-gray-300">{cust.email}</td>
                          <td className="p-3">{cust.phone || '—'}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              cust.role === 'admin' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'
                            }`}>
                              {cust.role}
                            </span>
                          </td>
                          <td className="p-3 text-gray-400">
                            {cust.createdAt ? new Date(cust.createdAt).toLocaleDateString() : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 6: INVENTORY & STOCK */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15]">
                Real-Time Stock & Inventory Management
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-300">
                Adjust inventory units directly. Changes sync immediately to Supabase and update customer stock levels in real time.
              </p>
            </div>

            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 overflow-hidden shadow-2xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#f5f7f5] dark:bg-emerald-950/50 font-bold border-b border-gray-200 dark:border-emerald-900">
                  <tr>
                    <th className="p-3">Product</th>
                    <th className="p-3">SKU</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Current Stock</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Quick Stock Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-emerald-900/40">
                  {catalog.map((p) => {
                    const currentStock = p.stock ?? 25;
                    const threshold = p.lowStockThreshold ?? 5;
                    const isLow = currentStock <= threshold;
                    return (
                      <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-emerald-950/20">
                        <td className="p-3 flex items-center gap-2">
                          <img src={p.image} alt={p.name} className="w-8 h-8 object-contain rounded border bg-white" />
                          <span className="font-bold text-gray-900 dark:text-white">{p.name}</span>
                        </td>
                        <td className="p-3 text-gray-400">{p.sku || p.id}</td>
                        <td className="p-3">{p.category}</td>
                        <td className="p-3 font-extrabold tabular-nums text-sm">{currentStock}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isLow ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                          }`}>
                            {isLow ? 'Low Stock' : 'Healthy'}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-1.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateStockQuick(p, currentStock - 1)}
                            className="px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 dark:bg-emerald-950 font-bold cursor-pointer"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateStockQuick(p, currentStock + 5)}
                            className="px-2 py-1 rounded bg-[#074d1b] text-white font-bold cursor-pointer"
                          >
                            +5
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateStockQuick(p, currentStock + 20)}
                            className="px-2 py-1 rounded bg-[#dcb555] text-[#142611] font-extrabold cursor-pointer"
                          >
                            +20 Restock
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 7: COUPONS */}
        {activeTab === 'coupons' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
              <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15]">
                Create Discount Coupon
              </h3>
              <form onSubmit={handleAddCoupon} className="grid sm:grid-cols-5 gap-3 items-end text-xs">
                <div>
                  <label className="block font-bold mb-1">Coupon Code *</label>
                  <input
                    required
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                    placeholder="e.g. EID2025"
                    className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Discount Type</label>
                  <select
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value as 'percentage' | 'fixed')}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed PKR (Rs.)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Discount Value</label>
                  <input
                    type="number"
                    required
                    value={newCouponVal}
                    onChange={(e) => setNewCouponVal(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Min Order (PKR)</label>
                  <input
                    type="number"
                    required
                    value={newCouponMin}
                    onChange={(e) => setNewCouponMin(Number(e.target.value))}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-[#074d1b] text-white font-bold cursor-pointer"
                >
                  Save Coupon
                </button>
              </form>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              {couponsList.map((cp) => (
                <div
                  key={cp.id}
                  className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-4 space-y-2 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-extrabold text-sm px-2 py-0.5 rounded bg-[#eef8eb] text-[#074d1b]">
                      {cp.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(cp.id, cp.code)}
                      className="text-red-500 hover:text-red-700 cursor-pointer p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs font-bold text-gray-800 dark:text-gray-200">
                    {cp.discountType === 'percentage' ? `${cp.discountValue}% OFF` : `Rs. ${cp.discountValue} Flat Discount`}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Min Order: Rs. {cp.minOrderAmount.toLocaleString()} · Used {cp.usageCount} times
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 8: CUSTOMER REVIEWS */}
        {activeTab === 'reviews' && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddAdminReview}
              className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-3 text-xs"
            >
              <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15]">
                Add Verified Customer Review
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={newRevProductId}
                  onChange={(e) => setNewRevProductId(e.target.value)}
                  className="px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                >
                  {catalog.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  value={newRevAuthor}
                  onChange={(e) => setNewRevAuthor(e.target.value)}
                  placeholder="Customer Name & City (e.g. Bilal — Lahore)"
                  className="px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                />
                <select
                  value={newRevRating}
                  onChange={(e) => setNewRevRating(Number(e.target.value))}
                  className="px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Stars
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  required
                  value={newRevComment}
                  onChange={(e) => setNewRevComment(e.target.value)}
                  placeholder="Write customer feedback..."
                  className="flex-1 px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#074d1b] hover:bg-[#053b14] text-white font-bold cursor-pointer"
                >
                  Publish Review
                </button>
              </div>
            </form>

            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5">
              <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15] mb-3">
                Customer Reviews Moderation ({reviewsList.length})
              </h3>
              {reviewsList.length === 0 ? (
                <p className="text-xs text-gray-500 py-6 text-center">No customer reviews to moderate.</p>
              ) : (
                <div className="space-y-3">
                  {reviewsList.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3.5 rounded-xl border border-gray-100 dark:border-emerald-900 flex items-start justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900 dark:text-white">{rev.authorName}</span>
                          <span className="text-amber-500 font-bold">★ {rev.rating}</span>
                          <span className="text-gray-400 text-[10px]">{new Date(rev.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p className="text-gray-700 dark:text-gray-300 italic">&ldquo;{rev.comment}&rdquo;</p>
                        <p className="text-[10px] text-gray-400">Product ID: {rev.productId}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev.id)}
                        className="px-2.5 py-1 rounded border border-red-200 text-red-600 hover:bg-red-50 text-[11px] font-bold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 9: CONTACT MESSAGES */}
        {activeTab === 'messages' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5">
              <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15] mb-3">
                Customer Inquiries &amp; Consultations ({messagesList.length})
              </h3>
              {messagesList.length === 0 ? (
                <p className="text-xs text-gray-500 py-6 text-center">No contact inquiries recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {messagesList.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-4 rounded-xl border border-gray-100 dark:border-emerald-900 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-bold text-gray-900 dark:text-white">{msg.name}</span>
                          <span className="text-gray-500 ml-2">({msg.email})</span>
                          {msg.phone && <span className="text-gray-600 dark:text-gray-300 ml-2">· {msg.phone}</span>}
                        </div>
                        <span className="text-gray-400 text-[10px]">{new Date(msg.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="font-semibold text-gray-800 dark:text-gray-200">{msg.subject}</p>
                      <p className="text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-emerald-950/40 p-2.5 rounded-lg">
                        {msg.message}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            {msg.status}
                          </span>
                          <select
                            value={msg.status}
                            onChange={(e) =>
                              handleUpdateMessageStatus(
                                msg.id,
                                e.target.value as ContactMessageItem['status']
                              )
                            }
                            className="px-2 py-1 text-[11px] border rounded bg-white dark:bg-[#0c1811] dark:border-emerald-800"
                          >
                            <option value="Unread">Unread</option>
                            <option value="Replied">Replied</option>
                            <option value="Archived">Archived</option>
                          </select>
                        </div>
                        {msg.phone && (
                          <a
                            href={`https://wa.me/${msg.phone.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#1db344] text-white text-[11px] font-bold"
                          >
                            <span>Reply via WhatsApp</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 11: BLOGS / WELLNESS JOURNAL MANAGEMENT */}
        {activeTab === 'blogs' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-[#054223] dark:text-[#facc15]">
                  Unani Wellness Journal Articles ({blogs?.length || 0})
                </h3>
                <p className="text-xs text-gray-500 dark:text-emerald-300/80 mt-0.5">
                  Publish or manage Hikmat wellness articles, herbal guides, and product links.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingBlog(true)}
                className="px-4 py-2.5 rounded-xl bg-[#074d1b] hover:bg-[#053b14] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4 text-amber-400" />
                <span>Add New Blog Article</span>
              </button>
            </div>

            {/* Add Blog Modal / Drawer */}
            {isAddingBlog && (
              <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-emerald-400/50 p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-emerald-900">
                  <h4 className="font-display font-extrabold text-sm text-[#054223] dark:text-white">
                    Publish New Wellness Journal Article
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsAddingBlog(false)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <form onSubmit={handleSaveNewBlog} className="space-y-4 text-xs">
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block font-bold mb-1">Article Title *</label>
                      <input
                        type="text"
                        required
                        value={newBlogTitle}
                        onChange={(e) => setNewBlogTitle(e.target.value)}
                        placeholder="e.g. Healing Joint Stiffness with Natural Herbs"
                        className="w-full px-3 py-2 border rounded-xl dark:bg-[#0c1811] dark:border-emerald-800"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Category *</label>
                      <select
                        required={!customBlogCategoryMode}
                        value={
                          customBlogCategoryMode
                            ? '__custom__'
                            : blogCategoryOptions.includes(newBlogCategory)
                            ? newBlogCategory
                            : '__custom__'
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '__custom__') {
                            setCustomBlogCategoryMode(true);
                            setNewBlogCategory('');
                          } else {
                            setCustomBlogCategoryMode(false);
                            setNewBlogCategory(val);
                          }
                        }}
                        aria-label="Wellness journal article category"
                        className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-[#0c1811] dark:border-emerald-800"
                      >
                        {blogCategoryOptions.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                        <option value="__custom__">+ Custom Category...</option>
                      </select>
                      {customBlogCategoryMode && (
                        <input
                          type="text"
                          required
                          value={newBlogCategory}
                          onChange={(e) => setNewBlogCategory(e.target.value)}
                          placeholder="Enter custom category name..."
                          className="mt-2 w-full px-3 py-2 border rounded-xl dark:bg-[#0c1811] dark:border-emerald-800"
                        />
                      )}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold mb-1">Read Time</label>
                      <input
                        type="text"
                        value={newBlogReadTime}
                        onChange={(e) => setNewBlogReadTime(e.target.value)}
                        placeholder="e.g. 4 min read"
                        className="w-full px-3 py-2 border rounded-xl dark:bg-[#0c1811] dark:border-emerald-800"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Related Product</label>
                      <select
                        value={newBlogRelatedId}
                        onChange={(e) => setNewBlogRelatedId(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl dark:bg-[#0c1811] dark:border-emerald-800"
                      >
                        {catalog.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.id})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold mb-1">Short Summary *</label>
                    <textarea
                      required
                      rows={2}
                      value={newBlogSummary}
                      onChange={(e) => setNewBlogSummary(e.target.value)}
                      placeholder="Brief overview of the wellness article..."
                      className="w-full px-3 py-2 border rounded-xl dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>

                  <div>
                    <label className="block font-bold mb-1">Article Content Paragraphs (one paragraph per line)</label>
                    <textarea
                      rows={4}
                      value={newBlogContent}
                      onChange={(e) => setNewBlogContent(e.target.value)}
                      placeholder="Paragraph 1 introduction...&#10;Paragraph 2 detailed wisdom...&#10;Paragraph 3 conclusion..."
                      className="w-full px-3 py-2 border rounded-xl dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingBlog(false)}
                      className="px-4 py-2 rounded-xl border border-gray-300 dark:border-emerald-800 font-bold text-gray-700 dark:text-gray-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingBlog}
                      className="px-5 py-2 rounded-xl bg-[#074d1b] text-white font-bold disabled:opacity-60 cursor-pointer"
                    >
                      {savingBlog ? 'Publishing...' : 'Publish Article'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Articles List */}
            <div className="grid sm:grid-cols-2 gap-4">
              {(blogs || INITIAL_BLOG_ARTICLES).map((post) => (
                <div
                  key={post.id}
                  className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 flex flex-col justify-between shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                      <span className="font-bold text-[#074d1b] dark:text-amber-400">{post.category}</span>
                      <span className="bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded text-[11px] font-medium">
                        {post.readTime}
                      </span>
                    </div>
                    <h4 className="font-display font-extrabold text-sm text-gray-900 dark:text-white leading-snug">
                      {post.title}
                    </h4>
                    <p className="text-xs text-gray-600 dark:text-emerald-200/80 mt-1.5 line-clamp-2">
                      {post.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-emerald-900 flex items-center justify-between">
                    <span className="text-[11px] text-gray-400">Related ID: {post.relatedProductId}</span>
                    <button
                      type="button"
                      onClick={() => onDeleteBlog?.(post.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 font-bold text-xs cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 10B: ADD & REMOVE STOREFRONT SECTIONS */}
        {activeTab === 'sections' && (
          <div className="space-y-6">
            {/* Header + Add Button */}
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-base text-[#054223] dark:text-[#facc15]">
                  Website Sections Manager (Add / Remove)
                </h3>
                <p className="text-xs text-gray-500 dark:text-emerald-300/80 mt-0.5">
                  Add new custom product showcases or promotional banners anywhere on the homepage, or remove/restore any built-in section in one click.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditingCustomSection({
                    title: '',
                    badgeText: 'SPECIAL COLLECTION',
                    subtitle: '',
                    layoutType: 'products',
                    categoryFilter: 'All',
                    productIds: [],
                    bgStyle: 'mint',
                    placement: 'top',
                    ctaLabel: 'Shop Collection',
                    ctaPage: 'deals',
                    isVisible: true,
                    showInNavbar: true,
                    showInFooter: true,
                  })
                }
                className="px-4 py-2.5 rounded-xl bg-[#074d1b] hover:bg-[#053b14] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4 text-[#facc15]" />
                <span>Add New Section</span>
              </button>
            </div>

            {/* Custom Section Builder Form */}
            {editingCustomSection && (
              <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-emerald-400/60 p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-emerald-900">
                  <h4 className="font-display font-extrabold text-sm text-[#054223] dark:text-white">
                    {editingCustomSection.id
                      ? `Edit Section: "${editingCustomSection.title}"`
                      : 'Create New Homepage Section'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setEditingCustomSection(null)}
                    className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-emerald-900 text-gray-400 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveCustomSection} className="space-y-4 text-xs">
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block font-bold mb-1">Section Title *</label>
                      <input
                        type="text"
                        required
                        value={editingCustomSection.title || ''}
                        onChange={(e) =>
                          setEditingCustomSection({ ...editingCustomSection, title: e.target.value })
                        }
                        placeholder="e.g. Winter Immunity Specials or Eid Hikmat Offers"
                        className="w-full px-3 py-2 border rounded-xl dark:bg-[#0c1811] dark:border-emerald-800"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Badge Text (Optional)</label>
                      <input
                        type="text"
                        value={editingCustomSection.badgeText || ''}
                        onChange={(e) =>
                          setEditingCustomSection({
                            ...editingCustomSection,
                            badgeText: e.target.value,
                          })
                        }
                        placeholder="e.g. NEW / HOT / SEASONAL"
                        className="w-full px-3 py-2 border rounded-xl dark:bg-[#0c1811] dark:border-emerald-800"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-bold mb-1">Section Type</label>
                      <select
                        value={editingCustomSection.layoutType || 'products'}
                        onChange={(e) =>
                          setEditingCustomSection({
                            ...editingCustomSection,
                            layoutType: e.target.value as CustomHomepageSection['layoutType'],
                          })
                        }
                        className="w-full px-3 py-2 border rounded-xl dark:bg-[#0c1811] dark:border-emerald-800"
                      >
                        <option value="products">Product Showcase Grid</option>
                        <option value="banner">Promotional Announcement Banner</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Homepage Placement</label>
                      <select
                        value={editingCustomSection.placement || 'top'}
                        onChange={(e) =>
                          setEditingCustomSection({
                            ...editingCustomSection,
                            placement: e.target.value as CustomHomepageSection['placement'],
                          })
                        }
                        className="w-full px-3 py-2 border rounded-xl dark:bg-[#0c1811] dark:border-emerald-800"
                      >
                        <option value="top">Top (Below Categories &amp; Timer)</option>
                        <option value="middle">Middle (After Featured Products)</option>
                        <option value="bottom">Bottom (Above Customer Reviews)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Background Theme</label>
                      <select
                        value={editingCustomSection.bgStyle || 'mint'}
                        onChange={(e) =>
                          setEditingCustomSection({
                            ...editingCustomSection,
                            bgStyle: e.target.value as CustomHomepageSection['bgStyle'],
                          })
                        }
                        className="w-full px-3 py-2 border rounded-xl dark:bg-[#0c1811] dark:border-emerald-800"
                      >
                        <option value="white">Clean White</option>
                        <option value="mint">Botanical Mint</option>
                        <option value="amber">Warm Amber Gold</option>
                        <option value="emerald">Deep Unani Emerald</option>
                      </select>
                    </div>
                  </div>

                  {(editingCustomSection.layoutType || 'products') === 'products' ? (
                    <div className="space-y-3 p-3.5 rounded-xl bg-[#f5f7f5] dark:bg-[#0c1811] border border-gray-200 dark:border-emerald-900">
                      <div>
                        <label className="block font-bold mb-1">
                          Auto-Fill from Category (or pick specific products below)
                        </label>
                        <select
                          value={editingCustomSection.categoryFilter || 'All'}
                          onChange={(e) =>
                            setEditingCustomSection({
                              ...editingCustomSection,
                              categoryFilter: e.target.value,
                            })
                          }
                          className="w-full sm:w-72 px-3 py-2 border rounded-lg bg-white dark:bg-[#13241b] dark:border-emerald-800"
                        >
                          <option value="All">All Products (Top 8)</option>
                          {categoriesList.map((c) => (
                            <option key={c.id} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold mb-1.5">
                          Hand-Pick Specific Products (Optional — {editingCustomSection.productIds?.length || 0} selected)
                        </label>
                        <div className="max-h-40 overflow-y-auto grid sm:grid-cols-2 md:grid-cols-3 gap-2 p-2 bg-white dark:bg-[#13241b] rounded-lg border border-gray-200 dark:border-emerald-900">
                          {catalog.map((prod) => {
                            const checked = (editingCustomSection.productIds || []).includes(prod.id);
                            return (
                              <label
                                key={`pick-${prod.id}`}
                                className={`flex items-center gap-2 p-1.5 rounded-lg border cursor-pointer text-[11px] ${
                                  checked
                                    ? 'border-[#074d1b] bg-emerald-50 dark:bg-emerald-950/60 font-bold'
                                    : 'border-gray-100 dark:border-emerald-900/50'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) => {
                                    const current = editingCustomSection.productIds || [];
                                    const next = e.target.checked
                                      ? [...current, prod.id]
                                      : current.filter((id) => id !== prod.id);
                                    setEditingCustomSection({
                                      ...editingCustomSection,
                                      productIds: next,
                                    });
                                  }}
                                  className="rounded text-[#074d1b]"
                                />
                                <span className="truncate">{prod.name}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 p-3.5 rounded-xl bg-[#f5f7f5] dark:bg-[#0c1811] border border-gray-200 dark:border-emerald-900">
                      <div>
                        <label className="block font-bold mb-1">Banner Subtitle / Message</label>
                        <textarea
                          rows={2}
                          value={editingCustomSection.subtitle || ''}
                          onChange={(e) =>
                            setEditingCustomSection({
                              ...editingCustomSection,
                              subtitle: e.target.value,
                            })
                          }
                          placeholder="Write your promotional offer or herbal guidance message..."
                          className="w-full px-3 py-2 border rounded-lg bg-white dark:bg-[#13241b] dark:border-emerald-800"
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold mb-1">Button Text (Optional)</label>
                          <input
                            type="text"
                            value={editingCustomSection.ctaLabel || ''}
                            onChange={(e) =>
                              setEditingCustomSection({
                                ...editingCustomSection,
                                ctaLabel: e.target.value,
                              })
                            }
                            placeholder="e.g. Grab Offer Now"
                            className="w-full px-3 py-2 border rounded-lg bg-white dark:bg-[#13241b] dark:border-emerald-800"
                          />
                        </div>
                        <div>
                          <label className="block font-bold mb-1">Button Opens Page</label>
                          <select
                            value={editingCustomSection.ctaPage || 'deals'}
                            onChange={(e) =>
                              setEditingCustomSection({
                                ...editingCustomSection,
                                ctaPage: e.target.value as CustomHomepageSection['ctaPage'],
                              })
                            }
                            className="w-full px-3 py-2 border rounded-lg bg-white dark:bg-[#13241b] dark:border-emerald-800"
                          >
                            <option value="deals">Combo Deals</option>
                            <option value="remedies">Herbal Remedies</option>
                            <option value="baskets">Custom Baskets</option>
                            <option value="consult">Hakeem Consult</option>
                            <option value="blog">Wellness Blog</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <label className="inline-flex items-center gap-2 font-bold text-gray-800 dark:text-gray-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingCustomSection.showInNavbar !== false}
                        onChange={(e) =>
                          setEditingCustomSection({
                            ...editingCustomSection,
                            showInNavbar: e.target.checked,
                          })
                        }
                        className="rounded text-[#074d1b]"
                      />
                      <span>Show in Navigation Bar</span>
                    </label>
                    <label className="inline-flex items-center gap-2 font-bold text-gray-800 dark:text-gray-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingCustomSection.showInFooter !== false}
                        onChange={(e) =>
                          setEditingCustomSection({
                            ...editingCustomSection,
                            showInFooter: e.target.checked,
                          })
                        }
                        className="rounded text-[#074d1b]"
                      />
                      <span>Show in Website Footer</span>
                    </label>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingCustomSection(null)}
                      className="px-4 py-2 rounded-xl border border-gray-300 dark:border-emerald-800 font-bold text-gray-700 dark:text-gray-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingSections}
                      className="px-5 py-2 rounded-xl bg-[#074d1b] hover:bg-[#053b14] text-white font-bold disabled:opacity-60 cursor-pointer"
                    >
                      {savingSections
                        ? 'Saving...'
                        : editingCustomSection.id
                        ? 'Update Section'
                        : 'Publish Section Live'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Custom Added Sections List */}
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15]">
                  Custom Added Sections ({configDraft.customSections?.length || 0})
                </h3>
                <span className="text-[11px] text-gray-500 dark:text-emerald-300/70">
                  Created by Admin · Appears live on storefront
                </span>
              </div>

              {(configDraft.customSections || []).length === 0 ? (
                <div className="rounded-xl border border-dashed border-emerald-300/70 dark:border-emerald-800 p-6 text-center text-xs text-gray-500 dark:text-emerald-200/70">
                  No custom sections added yet. Click <strong>&ldquo;Add New Section&rdquo;</strong> above to create a product showcase or promotional banner.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3.5">
                  {(configDraft.customSections || []).map((sec) => (
                    <div
                      key={sec.id}
                      className={`p-4 rounded-xl border transition-colors flex flex-col justify-between gap-3 text-xs ${
                        sec.isVisible
                          ? 'border-emerald-200 dark:border-emerald-800 bg-[#f9fcf8] dark:bg-[#0f1f16]'
                          : 'border-gray-200 dark:border-emerald-950 bg-gray-50/70 dark:bg-[#0b1510] opacity-75'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-[#074d1b] text-[#facc15] text-[10px] font-extrabold uppercase">
                            {sec.layoutType === 'products' ? 'Products Grid' : 'Promo Banner'}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold uppercase">
                            Position: {sec.placement}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              sec.isVisible
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {sec.isVisible ? 'Visible' : 'Hidden'}
                          </span>
                          {sec.showInNavbar !== false && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 text-[10px] font-bold">
                              Navbar
                            </span>
                          )}
                          {sec.showInFooter !== false && (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-200 text-[10px] font-bold">
                              Footer
                            </span>
                          )}
                        </div>
                        <h4 className="font-display font-extrabold text-sm text-gray-900 dark:text-white">
                          {sec.title}
                        </h4>
                        {sec.subtitle && (
                          <p className="text-[11px] text-gray-600 dark:text-gray-300 line-clamp-2">
                            {sec.subtitle}
                          </p>
                        )}
                        {sec.layoutType === 'products' && (
                          <p className="text-[11px] text-gray-500">
                            Source:{' '}
                            {sec.productIds && sec.productIds.length > 0
                              ? `${sec.productIds.length} selected product(s)`
                              : `Category "${sec.categoryFilter || 'All'}"`}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200/70 dark:border-emerald-900">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={savingSections}
                            onClick={() => handleToggleCustomSection(sec.id)}
                            className="px-2.5 py-1 rounded-lg border border-gray-300 dark:border-emerald-800 font-bold hover:bg-gray-100 dark:hover:bg-emerald-950 cursor-pointer"
                          >
                            {sec.isVisible ? 'Hide' : 'Show'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCustomSection({ ...sec })}
                            className="px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-800 text-[#074d1b] dark:text-[#facc15] font-bold inline-flex items-center gap-1 hover:bg-emerald-50 dark:hover:bg-emerald-950 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={savingSections}
                          onClick={() => handleRemoveCustomSection(sec.id, sec.title)}
                          className="px-3 py-1 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Built-In 18 Homepage Sections Remove / Restore */}
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-sm text-[#054223] dark:text-white">
                    Built-In Website Sections ({SECTION_LABELS.length})
                  </h3>
                  <p className="text-[11px] text-gray-500 dark:text-emerald-300/70">
                    Remove any default section you don&apos;t want on the homepage, or restore it anytime.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    disabled={savingSections}
                    onClick={() => handleSetAllBuiltInSections(true)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-[#074d1b] dark:text-[#facc15] font-bold cursor-pointer"
                  >
                    Restore All
                  </button>
                  <button
                    type="button"
                    disabled={savingSections}
                    onClick={() => handleSetAllBuiltInSections(false)}
                    className="px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 font-bold cursor-pointer"
                  >
                    Remove All
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {SECTION_LABELS.map((sec) => {
                  const isActive = Boolean(configDraft.sections[sec.key]);
                  return (
                    <div
                      key={`sec-mgr-${sec.key}`}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                        isActive
                          ? 'border-emerald-200/80 dark:border-emerald-900 bg-white dark:bg-[#0f1f16]'
                          : 'border-red-200/70 dark:border-red-950 bg-red-50/30 dark:bg-red-950/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-gray-800 dark:text-gray-100 truncate">
                          {sec.label}
                        </p>
                        <span
                          className={`inline-block mt-0.5 text-[10px] font-bold ${
                            isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
                          }`}
                        >
                          {isActive ? 'Active on Website' : 'Removed from Website'}
                        </span>
                      </div>
                      {isActive ? (
                        <button
                          type="button"
                          disabled={savingSections}
                          onClick={() => handleToggleBuiltInSection(sec.key, sec.label, false)}
                          className="shrink-0 px-2.5 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={savingSections}
                          onClick={() => handleToggleBuiltInSection(sec.key, sec.label, true)}
                          className="shrink-0 px-2.5 py-1.5 rounded-lg bg-[#074d1b] text-white hover:bg-[#053b14] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Restore</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 11: VIDEOS & IMAGES MANAGER */}
        {activeTab === 'dealsMedia' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-extrabold text-base text-[#054223] dark:text-[#facc15] flex items-center gap-2">
                    <Film className="w-4 h-4" />
                    <span>Videos &amp; Images Gallery</span>
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-emerald-300/75 mt-0.5">
                    Upload MP4/WebM videos, YouTube/Vimeo links, or images. Everything saved here appears on the homepage section and the Videos page.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingSections}
                    onClick={() =>
                      handleToggleBuiltInSection(
                        'videoDeals',
                        '5B. Videos & Images Showcase',
                        !configDraft.sections.videoDeals
                      )
                    }
                    className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                      configDraft.sections.videoDeals !== false
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-[#074d1b] dark:text-[#facc15]'
                        : 'border-red-200 bg-red-50 text-red-700'
                    }`}
                  >
                    {configDraft.sections.videoDeals !== false ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Section Visible</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Section Hidden</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDealMediaSourceMode('upload');
                      setEditingDealMedia({
                        title: '',
                        subtitle: '',
                        mediaType: 'image',
                        mediaUrl: '',
                        posterUrl: '',
                        isVisible: true,
                      });
                    }}
                    className="px-4 py-2 rounded-xl bg-[#074d1b] hover:bg-[#053b14] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Video / Image</span>
                  </button>
                </div>
              </div>

              {/* Add / Edit Video or Image Form */}
              {editingDealMedia && (
                <form
                  onSubmit={handleSaveDealMedia}
                  className="p-4 sm:p-5 rounded-2xl bg-[#f7fbf6] dark:bg-[#0f1f16] border-2 border-[#074d1b]/30 dark:border-emerald-700/60 space-y-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-emerald-200/70 dark:border-emerald-800">
                    <h4 className="font-display font-bold text-sm text-[#054223] dark:text-white">
                      {editingDealMedia.id ? 'Edit Video / Image' : 'Add New Video or Image'}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setEditingDealMedia(null)}
                      className="text-gray-500 hover:text-gray-800 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Step 1: Media Format (Video vs Image) & Step 2: Upload vs Add Link */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold mb-1.5">1. Choose Format *</label>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { value: 'image', label: 'Image', icon: <ImageIcon className="w-3.5 h-3.5" /> },
                            { value: 'video', label: 'Video', icon: <Film className="w-3.5 h-3.5" /> },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              setEditingDealMedia({
                                ...editingDealMedia,
                                mediaType: opt.value,
                              })
                            }
                            className={`px-3 py-2.5 rounded-xl border font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                              (editingDealMedia.mediaType || 'image') === opt.value
                                ? 'bg-[#074d1b] text-white border-[#074d1b] shadow-xs'
                                : 'bg-white dark:bg-[#0c1811] text-gray-700 dark:text-gray-200 border-gray-200 dark:border-emerald-800'
                            }`}
                          >
                            {opt.icon}
                            <span>{opt.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold mb-1.5">2. Upload or Add Link *</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setDealMediaSourceMode('upload')}
                          className={`px-3 py-2.5 rounded-xl border font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            dealMediaSourceMode === 'upload'
                              ? 'bg-[#074d1b] text-white border-[#074d1b] shadow-xs'
                              : 'bg-white dark:bg-[#0c1811] text-gray-700 dark:text-gray-200 border-gray-200 dark:border-emerald-800'
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDealMediaSourceMode('link')}
                          className={`px-3 py-2.5 rounded-xl border font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            dealMediaSourceMode === 'link'
                              ? 'bg-[#074d1b] text-white border-[#074d1b] shadow-xs'
                              : 'bg-white dark:bg-[#0c1811] text-gray-700 dark:text-gray-200 border-gray-200 dark:border-emerald-800'
                          }`}
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Add Link</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Active Mode Panel: Upload OR Add Link */}
                  {dealMediaSourceMode === 'upload' ? (
                    <div className="space-y-3">
                      <label className="w-full px-4 py-4 rounded-xl border-2 border-dashed border-[#074d1b]/50 dark:border-emerald-600 bg-white dark:bg-[#0c1811] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 font-bold text-[#074d1b] dark:text-[#facc15] flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors">
                        <Upload className="w-5 h-5" />
                        <span>
                          {uploadingDealMedia === 'media'
                            ? 'Uploading file...'
                            : (editingDealMedia.mediaType || 'image') === 'video'
                              ? 'Click to Upload Video from Device (MP4 / WebM / MOV)'
                              : 'Click to Upload Image from Device (JPG / PNG / WEBP)'}
                        </span>
                        <span className="text-[11px] font-normal text-gray-500 dark:text-emerald-300/70">
                          {editingDealMedia.mediaUrl && /^(https?:\/\/|\/|data:|blob:)/i.test(editingDealMedia.mediaUrl)
                            ? 'File uploaded and ready! Click again to replace.'
                            : 'Select a file directly from your phone or computer'}
                        </span>
                        <input
                          type="file"
                          accept={
                            (editingDealMedia.mediaType || 'image') === 'video'
                              ? 'video/mp4,video/webm,video/quicktime,video/*'
                              : 'image/*'
                          }
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadDealMediaFile(f, 'media');
                            e.currentTarget.value = '';
                          }}
                        />
                      </label>

                      {editingDealMedia.mediaUrl && /^(https?:\/\/|\/|data:|blob:)/i.test(editingDealMedia.mediaUrl) && (
                        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-[#0c1811] p-2.5 flex items-center gap-3">
                          {(editingDealMedia.mediaType || 'image') === 'video' ? (
                            <video
                              src={editingDealMedia.mediaUrl}
                              controls
                              playsInline
                              className="w-28 h-16 rounded-lg object-cover bg-black shrink-0"
                            />
                          ) : (
                            <img
                              src={editingDealMedia.mediaUrl}
                              alt="Uploaded preview"
                              className="w-28 h-16 rounded-lg object-cover bg-gray-100 shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-emerald-700 dark:text-emerald-300">
                              Uploaded &amp; Ready
                            </p>
                            <p className="text-[11px] text-gray-500 truncate">
                              {editingDealMedia.mediaUrl}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label className="block font-bold mb-1">
                        Paste {(editingDealMedia.mediaType || 'image') === 'video' ? 'Video' : 'Image'} Link *{' '}
                        <span className="font-normal text-gray-500">
                          {(editingDealMedia.mediaType || 'image') === 'video'
                            ? '(YouTube, Vimeo, or direct MP4 URL)'
                            : '(Direct https:// image URL)'}
                        </span>
                      </label>
                      <input
                        value={editingDealMedia.mediaUrl || ''}
                        onChange={(e) =>
                          setEditingDealMedia({ ...editingDealMedia, mediaUrl: e.target.value })
                        }
                        placeholder={
                          (editingDealMedia.mediaType || 'image') === 'video'
                            ? 'https://youtube.com/watch?v=... or https://example.com/video.mp4'
                            : 'https://example.com/photo.jpg'
                        }
                        className="w-full px-3 py-2.5 border rounded-lg bg-white dark:bg-[#0c1811] dark:border-emerald-800"
                      />
                    </div>
                  )}

                  {/* Title + Short Caption */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold mb-1">Title *</label>
                      <input
                        value={editingDealMedia.title || ''}
                        onChange={(e) =>
                          setEditingDealMedia({ ...editingDealMedia, title: e.target.value })
                        }
                        placeholder="e.g., Pure Herbs Preparation Process"
                        className="w-full px-3 py-2 border rounded-lg bg-white dark:bg-[#0c1811] dark:border-emerald-800"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Short Caption (Optional)</label>
                      <input
                        value={editingDealMedia.subtitle || ''}
                        onChange={(e) =>
                          setEditingDealMedia({ ...editingDealMedia, subtitle: e.target.value })
                        }
                        placeholder="e.g., Inside our Lahore herbal dispensary"
                        className="w-full px-3 py-2 border rounded-lg bg-white dark:bg-[#0c1811] dark:border-emerald-800"
                      />
                    </div>
                  </div>

                  {/* Optional Poster Thumbnail ONLY when mediaType === 'video' */}
                  {(editingDealMedia.mediaType || 'image') === 'video' && (
                    <div>
                      <label className="block font-bold mb-1">Video Cover Thumbnail (Optional)</label>
                      <div className="flex gap-2">
                        <input
                          value={editingDealMedia.posterUrl || ''}
                          onChange={(e) =>
                            setEditingDealMedia({ ...editingDealMedia, posterUrl: e.target.value })
                          }
                          placeholder="/src/assets/images/hero_herbs_clean_1798270209169.jpg"
                          className="flex-1 px-3 py-2 border rounded-lg bg-white dark:bg-[#0c1811] dark:border-emerald-800"
                        />
                        <label className="px-3 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0c1811] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingDealMedia === 'poster' ? '...' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleUploadDealMediaFile(f, 'poster');
                              e.currentTarget.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingDealMedia(null)}
                      className="px-4 py-2 rounded-lg border border-gray-300 dark:border-emerald-800 font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingSections || uploadingDealMedia !== null}
                      className="px-5 py-2 rounded-lg bg-[#074d1b] hover:bg-[#053b14] text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingSections ? 'Saving...' : 'Save Live'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Existing Videos & Images Grid */}
              {(configDraft.dealMediaItems || DEFAULT_DEAL_MEDIA_ITEMS).length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-gray-300 dark:border-emerald-800 text-xs text-gray-500">
                  No videos or images yet. Click &ldquo;Add Video / Image&rdquo; to upload your first one.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(configDraft.dealMediaItems || DEFAULT_DEAL_MEDIA_ITEMS).map((item) => {
                    const effectiveUrl = /^(https?:\/\/|\/|data:|blob:)/i.test((item.mediaUrl || '').trim())
                      ? item.mediaUrl.trim()
                      : /^(https?:\/\/|\/|data:|blob:)/i.test((item.posterUrl || '').trim())
                        ? (item.posterUrl || '').trim()
                        : '';
                    const isYouTube = /youtube\.com|youtu\.be|vimeo\.com/i.test(effectiveUrl);
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border overflow-hidden flex flex-col justify-between text-xs ${
                          item.isVisible !== false
                            ? 'border-emerald-200 dark:border-emerald-800 bg-[#f9fcf8] dark:bg-[#0f1f16]'
                            : 'border-gray-200 dark:border-emerald-950 bg-gray-50 dark:bg-[#0b1510] opacity-75'
                        }`}
                      >
                        <div>
                          <div className="relative aspect-video bg-black overflow-hidden">
                            {item.mediaType === 'video' && !isYouTube ? (
                              <video
                                src={effectiveUrl}
                                poster={item.posterUrl || undefined}
                                controls
                                playsInline
                                preload="metadata"
                                className="w-full h-full object-cover"
                              />
                            ) : item.mediaType === 'video' && isYouTube ? (
                              <div className="w-full h-full flex flex-col items-center justify-center bg-[#062e18] text-white gap-1 p-3 text-center">
                                <Play className="w-8 h-8 text-[#facc15]" />
                                <span className="font-bold text-[11px]">External Video Link</span>
                                <span className="text-[10px] text-emerald-200 truncate max-w-full">
                                  {effectiveUrl}
                                </span>
                              </div>
                            ) : (
                              <img
                                src={effectiveUrl}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            )}
                            <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold uppercase">
                              {item.mediaType}
                            </span>
                          </div>

                          <div className="p-3 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="font-display font-extrabold text-sm text-gray-900 dark:text-white line-clamp-1">
                                {item.title}
                              </h4>
                              <span
                                className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  item.isVisible !== false
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {item.isVisible !== false ? 'Live' : 'Hidden'}
                              </span>
                            </div>
                            {item.subtitle && (
                              <p className="text-[11px] text-gray-600 dark:text-gray-300 line-clamp-2">
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="p-3 pt-2 border-t border-gray-200/70 dark:border-emerald-900 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={savingSections}
                              onClick={() => handleToggleDealMedia(item.id)}
                              className="px-2.5 py-1 rounded-lg border border-gray-300 dark:border-emerald-800 font-bold hover:bg-gray-100 dark:hover:bg-emerald-950 cursor-pointer"
                            >
                              {item.isVisible !== false ? 'Hide' : 'Show'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const resolvedEditUrl = /^(https?:\/\/|\/|data:|blob:)/i.test((item.mediaUrl || '').trim())
                                  ? item.mediaUrl.trim()
                                  : /^(https?:\/\/|\/|data:|blob:)/i.test((item.posterUrl || '').trim())
                                    ? (item.posterUrl || '').trim()
                                    : '';
                                setDealMediaSourceMode(/^https?:\/\//i.test(resolvedEditUrl) ? 'link' : 'upload');
                                setEditingDealMedia({ ...item, mediaUrl: resolvedEditUrl });
                              }}
                              className="px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-800 text-[#074d1b] dark:text-[#facc15] font-bold inline-flex items-center gap-1 hover:bg-emerald-50 dark:hover:bg-emerald-950 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                          </div>
                          <button
                            type="button"
                            disabled={savingSections}
                            onClick={() => handleDeleteDealMedia(item.id, item.title)}
                            className="px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 10: HOMEPAGE & STORE SETTINGS */}
        {activeTab === 'homepage' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-emerald-900">
                <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15]">
                  Store &amp; Delivery Policies
                </h3>
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  disabled={savingConfig}
                  className="px-4 py-2 rounded-lg bg-[#074d1b] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingConfig ? 'Saving...' : 'Save Settings'}</span>
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold mb-1">Free Delivery Threshold (PKR)</label>
                  <input
                    type="number"
                    value={configDraft.freeDeliveryThreshold}
                    onChange={(e) => setConfigDraft({ ...configDraft, freeDeliveryThreshold: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Standard Courier Fee (PKR)</label>
                  <input
                    type="number"
                    value={configDraft.standardShippingFee}
                    onChange={(e) => setConfigDraft({ ...configDraft, standardShippingFee: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Support WhatsApp Number</label>
                  <input
                    value={configDraft.whatsappNumber ?? '+92 309 7668510'}
                    onChange={(e) => setConfigDraft({ ...configDraft, whatsappNumber: e.target.value })}
                    placeholder="03097668510"
                    className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-xs">Announcement Banner Text</label>
                <input
                  value={configDraft.announcementText}
                  onChange={(e) => setConfigDraft({ ...configDraft, announcementText: e.target.value })}
                  className="w-full px-3 py-2 text-xs border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-xs text-[#054223] dark:text-emerald-200">
                    Scrolling Top Marquee Text (White Strip)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-700 dark:text-gray-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={configDraft.topMarqueeEnabled !== false}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, topMarqueeEnabled: e.target.checked })
                      }
                      className="rounded text-[#074d1b]"
                    />
                    <span>Show Scrolling Strip</span>
                  </label>
                </div>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    value={
                      configDraft.topMarqueeText ??
                      'Free Delivery on orders over Rs. 2,000 across Pakistan | 100% Pure Unani Herbal Care'
                    }
                    maxLength={240}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, topMarqueeText: e.target.value })
                    }
                    placeholder="e.g. Free Delivery on orders over Rs. 2,000 across Pakistan"
                    className="flex-1 px-3 py-2 text-xs border rounded-lg bg-white dark:bg-[#0c1811] dark:border-emerald-800"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setConfigDraft({
                        ...configDraft,
                        topMarqueeText:
                          'Free Delivery on orders over Rs. 2,000 across Pakistan | 100% Pure Unani Herbal Care',
                        topMarqueeEnabled: true,
                      })
                    }
                    className="px-3 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#102017] text-[11px] font-bold text-[#074d1b] dark:text-emerald-300 hover:bg-emerald-50 cursor-pointer shrink-0"
                  >
                    Reset Default
                  </button>
                </div>
                <p className="text-[11px] text-gray-600 dark:text-gray-400">
                  Preview:{' '}
                  <span className="font-extrabold uppercase tracking-wide text-[#054223] dark:text-emerald-300">
                    {(configDraft.topMarqueeText ??
                      "🎉 CONGRATULATIONS! WE'RE NOW OFFERING FREE DELIVERY 🚚").trim() || '(Hidden)'}
                  </span>{' '}
                  — Click <strong>Save Settings</strong> to apply live on the storefront.
                </p>
              </div>

              <div className="pt-2 border-t border-gray-100 dark:border-emerald-900/70">
                <label className="block font-bold mb-1.5 text-xs">Flash Sale Countdown Timer End</label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="datetime-local"
                    value={
                      configDraft.flashSaleEndsAt && !Number.isNaN(new Date(configDraft.flashSaleEndsAt).getTime())
                        ? new Date(
                            new Date(configDraft.flashSaleEndsAt).getTime() -
                              new Date().getTimezoneOffset() * 60000
                          )
                            .toISOString()
                            .slice(0, 16)
                        : ''
                    }
                    onChange={(e) => {
                      if (!e.target.value) return;
                      const iso = new Date(e.target.value).toISOString();
                      setConfigDraft({ ...configDraft, flashSaleEndsAt: iso });
                    }}
                    className="px-3 py-2 text-xs border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                  />
                  {[
                    { label: '+24 Hours', hours: 24 },
                    { label: '+36 Hours', hours: 36 },
                    { label: '+72 Hours', hours: 72 },
                    { label: '+7 Days', hours: 168 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setConfigDraft({
                          ...configDraft,
                          flashSaleEndsAt: new Date(
                            Date.now() + preset.hours * 3600 * 1000
                          ).toISOString(),
                        })
                      }
                      className="px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/60 text-[#074d1b] dark:text-[#facc15] text-[11px] font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/70 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-gray-500 dark:text-emerald-300/70 mt-1">
                  Click &ldquo;Save Settings&rdquo; above after picking a preset or custom date/time.
                </p>
              </div>
            </div>

            {/* Editable Hakeem Practitioner Profile */}
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-base text-[#054223] dark:text-white">
                    Hakeem Practitioner Profile
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Update real practitioner details and upload a portrait photo. Empty fields display clear placeholders.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  disabled={savingConfig}
                  className="px-4 py-2 rounded-lg bg-[#074d1b] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingConfig ? 'Saving...' : 'Save Profile'}</span>
                </button>
              </div>

              <div className="grid md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-3 space-y-2.5">
                  <div className="aspect-[4/5] w-full max-w-[180px] rounded-2xl border border-[#dcb555]/75 bg-[#FAF8F2] dark:bg-[#0c1811] overflow-hidden flex items-center justify-center">
                    {configDraft.hakeemProfile?.photoUrl ? (
                      <img
                        src={configDraft.hakeemProfile.photoUrl}
                        alt="Hakeem Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] font-bold text-[#8f6d19] dark:text-[#dcb555] text-center px-3">
                        Add Hakeem Photo (4:5)
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3 py-1.5 rounded-lg bg-[#054223] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#074d1b]">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingHakeemPhoto ? 'Uploading...' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleHakeemPhotoUpload}
                        disabled={uploadingHakeemPhoto}
                        className="hidden"
                      />
                    </label>
                    {configDraft.hakeemProfile?.photoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfigDraft((prev) => ({
                            ...prev,
                            hakeemProfile: { ...(prev.hakeemProfile || {}), photoUrl: '' },
                          }))
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-red-50"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="md:col-span-9 grid sm:grid-cols-2 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block font-bold mb-1">Photo URL (optional paste or upload)</label>
                    <input
                      value={configDraft.hakeemProfile?.photoUrl || ''}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({
                          ...prev,
                          hakeemProfile: { ...(prev.hakeemProfile || {}), photoUrl: e.target.value },
                        }))
                      }
                      placeholder="https://..."
                      className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Practitioner Name</label>
                    <input
                      value={configDraft.hakeemProfile?.name || ''}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({
                          ...prev,
                          hakeemProfile: { ...(prev.hakeemProfile || {}), name: e.target.value },
                        }))
                      }
                      placeholder="Enter real name"
                      className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Qualifications</label>
                    <input
                      value={configDraft.hakeemProfile?.qualifications || ''}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({
                          ...prev,
                          hakeemProfile: { ...(prev.hakeemProfile || {}), qualifications: e.target.value },
                        }))
                      }
                      placeholder="e.g. Verified Unani degree"
                      className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Registration Number</label>
                    <input
                      value={configDraft.hakeemProfile?.registrationNumber || ''}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({
                          ...prev,
                          hakeemProfile: { ...(prev.hakeemProfile || {}), registrationNumber: e.target.value },
                        }))
                      }
                      placeholder="Enter verified reg. no."
                      className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Experience</label>
                    <input
                      value={configDraft.hakeemProfile?.experience || ''}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({
                          ...prev,
                          hakeemProfile: { ...(prev.hakeemProfile || {}), experience: e.target.value },
                        }))
                      }
                      placeholder="e.g. 12 Years"
                      className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Specialization</label>
                    <input
                      value={configDraft.hakeemProfile?.specialization || ''}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({
                          ...prev,
                          hakeemProfile: { ...(prev.hakeemProfile || {}), specialization: e.target.value },
                        }))
                      }
                      placeholder="e.g. Digestive & Joint Care"
                      className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Languages</label>
                    <input
                      value={configDraft.hakeemProfile?.languages || ''}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({
                          ...prev,
                          hakeemProfile: { ...(prev.hakeemProfile || {}), languages: e.target.value },
                        }))
                      }
                      placeholder="e.g. Urdu, English, Punjabi"
                      className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold mb-1">Short Bio (2 lines)</label>
                    <textarea
                      rows={2}
                      value={configDraft.hakeemProfile?.bio || ''}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({
                          ...prev,
                          hakeemProfile: { ...(prev.hakeemProfile || {}), bio: e.target.value },
                        }))
                      }
                      placeholder="Brief overview of practitioner focus and patient consultation approach..."
                      className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Clinic Address</label>
                    <input
                      value={configDraft.hakeemProfile?.clinicAddress || ''}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({
                          ...prev,
                          hakeemProfile: { ...(prev.hakeemProfile || {}), clinicAddress: e.target.value },
                        }))
                      }
                      placeholder="Street, City, Pakistan"
                      className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Consultation Timings</label>
                    <input
                      value={configDraft.hakeemProfile?.clinicTimings || ''}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({
                          ...prev,
                          hakeemProfile: { ...(prev.hakeemProfile || {}), clinicTimings: e.target.value },
                        }))
                      }
                      placeholder="e.g. Mon–Sat, 10 AM – 6 PM"
                      className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Consultation Contact / WhatsApp</label>
                    <input
                      value={configDraft.hakeemProfile?.contactPhone ?? (configDraft.whatsappNumber || '+92 309 7668510')}
                      onChange={(e) =>
                        setConfigDraft((prev) => ({
                          ...prev,
                          hakeemProfile: { ...(prev.hakeemProfile || {}), contactPhone: e.target.value },
                        }))
                      }
                      placeholder="+92 309 7668510"
                      className="w-full px-3 py-2 border rounded-lg dark:bg-[#0c1811] dark:border-emerald-800"
                    />
                  </div>
                  <div className="flex items-end pb-1.5">
                    <label className="inline-flex items-center gap-2 font-bold text-[#054223] dark:text-[#f2df9e] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(configDraft.hakeemProfile?.showVerifiedBadge)}
                        onChange={(e) =>
                          setConfigDraft((prev) => ({
                            ...prev,
                            hakeemProfile: { ...(prev.hakeemProfile || {}), showVerifiedBadge: e.target.checked },
                          }))
                        }
                        className="rounded text-[#074d1b]"
                      />
                      <span>Show &ldquo;Verified&rdquo; Badge</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Section Toggles */}
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-5 space-y-4">
              <h3 className="font-display font-bold text-sm text-[#054223] dark:text-white">
                Homepage Sections Display Control
              </h3>
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                {SECTION_LABELS.map((sec) => (
                  <label
                    key={sec.key}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-gray-100 dark:border-emerald-900 hover:bg-gray-50 dark:hover:bg-emerald-950/30 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(configDraft.sections[sec.key])}
                      onChange={(e) =>
                        setConfigDraft({
                          ...configDraft,
                          sections: {
                            ...configDraft.sections,
                            [sec.key]: e.target.checked,
                          },
                        })
                      }
                      className="rounded text-[#074d1b]"
                    />
                    <span className="font-medium text-gray-800 dark:text-gray-200">{sec.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB: AFFILIATE PRODUCTS */}
        {activeTab === 'affiliate' && (
          <AdminAffiliateSection
            affiliateProducts={affiliateProducts}
            currency={configDraft.currency}
            authToken={authToken}
            onOpenPublicAffiliatePage={onOpenPublicAffiliatePage}
            onSyncAffiliateProducts={async (nextList, deletedIds) => {
              onUpdateAffiliateProducts?.(nextList);
              const activeOnly = nextList.filter((item) => item.isActive !== false);
              const existingDeleted = Array.isArray(configDraft.deletedAffiliateIds)
                ? configDraft.deletedAffiliateIds
                : [];
              const mergedDeleted =
                Array.isArray(deletedIds) && deletedIds.length > 0
                  ? Array.from(new Set([...existingDeleted, ...deletedIds]))
                  : existingDeleted;
              await persistSectionConfig(
                {
                  ...configDraft,
                  affiliateProducts: activeOnly,
                  ...(mergedDeleted.length > 0 ? { deletedAffiliateIds: mergedDeleted } : {}),
                },
                deletedIds && deletedIds.length > 0
                  ? 'Affiliate product deleted and synced across all pages!'
                  : 'Affiliate products synced across Home Page & Affiliate Products page!'
              );
            }}
            onNotify={onNotify}
          />
        )}

        {/* TAB: WOOCOMMERCE */}
        {activeTab === 'woocommerce' && (
          <AdminWooCommerceSection
            authToken={authToken}
            orders={adminOrders}
            onNotify={onNotify}
            onRefreshAdminData={() => void loadAdminData()}
          />
        )}

        {/* TAB: APP UPDATES & PUSH NOTIFICATIONS */}
        {activeTab === 'updates' && (
          <AdminUpdatesSection
            authToken={authToken}
            onNotify={onNotify}
            onOpenPublicUpdates={onOpenPublicUpdates}
          />
        )}

      </div>
    </main>
  );
}
