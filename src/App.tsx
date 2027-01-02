import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  Search,
  ShoppingCart,
  MessageCircle,
  Truck,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Star,
  Leaf,
  Wallet,
  Headphones,
  Sparkles,
  Check,
  X,
  Sun,
  Moon,
  LayoutDashboard,
  User,
  Bell,
  Heart,
  BadgeCheck,
  Banknote,
  ShieldCheck,
  Mic,
  LogIn,
  UserCheck,
} from 'lucide-react';
import {
  ALL_PRODUCTS,
  BEST_SELLING_TOP,
  BUNDLE_DEALS,
  BUY_AGAIN_PRODUCTS,
  CUSTOM_BASKETS,
  CUSTOMER_REVIEWS_SEED,
  DEFAULT_DEAL_MEDIA_ITEMS,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_STORE_CONFIG,
  FLASH_OFFER_PRODUCTS,
  HEALTH_CATEGORIES,
  HERO_SLIDES,
  ProductReview,
  SUPER_DEALS,
  StoreConfig,
  CustomHomepageSection,
  UPCOMING_FORMULATIONS,
  BasketDeal,
  Product,
  AffiliateProduct,
  DEFAULT_AFFILIATE_PRODUCTS,
  formatStorePrice,
} from './data/products';
import { StoreLanguage, getTranslations } from './i18n/translations';
import { CategoryIcon, ScallopedDiscountBadge } from './components/CategoryIcons';
import { CategoryLogoSplash } from './components/CategoryLogoSplash';
import { DealMediaShowcase } from './components/DealMediaShowcase';
import { CategoryPage } from './components/CategoryPage';
import { OnlinePaymentDraft, OnlinePaymentPage } from './components/OnlinePaymentPage';
import { CreditCardPaymentModal } from './components/CreditCardPaymentModal';
import { SitePages, SitePageId, BlogArticle, INITIAL_BLOG_ARTICLES } from './components/SitePages';
import { AuthPortalPage } from './components/AuthPortalPage';
import { AdminDashboardPage } from './components/AdminDashboardPage';
import { CustomerDashboardPage } from './components/CustomerDashboardPage';
import { StoreProductCard } from './components/StoreProductCard';
import {
  FlashSaleCountdownBar,
  ProductShowcaseSection,
  AiRecommendedSection,
  TopBrandsSection,
  CustomerReviewsSection,
  SocialShowcaseSection,
} from './components/StorefrontSections';
import {
  AffiliateProductsHomeSection,
  AffiliateStorePage,
} from './components/AffiliateProducts';
import {
  ConcernsQuickStrip,
  HakeemProfileSection,
  HowOrderingWorksSection,
  HomeArticlesSection,
  HomeFaqSection,
} from './components/TrustAndGuideSections';
import {
  ProductDetailPage,
  SearchResultsPage,
  rankSearchProducts,
} from './components/SearchAndProductPage';
import {
  BookRemedyModal,
  CartDrawer,
  CartItem,
  CustomizeBasketModal,
  OnlineOrderContext,
  OnlineOrderModal,
  PlacedOrder,
  ProductQuickViewModal,
  UtilityModal,
  UtilityModalType,
} from './components/StoreModals';
import { CartPage } from './components/CartPage';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import {
  AmbientBotanicalBackdrop,
  AnimatedImageReveal,
  EASE_PREMIUM,
  EASE_ZOOM_OUT,
  GlobalSweepLine,
  MaskedTextReveal,
  PageLoadCurtain,
  ScrollRevealSection,
  StaggerGrid,
  StaggerItem,
  ZOOM_FORWARD_DURATION,
} from './components/MotionPrimitives';
import { LineworkHeroTitle } from './components/LineworkHeroTitle';
import {
  AnimorioToastNotice,
  FlightRequest,
  FlightSourceRect,
  FlyingProductLayer,
  RollingBadgeCount,
  ToastNoticeState,
  useRollingPrice,
} from './components/FlyingProductOverlay';
import {
  CoinWalletState,
  ConfettiBurstOverlay,
  DailyRewardCoinsModal,
  GoldCoinEmblem,
  getLocalDateKey,
  playCoinCollectChime,
} from './components/DailyRewardCoinsModal';
import { VoiceAIHologramModal } from './components/VoiceAIHologramModal';
import { SendAnimatedButton } from './components/SendAnimatedButton';
import {
  SearchHologramGreeting,
  playCategoryOpenChime,
  speakCategoryOpeningVoice,
  speakHologramGreeting,
} from './components/SearchHologramGreeting';
import { SearchScanGlobeOverlay } from './components/SearchScanGlobeOverlay';
import {
  HangingLampTrigger,
  PullChainLampModal,
} from './components/PullChainLampModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { UpdateAvailableModal } from './components/UpdateAvailableModal';
import { UpdatesPage } from './components/UpdatesPage';
import { usePWAUpdate } from './hooks/usePWAUpdate';
import {
  getActivePushSubscription,
  subscribeUserToPush,
  unsubscribeUserFromPush,
} from './lib/pushClient';
import { MobileQRSection } from './components/MobileQRSection';
import {
  OrderLiveAlertBanner,
  OrderNotificationDropdown,
  OrderNotificationItem,
  playOrderNotificationChime,
  triggerBrowserOrderNotification,
} from './components/OrderNotifications';
import { supabase } from './lib/supabase';
import {
  WcCartCoupon,
  WcCartState,
  WcCartTotals,
  WcShippingRate,
  addWcCartItem,
  applyWcCoupon,
  createWcOrder,
  ensureWcCartSession,
  fetchMyWcOrders,
  fetchWcStoreCategories,
  fetchWcStoreProducts,
  formatPaymentMethodLabel,
  removeWcCartItem,
  removeWcCoupon,
  selectWcShippingRate,
  updateWcCartItem,
} from './lib/woocommerceStoreApi';
import {
  wcCustomerLogout,
  wcCustomerMe,
  type WcCustomerProfile,
} from './lib/woocommerceAuth';
import {
  CategoryRecord,
  fetchSupabaseProducts,
  fetchSupabaseSettings,
  fetchReviews,
  createSupabaseOrder,
  fetchUserOrders,
  fetchUserCart,
  syncUserCart,
  toggleWishlistItem,
  subscribeToOrders,
  subscribeToProducts,
  fetchSupabaseCategories,
  subscribeToCategories,
  subscribeToSettings,
  subscribeToReviews,
  fetchSupabaseBlogs,
  saveSupabaseBlog,
  deleteSupabaseBlog,
  subscribeToBlogs,
  submitContactMessage,
  inferCategoryIconType,
} from './lib/supabaseService';
import {
  DEFAULT_CLEAN_MARQUEE_UR,
  mergeAffiliateProductLists,
  sanitizeMarqueeText,
  sanitizePublicReviews,
} from './lib/storefrontSanitize';

const VALID_SITE_PAGES: SitePageId[] = [
  'remedies',
  'deals',
  'videos',
  'baskets',
  'consult',
  'blog',
  'track',
  'about',
  'contact',
  'faq',
  'delivery',
  'returns',
  'privacy',
  'terms',
  'login',
  'signup',
  'affiliate-store',
  'affiliate-products',
];

const LEGACY_AFFILIATE_PLACEHOLDER_IDS = new Set([
  'aff-partner-1',
  'aff-partner-2',
  'aff-partner-3',
  'aff-partner-4',
  'aff-partner-5',
]);

export default function App() {
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [affiliateInitialCountry, setAffiliateInitialCountry] = useState<string>('All');
  const [affiliateInitialCategory, setAffiliateInitialCategory] = useState<string>('All');
  const [affiliateProducts, setAffiliateProducts] = useState<AffiliateProduct[]>(() => {
    try {
      const saved = localStorage.getItem('karar_matab_store_config_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StoreConfig>;
        if (Array.isArray(parsed.affiliateProducts)) {
          const cleaned = parsed.affiliateProducts.filter(
            (item) => !LEGACY_AFFILIATE_PLACEHOLDER_IDS.has(String(item?.id || ''))
          );
          if (cleaned.length > 0) return cleaned;
        }
      }
    } catch {}
    return DEFAULT_AFFILIATE_PRODUCTS;
  });
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(() => {
    try {
      const saved = localStorage.getItem('karar_matab_store_config_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StoreConfig>;
        const cleanedAff = Array.isArray(parsed.affiliateProducts)
          ? parsed.affiliateProducts.filter(
              (item) => !LEGACY_AFFILIATE_PLACEHOLDER_IDS.has(String(item?.id || ''))
            )
          : [];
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
          affiliateProducts: cleanedAff.length > 0 ? cleanedAff : DEFAULT_AFFILIATE_PRODUCTS,
        };
      }
    } catch {}
    return DEFAULT_STORE_CONFIG;
  });
  const [liveCategories, setLiveCategories] = useState<CategoryRecord[]>(HEALTH_CATEGORIES);
  const [reviews, setReviews] = useState<ProductReview[]>(CUSTOMER_REVIEWS_SEED);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('karar_matab_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [language, setLanguage] = useState<StoreLanguage>(() => {
    try {
      return localStorage.getItem('karar_matab_lang') === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  const [heroIndex, setHeroIndex] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const [heroInitialDelayMs, setHeroInitialDelayMs] = useState(1650);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [isSearchHologramOpen, setIsSearchHologramOpen] = useState(false);
  const [isSearchScanOpen, setIsSearchScanOpen] = useState(false);
  const [searchScanLabel, setSearchScanLabel] = useState('');
  const searchScanTimerRef = useRef<number | null>(null);
  const searchWrapperRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [hoveredCategoryIdx, setHoveredCategoryIdx] = useState<number | null>(null);
  const [spotlightCategoryIdx, setSpotlightCategoryIdx] = useState<number>(0);
  const [activeCategoryPage, setActiveCategoryPage] = useState<string | null>(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#category/')) {
      const slug = hash.replace('#category/', '');
      const found = liveCategories.find((c) => c.id === slug);
      return found ? found.name : null;
    }
    return null;
  });
  const [activeSitePage, setActiveSitePage] = useState<SitePageId | null>(() => {
    const hash = window.location.hash;
    const path = window.location.pathname;
    if (hash === '#login' || path === '/login' || path.endsWith('/login')) return 'login';
    if (hash === '#signup' || path === '/signup' || path.endsWith('/signup')) return 'signup';
    if (
      hash === '#affiliate-store' ||
      hash === '#page/affiliate-store' ||
      path === '/affiliate-store' ||
      path.endsWith('/affiliate-store') ||
      hash === '#affiliate-products' ||
      hash === '#page/affiliate-products' ||
      path === '/affiliate-products' ||
      path.endsWith('/affiliate-products')
    ) {
      return 'affiliate-store';
    }
    if (hash.startsWith('#page/')) {
      const id = hash.replace('#page/', '') as SitePageId;
      return VALID_SITE_PAGES.includes(id) ? id : null;
    }
    return null;
  });
  const [preselectedTrackOrderId, setPreselectedTrackOrderId] = useState<string | null>(null);
  const [activeAdminPage, setActiveAdminPage] = useState<boolean>(() => {
    const hash = window.location.hash;
    const path = window.location.pathname;
    return (
      hash === '#page/admin' ||
      hash === '#page/adman' ||
      hash === '#admin' ||
      hash === '#adman' ||
      path === '/admin' ||
      path === '/adman' ||
      path.endsWith('/admin') ||
      path.endsWith('/adman')
    );
  });
  const [activeCustomerPage, setActiveCustomerPage] = useState<boolean>(
    () => window.location.hash === '#page/customer'
  );
  const [activeUpdatesPage, setActiveUpdatesPage] = useState<boolean>(() => {
    const hash = window.location.hash;
    const path = window.location.pathname;
    return (
      hash === '#updates' ||
      hash === '#page/updates' ||
      path === '/updates' ||
      path.endsWith('/updates')
    );
  });
  const [isPushSubscribed, setIsPushSubscribed] = useState<boolean>(false);
  const pwaUpdate = usePWAUpdate();
  const [activeProductPage, setActiveProductPage] = useState<Product | null>(null);
  const [activeSearchPageQuery, setActiveSearchPageQuery] = useState<string | null>(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#search/')) {
      const q = decodeURIComponent(hash.replace('#search/', ''));
      return q.trim() ? q : null;
    }
    return null;
  });
  const [activeNav, setActiveNav] = useState<string>('Custom Baskets');

  // Cart & Orders persisted in localStorage
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('karar_matab_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [orders, setOrders] = useState<PlacedOrder[]>(() => {
    try {
      const saved = localStorage.getItem('karar_matab_orders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [savedProducts, setSavedProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('karar_matab_saved');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    BUY_AGAIN_PRODUCTS.map((p) => p.id)
  );
  const [notifiedIds, setNotifiedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('karar_matab_notified_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [notifyPromptId, setNotifyPromptId] = useState<string | null>(null);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifySubmitting, setNotifySubmitting] = useState(false);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [wcCustomerProfile, setWcCustomerProfile] = useState<WcCustomerProfile | null>(null);
  const authTokenRef = useRef<string | null>(null);
  authTokenRef.current = authToken;
  const wcCustomerProfileRef = useRef<WcCustomerProfile | null>(null);
  wcCustomerProfileRef.current = wcCustomerProfile;
  const isAdminSession = Boolean(
    authToken && user?.email?.toLowerCase() === 'mushahidrafiqe744@gmail.com'
  );
  const wcStoreActiveRef = useRef<boolean>(false);
  const wcCheckoutInFlightRef = useRef<boolean>(false);
  const [wcActive, setWcActive] = useState<boolean>(false);
  const [wcCartTotals, setWcCartTotals] = useState<WcCartTotals | null>(null);
  const [wcPaymentMethods, setWcPaymentMethods] = useState<string[]>([]);
  const [wcShippingRates, setWcShippingRates] = useState<WcShippingRate[]>([]);
  const [wcAppliedCoupons, setWcAppliedCoupons] = useState<WcCartCoupon[]>([]);
  const [wcOrdersNote, setWcOrdersNote] = useState<string | null>(null);

  const applyWcCartState = useCallback((next: WcCartState) => {
    setCart(next.items);
    setWcCartTotals(next.totals);
    setWcPaymentMethods(next.paymentMethods);
    setWcShippingRates(next.shippingRates);
    setWcAppliedCoupons(next.coupons);
  }, []);

  const [blogs, setBlogs] = useState<BlogArticle[]>(() => {
    try {
      const saved = localStorage.getItem('karar_matab_blogs_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_BLOG_ARTICLES;
  });

  useEffect(() => {
    try {
      localStorage.setItem('karar_matab_blogs_v1', JSON.stringify(blogs));
    } catch {}
  }, [blogs]);

  const handleSaveBlog = async (
    blogInput: BlogArticle,
    isEditing: boolean
  ): Promise<{ ok: boolean; error?: string; warning?: string; blog?: BlogArticle }> => {
    const token = authTokenRef.current;
    if (!token) {
      return { ok: false, error: 'Admin sign-in is required to save blog posts.' };
    }

    const endpoint = isEditing
      ? `/api/blogs/${encodeURIComponent(blogInput.id)}`
      : '/api/blogs';
    const method = isEditing ? 'PUT' : 'POST';

    let savedBlog: BlogArticle | null = null;
    let serverError: string | undefined;
    try {
      const apiRes = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(blogInput),
      });
      const json = (await apiRes.json().catch(() => ({}))) as {
        blog?: BlogArticle;
        error?: string;
      };
      if (!apiRes.ok || !json.blog) {
        serverError = json.error || `Server rejected request (${apiRes.status}).`;
      } else {
        savedBlog = json.blog;
      }
    } catch (err) {
      serverError = err instanceof Error ? err.message : 'Network error saving blog post.';
    }

    if (!savedBlog) {
      return { ok: false, error: serverError || 'Failed to save blog post.' };
    }

    // Best-effort sync to Supabase if configured
    let warning: string | undefined;
    if (supabase) {
      const supaRes = await saveSupabaseBlog(savedBlog);
      if (!supaRes.ok && supaRes.error) {
        warning = `Saved to server database · Supabase note: ${supaRes.error}`;
      } else if (supaRes.error) {
        warning = supaRes.error;
      }
    }

    await refreshBlogs();
    showToast(
      savedBlog.status === 'draft'
        ? `Draft saved: "${savedBlog.title}"`
        : savedBlog.status === 'scheduled'
        ? `Scheduled post saved: "${savedBlog.title}"`
        : `Blog Published: "${savedBlog.title}"`
    );
    return { ok: true, blog: savedBlog, warning };
  };

  const handleAddBlog = async (newBlog: Omit<BlogArticle, 'id'>) => {
    const item: BlogArticle = {
      ...newBlog,
      id: 'blog-' + Date.now(),
      status: newBlog.status || 'published',
    };
    await handleSaveBlog(item, false);
  };

  const handleDeleteBlog = async (id: string): Promise<{ ok: boolean; error?: string }> => {
    const token = authTokenRef.current;
    if (!token) {
      return { ok: false, error: 'Admin sign-in is required to delete blog posts.' };
    }

    try {
      const apiRes = await fetch(`/api/blogs/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!apiRes.ok) {
        const json = (await apiRes.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: json.error || `Delete failed (${apiRes.status}).` };
      }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Network error deleting post.',
      };
    }

    if (supabase) {
      await deleteSupabaseBlog(id).catch(() => null);
    }
    setBlogs((prev) => prev.filter((b) => b.id !== id));
    showToast('Blog Article Deleted.');
    return { ok: true };
  };

  // Newsletter, Toast & Animorio Flying Product State
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterDone, setNewsletterDone] = useState(false);
  const [toastNotice, setToastNotice] = useState<ToastNoticeState | null>(null);
  const [flights, setFlights] = useState<FlightRequest[]>([]);
  const [cartLandPulse, setCartLandPulse] = useState(0);
  const [favLandPulse, setFavLandPulse] = useState(0);
  const [isFavPeekOpen, setIsFavPeekOpen] = useState(false);
  const cartBtnRef = useRef<HTMLButtonElement | null>(null);
  const favBtnRef = useRef<HTMLDivElement | null>(null);
  const favPeekAutoCloseRef = useRef<number | null>(null);

  // Real-time Order Notifications State
  const [orderNotifications, setOrderNotifications] = useState<OrderNotificationItem[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [activeLiveAlert, setActiveLiveAlert] = useState<OrderNotificationItem | null>(null);
  const [browserNotifPerm, setBrowserNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const notifBellWrapperRef = useRef<HTMLDivElement | null>(null);
  const seenOrderEventKeysRef = useRef<Set<string>>(new Set());
  const liveAlertTimerRef = useRef<number | null>(null);

  // Modals & Drawers
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeCartPage, setActiveCartPage] = useState<boolean>(() => {
    const hash = window.location.hash;
    const path = window.location.pathname;
    return hash === '#cart' || hash === '#page/cart' || path === '/cart' || path.endsWith('/cart');
  });
  const [lastAddedCartItemName, setLastAddedCartItemName] = useState<string | null>(null);
  const [syncedPromoCode, setSyncedPromoCode] = useState<string | null>(null);
  const [openToCheckoutSignal, setOpenToCheckoutSignal] = useState(0);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [customizeBasket, setCustomizeBasket] = useState<BasketDeal | null>(null);
  const [isRemedyModalOpen, setIsRemedyModalOpen] = useState(false);
  const [utilityModal, setUtilityModal] = useState<UtilityModalType>(null);
  const [onlineModalContext, setOnlineModalContext] = useState<OnlineOrderContext | null>(null);
  const [activePaymentPage, setActivePaymentPage] = useState<boolean>(
    () => window.location.hash === '#payment'
  );
  const [paymentDraft, setPaymentDraft] = useState<OnlinePaymentDraft | null>(null);
  const [isCreditCardModalOpen, setIsCreditCardModalOpen] = useState(false);
  const [creditCardModalSource, setCreditCardModalSource] = useState<string>('100% Pure & Natural');
  const [isLampModalOpen, setIsLampModalOpen] = useState(false);
  const [categorySplashTarget, setCategorySplashTarget] = useState<CategoryRecord | null>(null);
  const categorySplashTimerRef = useRef<number | null>(null);
  const categorySwitchTimerRef = useRef<number | null>(null);
  const categoryVoiceHandleRef = useRef<{ cancel: () => void } | null>(null);
  const pendingSplashActionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (categorySplashTimerRef.current) window.clearTimeout(categorySplashTimerRef.current);
      if (categorySwitchTimerRef.current) window.clearTimeout(categorySwitchTimerRef.current);
      categoryVoiceHandleRef.current?.cancel();
    };
  }, []);

  const t = getTranslations(language);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('karar_matab_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('karar_matab_lang', language);
    } catch {
      // ignore storage errors
    }
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem('karar_matab_store_config_v1', JSON.stringify(storeConfig));
    } catch {
      // ignore storage errors
    }
  }, [storeConfig]);

  const [isHeaderVoiceAIModalOpen, setIsHeaderVoiceAIModalOpen] = useState(false);

  // Karar Coins & Daily Reward State (synced with SQLite /api/coins + localStorage)
  const activeCoinWalletKey = user?.email ? user.email.trim().toLowerCase() : 'owner';
  const activeCoinOwnerName = user?.name || 'Store Owner';

  const [coinWallet, setCoinWallet] = useState<CoinWalletState>(() => {
    try {
      const saved = localStorage.getItem('karar_matab_coin_wallet_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CoinWalletState>;
        const today = getLocalDateKey();
        const claimedToday = parsed.lastClaimedDate === today;
        return {
          walletKey: parsed.walletKey || 'owner',
          ownerName: parsed.ownerName || 'Store Owner',
          coins: Number(parsed.coins) || 0,
          streakDay: Number(parsed.streakDay) || 0,
          lastClaimedDate: parsed.lastClaimedDate || '',
          claimedToday,
          nextStreakDay: claimedToday ? Math.max(1, Number(parsed.streakDay) || 1) : 1,
          nextRewardAmount: 10,
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        };
      }
    } catch {}
    return {
      walletKey: 'owner',
      ownerName: 'Store Owner',
      coins: 0,
      streakDay: 0,
      lastClaimedDate: '',
      claimedToday: false,
      nextStreakDay: 1,
      nextRewardAmount: 10,
      transactions: [],
    };
  });
  const [ownerCoins, setOwnerCoins] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('karar_matab_owner_coins_v1');
      return saved ? Number(saved) || 0 : 0;
    } catch {
      return 0;
    }
  });
  const [ownerClaimedToday, setOwnerClaimedToday] = useState(false);
  const [ownerStreakDay, setOwnerStreakDay] = useState(1);
  const [isDailyRewardOpen, setIsDailyRewardOpen] = useState(false);
  const [confettiTriggerKey, setConfettiTriggerKey] = useState(0);
  const [coinGainPop, setCoinGainPop] = useState<{ id: number; amount: number } | null>(null);
  const [coinPulseCount, setCoinPulseCount] = useState(0);
  const lastAuthPromptedEmailRef = useRef<string | null>(null);
  const loginRewardTimerRef = useRef<number | null>(null);
  const animatedHeaderCoins = useRollingPrice(coinWallet.coins, 680);

  const refreshCoinWallet = useCallback(
    async (overrideUser?: { email?: string; name?: string } | null) => {
      try {
        const walletKey = overrideUser?.email?.trim().toLowerCase() || activeCoinWalletKey;
        const ownerName = overrideUser?.name?.trim() || activeCoinOwnerName;
        const params = new URLSearchParams({
          walletKey,
          ownerName,
          localDate: getLocalDateKey(),
        });
        const res = await fetch(`/api/coins?${params.toString()}`, { cache: 'no-store' });
        if (!res.ok) return null;
        const data = (await res.json()) as {
          wallet?: CoinWalletState;
          ownerWallet?: { coins: number; claimedToday: boolean; streakDay: number };
        };
        if (data.wallet) {
          setCoinWallet(data.wallet);
          try {
            localStorage.setItem('karar_matab_coin_wallet_v1', JSON.stringify(data.wallet));
          } catch {}
        }
        if (data.ownerWallet) {
          const nextOwnerCoins = Number(data.ownerWallet.coins || 0);
          setOwnerCoins(nextOwnerCoins);
          setOwnerClaimedToday(Boolean(data.ownerWallet.claimedToday));
          setOwnerStreakDay(Math.max(1, Number(data.ownerWallet.streakDay || 1)));
          try {
            localStorage.setItem('karar_matab_owner_coins_v1', String(nextOwnerCoins));
          } catch {}
        }
        return data.wallet || null;
      } catch {
        return null;
      }
    },
    [activeCoinWalletKey, activeCoinOwnerName]
  );

  const triggerDailyRewardOnAuth = useCallback(
    (loggedUser: { name: string; email: string }) => {
      const normalizedEmail = (loggedUser.email || '').trim().toLowerCase();
      if (!normalizedEmail || lastAuthPromptedEmailRef.current === normalizedEmail) return;
      lastAuthPromptedEmailRef.current = normalizedEmail;
      if (loginRewardTimerRef.current) {
        window.clearTimeout(loginRewardTimerRef.current);
      }
      void refreshCoinWallet(loggedUser).then(() => {
        loginRewardTimerRef.current = window.setTimeout(() => {
          setIsDailyRewardOpen(true);
        }, 450);
      });
    },
    [refreshCoinWallet]
  );

  const triggerDailyRewardOnAuthRef = useRef(triggerDailyRewardOnAuth);
  triggerDailyRewardOnAuthRef.current = triggerDailyRewardOnAuth;

  useEffect(() => {
    void refreshCoinWallet();
  }, [refreshCoinWallet]);

  useEffect(() => {
    return () => {
      if (loginRewardTimerRef.current) {
        window.clearTimeout(loginRewardTimerRef.current);
      }
    };
  }, []);

  const handleClaimDailyReward = useCallback(async () => {
    const today = getLocalDateKey();
    try {
      const res = await fetch('/api/coins/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          walletKey: activeCoinWalletKey,
          ownerName: activeCoinOwnerName,
          localDate: today,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        claimed?: boolean;
        alreadyClaimed?: boolean;
        awardedCoins?: number;
        streakDay?: number;
        wallet?: CoinWalletState;
        ownerWallet?: { coins: number; claimedToday: boolean; streakDay: number };
      };
      if (data.wallet) {
        setCoinWallet(data.wallet);
        try {
          localStorage.setItem('karar_matab_coin_wallet_v1', JSON.stringify(data.wallet));
        } catch {}
      }
      if (data.ownerWallet) {
        const nextOwnerCoins = Number(data.ownerWallet.coins || 0);
        setOwnerCoins(nextOwnerCoins);
        setOwnerClaimedToday(Boolean(data.ownerWallet.claimedToday));
        setOwnerStreakDay(Math.max(1, Number(data.ownerWallet.streakDay || 1)));
        try {
          localStorage.setItem('karar_matab_owner_coins_v1', String(nextOwnerCoins));
        } catch {}
      }
      if (res.ok && data.claimed) {
        return {
          awardedCoins: Number(data.awardedCoins || 10),
          streakDay: Number(data.streakDay || 1),
        };
      }
      if (data.alreadyClaimed) {
        return {
          awardedCoins: 0,
          streakDay: Number(data.wallet?.streakDay || 1),
        };
      }
    } catch {
      // Offline / static fallback persistence in localStorage
    }

    const awarded = coinWallet.nextRewardAmount || 10;
    const nextStreak = coinWallet.nextStreakDay || 1;
    const nextWallet: CoinWalletState = {
      ...coinWallet,
      walletKey: activeCoinWalletKey,
      ownerName: activeCoinOwnerName,
      coins: coinWallet.coins + awarded,
      streakDay: nextStreak,
      lastClaimedDate: today,
      claimedToday: true,
      nextStreakDay: nextStreak,
      transactions: [
        {
          id: `coin-local-${Date.now()}`,
          amount: awarded,
          reason: `Daily Reward (Day ${nextStreak})`,
          streakDay: nextStreak,
          createdAt: new Date().toISOString(),
        },
        ...coinWallet.transactions,
      ].slice(0, 15),
    };
    setCoinWallet(nextWallet);
    const nextOwnerCoins = ownerCoins + awarded;
    setOwnerCoins(nextOwnerCoins);
    setOwnerClaimedToday(true);
    setOwnerStreakDay(nextStreak);
    try {
      localStorage.setItem('karar_matab_coin_wallet_v1', JSON.stringify(nextWallet));
      localStorage.setItem('karar_matab_owner_coins_v1', String(nextOwnerCoins));
    } catch {}
    return { awardedCoins: awarded, streakDay: nextStreak };
  }, [activeCoinOwnerName, activeCoinWalletKey, coinWallet, ownerCoins]);

  const handleDailyRewardCelebration = useCallback((awardedCoins: number) => {
    setConfettiTriggerKey((k) => k + 1);
    setCoinPulseCount((c) => c + 1);
    setCoinGainPop({ id: Date.now(), amount: awardedCoins });
    window.setTimeout(() => setCoinGainPop(null), 1900);
  }, []);

  useEffect(() => {
    if (!isSearchExpanded) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
        setIsSearchExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isSearchExpanded]);

  const refreshCatalog = useCallback(async () => {
    const mergeWithDemoCatalog = (liveList: Product[]): Product[] => {
      const liveIds = new Set(liveList.map((p) => p.id.toLowerCase()));
      const liveKeys = new Set(
        liveList.map((p) => (p.slug || p.name).trim().toLowerCase())
      );
      const demoExtras = ALL_PRODUCTS.filter(
        (p) =>
          !liveIds.has(p.id.toLowerCase()) &&
          !liveKeys.has((p.slug || p.name).trim().toLowerCase())
      );
      return [...liveList, ...demoExtras];
    };

    try {
      // 1. Primary source of truth: WooCommerce Store API via secure proxy (/api/wc-store/*)
      const wcRes = await fetchWcStoreProducts(100);
      if (wcRes.ok) {
        wcStoreActiveRef.current = true;
        setWcActive(true);
        const mergedProducts = mergeWithDemoCatalog(wcRes.products);
        setCatalog(mergedProducts);
        // Hydrate live product deep links (e.g. #product/wc-13) once catalog arrives
        const hash = window.location.hash;
        if (hash.startsWith('#product/')) {
          const targetId = decodeURIComponent(hash.replace('#product/', ''));
          const matched = mergedProducts.find((p) => p.id === targetId) || null;
          setActiveProductPage(matched);
        }
        // Hydrate live WooCommerce cart session (totals, shipping rates, enabled gateways)
        const cartSession = await ensureWcCartSession();
        if (cartSession.ok && cartSession.cart) {
          applyWcCartState(cartSession.cart);
        }
        return;
      }

      // If WooCommerce IS configured but returned a transient/upstream error, do not silently replace with dummy data
      if (!wcRes.notConfigured) {
        wcStoreActiveRef.current = true;
        setWcActive(true);
        if (wcRes.error) {
          showToast(`WooCommerce sync issue: ${wcRes.error}`);
        }
        return;
      }

      wcStoreActiveRef.current = false;
      setWcActive(false);

      // 2. Fallback: Supabase products merged with demo catalog
      const supaProducts = await fetchSupabaseProducts();
      if (supaProducts && supaProducts.length > 0) {
        setCatalog(mergeWithDemoCatalog(supaProducts));
        return;
      }

      // 3. Final fallback: Express /api/products?realOnly=1 merged with demo catalog
      const res = await fetch('/api/products?realOnly=1');
      if (res.ok) {
        const data = (await res.json()) as { products?: Product[] };
        if (Array.isArray(data.products)) {
          setCatalog(mergeWithDemoCatalog(data.products));
          return;
        }
      }
      setCatalog(ALL_PRODUCTS);
    } catch {
      if (!wcStoreActiveRef.current) {
        setWcActive(false);
        setCatalog((prev) => (prev.length > 0 ? prev : ALL_PRODUCTS));
      }
    }
  }, [applyWcCartState]);

  const refreshWcCustomerOrders = useCallback(
    async (tokenOverride?: string | null) => {
      const token = tokenOverride ?? authTokenRef.current;
      if (!token && !wcCustomerProfileRef.current) return;
      const wcRes = await fetchMyWcOrders(token);
      if (wcRes.ok) {
        setOrders(wcRes.orders);
        setWcOrdersNote(null);
      } else if (wcRes.restNotConfigured) {
        setWcOrdersNote(
          'Showing orders saved in this browser. Add WOOCOMMERCE_CONSUMER_KEY & SECRET on the server for full WooCommerce order sync across devices.'
        );
      } else if (wcRes.error) {
        setWcOrdersNote(wcRes.error);
      }
    },
    []
  );

  const refreshCategories = useCallback(async () => {
    const decodeCatName = (s: string) =>
      String(s || '')
        .replace(/&amp;/gi, '&')
        .replace(/&#0?39;|&#8216;|&#8217;|&#x2018;|&#x2019;|&apos;|&rsquo;|&lsquo;/gi, "'")
        .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/gi, '"')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&#(\d+);/g, (_m, dec) => {
          const code = Number(dec);
          return Number.isFinite(code) && code > 0 && code < 65535 ? String.fromCharCode(code) : '';
        })
        .replace(/\s+/g, ' ')
        .trim();

    const normCat = (s: string) =>
      decodeCatName(s)
        .toLowerCase()
        .replace(/[\u2018\u2019']/g, "'")
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();

    const baseIds = new Set(HEALTH_CATEGORIES.map((c) => c.id.toLowerCase()));
    const baseNames = new Set(HEALTH_CATEGORIES.map((c) => normCat(c.name)));

    const mergeUniqueCategories = (incoming: CategoryRecord[]) => {
      const seenIds = new Set(baseIds);
      const seenNames = new Set(baseNames);
      const extras: CategoryRecord[] = [];
      for (const rawCat of incoming) {
        const cleanName = decodeCatName(rawCat.name || '');
        const nameKey = normCat(cleanName);
        const idKey = String(rawCat.id || '').trim().toLowerCase();
        const slugKey = String(rawCat.slug || '').trim().toLowerCase();
        if (!nameKey || nameKey === 'uncategorized' || slugKey === 'uncategorized') continue;
        if (seenNames.has(nameKey)) continue;
        if ((idKey && seenIds.has(idKey)) || (slugKey && seenIds.has(slugKey))) continue;
        seenNames.add(nameKey);
        if (idKey) seenIds.add(idKey);
        if (slugKey) seenIds.add(slugKey);
        extras.push({
          ...rawCat,
          name: cleanName,
          description: rawCat.description ? decodeCatName(rawCat.description) : rawCat.description,
        });
      }
      return [...HEALTH_CATEGORIES, ...extras];
    };

    try {
      const wcCats = await fetchWcStoreCategories();
      if (wcCats.ok) {
        setLiveCategories(mergeUniqueCategories(wcCats.categories));
        return;
      }
      if (!wcCats.notConfigured) return;
      const cats = await fetchSupabaseCategories();
      if (cats && cats.length > 0) {
        setLiveCategories(mergeUniqueCategories(cats));
      }
    } catch {
      // Keep current categories
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const [supaCfg, apiCfg] = await Promise.all([
        fetchSupabaseSettings(),
        fetch('/api/settings', { cache: 'no-store' })
          .then(async (res) => {
            if (!res.ok) return null;
            const data = (await res.json()) as { settings?: StoreConfig; config?: StoreConfig };
            return data?.settings || data?.config || null;
          })
          .catch(() => null),
      ]);

      let chosen: StoreConfig | null = null;
      if (supaCfg && apiCfg) {
        const supaTime = supaCfg.updatedAt ? new Date(supaCfg.updatedAt).getTime() : 0;
        const apiTime = apiCfg.updatedAt ? new Date(apiCfg.updatedAt).getTime() : 0;
        chosen = apiTime > supaTime ? apiCfg : supaCfg;
      } else {
        chosen = supaCfg || apiCfg;
      }

      if (chosen) {
        const c = chosen;
        setStoreConfig((prev) => ({
          ...DEFAULT_STORE_CONFIG,
          ...c,
          topMarqueeText: sanitizeMarqueeText(
            c.topMarqueeText,
            c.freeDeliveryThreshold || DEFAULT_STORE_CONFIG.freeDeliveryThreshold
          ),
          announcementText: sanitizeMarqueeText(
            c.announcementText,
            c.freeDeliveryThreshold || DEFAULT_STORE_CONFIG.freeDeliveryThreshold
          ),
          sections: {
            ...DEFAULT_HOMEPAGE_SECTIONS,
            ...(c.sections || {}),
          },
          customSections: Array.isArray(c.customSections)
            ? c.customSections
            : prev.customSections || [],
          dealMediaItems: Array.isArray(c.dealMediaItems)
            ? c.dealMediaItems
            : prev.dealMediaItems || DEFAULT_DEAL_MEDIA_ITEMS,
          affiliateProducts:
            Array.isArray(c.affiliateProducts) && c.affiliateProducts.length > 0
              ? mergeAffiliateProductLists(
                  c.affiliateProducts,
                  prev.affiliateProducts && prev.affiliateProducts.length > 0
                    ? prev.affiliateProducts
                    : DEFAULT_AFFILIATE_PRODUCTS,
                  Array.isArray((c as StoreConfig & { deletedAffiliateIds?: string[] }).deletedAffiliateIds)
                    ? (c as StoreConfig & { deletedAffiliateIds?: string[] }).deletedAffiliateIds
                    : undefined
                )
              : prev.affiliateProducts && prev.affiliateProducts.length > 0
              ? prev.affiliateProducts
              : DEFAULT_AFFILIATE_PRODUCTS,
        }));
      }
    } catch {
      // Keep current store config
    }
  }, []);

  const refreshAffiliateProducts = useCallback(async () => {
    let apiList: AffiliateProduct[] | null = null;
    let supaList: AffiliateProduct[] | null = null;
    let deletedIds: string[] = [];

    const [apiRes, supaCfg] = await Promise.all([
      fetch('/api/affiliate-products?includeInactive=1', { cache: 'no-store' })
        .then(async (res) => {
          if (!res.ok) return null;
          const data = (await res.json()) as {
            ok?: boolean;
            affiliateProducts?: AffiliateProduct[];
            deletedAffiliateIds?: string[];
          };
          return data;
        })
        .catch(() => null),
      fetchSupabaseSettings().catch(() => null),
    ]);

    if (apiRes && Array.isArray(apiRes.affiliateProducts)) {
      apiList = apiRes.affiliateProducts;
      if (Array.isArray(apiRes.deletedAffiliateIds)) {
        deletedIds.push(...apiRes.deletedAffiliateIds);
      }
    }
    if (supaCfg && Array.isArray(supaCfg.affiliateProducts)) {
      supaList = supaCfg.affiliateProducts;
      if (Array.isArray(supaCfg.deletedAffiliateIds)) {
        deletedIds.push(...supaCfg.deletedAffiliateIds);
      }
    }
    const uniqueDeletedIds = Array.from(new Set(deletedIds));

    const combinedPrimary = mergeAffiliateProductLists(
      supaList || [],
      apiList || [],
      uniqueDeletedIds
    );
    const finalMerged =
      combinedPrimary.length > 0 || uniqueDeletedIds.length > 0
        ? mergeAffiliateProductLists(combinedPrimary, DEFAULT_AFFILIATE_PRODUCTS, uniqueDeletedIds)
        : DEFAULT_AFFILIATE_PRODUCTS;

    if (apiList !== null || supaList !== null) {
      setAffiliateProducts(finalMerged);
      setStoreConfig((prev) => ({
        ...prev,
        affiliateProducts: finalMerged,
        ...(uniqueDeletedIds.length > 0 ? { deletedAffiliateIds: uniqueDeletedIds } : {}),
      }));
    }
  }, []);

  const refreshReviews = useCallback(async () => {
    try {
      const revs = await fetchReviews();
      const safe = sanitizePublicReviews(revs || []);
      if (safe.length > 0) {
        setReviews(safe);
      }
    } catch {
      // Keep current reviews
    }
  }, []);

  const refreshBlogs = useCallback(async () => {
    try {
      const res = await fetch('/api/blogs', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { blogs?: BlogArticle[] };
        if (Array.isArray(data.blogs)) {
          setBlogs(data.blogs);
          return;
        }
      }
      const supaBlogs = await fetchSupabaseBlogs(false);
      if (supaBlogs) {
        setBlogs(supaBlogs);
      }
    } catch {
      // Keep last known blogs on transient network error
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
    refreshSettings();
    refreshAffiliateProducts();
    refreshReviews();
    refreshCategories();
    refreshBlogs();
  }, [
    refreshCatalog,
    refreshSettings,
    refreshAffiliateProducts,
    refreshReviews,
    refreshCategories,
    refreshBlogs,
  ]);

  // Keep shared visitors synced across devices when returning to tab or via lightweight poll
  useEffect(() => {
    const syncSharedStore = () => {
      if (document.visibilityState !== 'visible') return;
      refreshSettings();
      refreshCatalog();
      refreshAffiliateProducts();
      refreshCategories();
      refreshReviews();
      refreshBlogs();
    };
    window.addEventListener('focus', syncSharedStore);
    document.addEventListener('visibilitychange', syncSharedStore);
    const intervalId = window.setInterval(() => {
      if (!activeAdminPage && document.visibilityState === 'visible') {
        refreshSettings();
        refreshCatalog();
        refreshAffiliateProducts();
        refreshReviews();
        refreshBlogs();
      }
    }, 15000);
    return () => {
      window.removeEventListener('focus', syncSharedStore);
      document.removeEventListener('visibilitychange', syncSharedStore);
      window.clearInterval(intervalId);
    };
  }, [
    activeAdminPage,
    refreshSettings,
    refreshCatalog,
    refreshAffiliateProducts,
    refreshCategories,
    refreshReviews,
    refreshBlogs,
  ]);

  const requestBrowserNotifications = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserNotifPerm('unsupported');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setBrowserNotifPerm(perm);
      if (perm === 'granted') {
        playOrderNotificationChime();
        setToastNotice({
          id: `${Date.now()}-perm`,
          title: 'Real-time desktop & phone order alerts enabled!',
        });
      }
    } catch {
      // ignore permission prompt errors
    }
  }, []);

  const pushRealtimeOrderNotification = useCallback(
    (incomingOrder: PlacedOrder, type: 'created' | 'updated') => {
      if (!incomingOrder || !incomingOrder.orderId) return;

      setOrders((prev) => {
        if (prev.some((o) => o.orderId === incomingOrder.orderId)) {
          return prev.map((o) => (o.orderId === incomingOrder.orderId ? incomingOrder : o));
        }
        return [incomingOrder, ...prev];
      });

      const eventKey = `${incomingOrder.orderId}:${type === 'created' ? 'created' : incomingOrder.status}`;
      if (seenOrderEventKeysRef.current.has(eventKey)) {
        return;
      }
      seenOrderEventKeysRef.current.add(eventKey);

      const notifItem: OrderNotificationItem = {
        id: `${eventKey}-${Date.now()}`,
        orderId: incomingOrder.orderId,
        type,
        customerName: incomingOrder.customerName || 'Customer',
        city: incomingOrder.city || 'Pakistan',
        total: Number(incomingOrder.total) || 0,
        paymentMethod: incomingOrder.paymentMethod || 'Cash on Delivery',
        status: incomingOrder.status || 'Confirmed',
        itemCount: Array.isArray(incomingOrder.items)
          ? incomingOrder.items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0)
          : 1,
        createdAt: incomingOrder.createdAt || new Date().toISOString(),
        read: false,
      };

      setOrderNotifications((prev) => [notifItem, ...prev].slice(0, 30));
      setActiveLiveAlert(notifItem);
      if (liveAlertTimerRef.current) {
        window.clearTimeout(liveAlertTimerRef.current);
      }
      liveAlertTimerRef.current = window.setTimeout(() => {
        setActiveLiveAlert(null);
      }, 8000);

      playOrderNotificationChime();
      triggerBrowserOrderNotification(notifItem);
    },
    []
  );

  useEffect(() => {
    if (!isNotifOpen) return;
    const handleOutsideNotif = (e: MouseEvent) => {
      if (notifBellWrapperRef.current && !notifBellWrapperRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideNotif);
    return () => document.removeEventListener('mousedown', handleOutsideNotif);
  }, [isNotifOpen]);

  // Real-time Server-Sent Events (SSE) stream for instant order notifications
  useEffect(() => {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
    const es = new EventSource('/api/events/orders');
    const handleOrderStream = (type: 'created' | 'updated') => (ev: MessageEvent) => {
      try {
        const parsed = JSON.parse(ev.data) as { order?: PlacedOrder };
        if (parsed?.order && parsed.order.orderId) {
          pushRealtimeOrderNotification(parsed.order, type);
        }
      } catch {
        // ignore malformed SSE payload
      }
    };
    const onCreated = handleOrderStream('created');
    const onUpdated = handleOrderStream('updated');
    const onProductChanged = () => {
      void refreshCatalog();
    };
    const onReviewChanged = () => {
      void refreshReviews();
    };
    const onAffiliateChanged = (ev: MessageEvent) => {
      try {
        const parsed = JSON.parse(ev.data) as { affiliateProducts?: AffiliateProduct[] };
        if (Array.isArray(parsed?.affiliateProducts) && parsed.affiliateProducts.length > 0) {
          setAffiliateProducts((prev) =>
            mergeAffiliateProductLists(parsed.affiliateProducts!, prev)
          );
          return;
        }
      } catch {
        // fallback to refresh fetch
      }
      void refreshAffiliateProducts();
    };
    const onAffiliateClick = (ev: MessageEvent) => {
      try {
        const parsed = JSON.parse(ev.data) as {
          productId?: string;
          clickCount?: number;
          lastClickedAt?: string;
        };
        if (parsed?.productId) {
          setAffiliateProducts((prev) =>
            prev.map((item) =>
              item.id === parsed.productId
                ? {
                    ...item,
                    clickCount:
                      typeof parsed.clickCount === 'number'
                        ? parsed.clickCount
                        : (item.clickCount || 0) + 1,
                    lastClickedAt: parsed.lastClickedAt || new Date().toISOString(),
                  }
                : item
            )
          );
        }
      } catch {
        // ignore malformed SSE payload
      }
    };
    es.addEventListener('order:created', onCreated as EventListener);
    es.addEventListener('order:updated', onUpdated as EventListener);
    es.addEventListener('product:updated', onProductChanged as EventListener);
    es.addEventListener('product:deleted', onProductChanged as EventListener);
    es.addEventListener('review:created', onReviewChanged as EventListener);
    es.addEventListener('affiliate:updated', onAffiliateChanged as EventListener);
    es.addEventListener('affiliate:click', onAffiliateClick as EventListener);
    return () => {
      es.removeEventListener('order:created', onCreated as EventListener);
      es.removeEventListener('order:updated', onUpdated as EventListener);
      es.removeEventListener('product:updated', onProductChanged as EventListener);
      es.removeEventListener('product:deleted', onProductChanged as EventListener);
      es.removeEventListener('review:created', onReviewChanged as EventListener);
      es.removeEventListener('affiliate:updated', onAffiliateChanged as EventListener);
      es.removeEventListener('affiliate:click', onAffiliateClick as EventListener);
      es.close();
    };
  }, [pushRealtimeOrderNotification, refreshCatalog, refreshReviews, refreshAffiliateProducts]);

  // Real-time Supabase subscriptions for orders, products, categories, settings, reviews, and blogs
  useEffect(() => {
    const unsubOrders = subscribeToOrders((newOrder, eventType) => {
      pushRealtimeOrderNotification(newOrder, eventType === 'INSERT' ? 'created' : 'updated');
    });

    const unsubProducts = subscribeToProducts(() => {
      refreshCatalog();
    });

    const unsubCats = subscribeToCategories(() => {
      refreshCategories();
    });

    const unsubSettings = subscribeToSettings(() => {
      refreshSettings();
    });

    const unsubReviews = subscribeToReviews(() => {
      refreshReviews();
    });

    const unsubBlogs = subscribeToBlogs(() => {
      refreshBlogs();
    });

    return () => {
      unsubOrders();
      unsubProducts();
      unsubCats();
      unsubSettings();
      unsubReviews();
      unsubBlogs();
    };
  }, [pushRealtimeOrderNotification, refreshCatalog, refreshCategories, refreshSettings, refreshReviews, refreshBlogs]);

  // Listen to Supabase Auth state changes
  useEffect(() => {
    if (!supabase) return;
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const meta = session.user.user_metadata || {};
        const email = session.user.email || '';
        const name = meta.full_name || email.split('@')[0] || 'Member';
        const loggedUser = { name, email };
        setUser(loggedUser);
        setAuthToken(session.access_token);
        if (event === 'SIGNED_IN') {
          triggerDailyRewardOnAuthRef.current(loggedUser);
        }

        // Fetch customer's orders: prefer WooCommerce when active, fallback to Supabase
        if (wcStoreActiveRef.current) {
          void refreshWcCustomerOrders(session.access_token);
        } else {
          const userOrders = await fetchUserOrders(session.user.id);
          if (userOrders.length > 0) {
            setOrders(userOrders);
          }
          // Only hydrate Supabase saved cart when WooCommerce cart is not primary
          const remoteCart = await fetchUserCart(session.user.id);
          if (remoteCart.length > 0) {
            setCart(remoteCart);
          }
        }
      } else if (event === 'SIGNED_OUT') {
        if (wcCustomerProfileRef.current) return;
        if (loginRewardTimerRef.current) {
          window.clearTimeout(loginRewardTimerRef.current);
          loginRewardTimerRef.current = null;
        }
        lastAuthPromptedEmailRef.current = null;
        setIsDailyRewardOpen(false);
        setUser(null);
        setAuthToken(null);
        setWcCustomerProfile(null);
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('karar_matab_cart', JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
    // Sync cart to Supabase cart_items when user is authenticated
    if (supabase) {
      supabase.auth.getUser().then(({ data }) => {
        if (data.user?.id) {
          syncUserCart(data.user.id, cart).catch(() => {});
        }
      });
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('karar_matab_orders', JSON.stringify(orders));
    } catch {
      // ignore storage errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem('karar_matab_saved', JSON.stringify(savedProducts));
    } catch {
      // ignore storage errors
    }
  }, [savedProducts]);

  useEffect(() => {
    let active = true;
    wcCustomerMe()
      .then((res) => {
        if (!active) return;
        if (res.ok && res.customer) {
          wcCustomerProfileRef.current = res.customer;
          setWcCustomerProfile(res.customer);
          setUser({ name: res.customer.name, email: res.customer.email });
          void refreshWcCustomerOrders(null);
        }
      })
      .catch(() => {
        // ignore transient network check errors on initial boot
      });
    return () => {
      active = false;
    };
  }, [refreshWcCustomerOrders]);

  useEffect(() => {
    if (!authToken) return;
    fetch('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { user?: { name: string; email: string } };
        if (data.user) {
          setUser(data.user);
        }
      })
      .catch(() => {
        // ignore transient network check errors
      });
  }, [authToken]);

  useEffect(() => {
    const t = window.setTimeout(() => setHeroInitialDelayMs(0), 2100);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (isHeroPaused) return;
    const timer = window.setInterval(() => {
      setHeroInitialDelayMs(0);
      setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [isHeroPaused]);

  const showToast = useCallback(
    (
      msg: string,
      extra?: {
        subtitle?: string;
        image?: string;
        actionLabel?: string;
        onAction?: () => void;
      }
    ) => {
      setToastNotice({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: msg,
        subtitle: extra?.subtitle,
        image: extra?.image,
        actionLabel: extra?.actionLabel,
        onAction: extra?.onAction,
      });
    },
    []
  );

  const handleAuthenticatedUser = useCallback(
    (
      loggedUser: { name: string; email: string },
      token?: string | null,
      toastMsg?: string,
      wcProfile?: WcCustomerProfile
    ) => {
      if (token !== undefined) {
        authTokenRef.current = token;
        setAuthToken(token);
      }
      if (wcProfile) {
        wcCustomerProfileRef.current = wcProfile;
        setWcCustomerProfile(wcProfile);
      } else if (token) {
        wcCustomerProfileRef.current = null;
        setWcCustomerProfile(null);
      }
      setUser(loggedUser);
      if (toastMsg) {
        showToast(toastMsg);
      }
      if (wcProfile) {
        void refreshWcCustomerOrders(null);
      }
      triggerDailyRewardOnAuth(loggedUser);
    },
    [refreshWcCustomerOrders, showToast, triggerDailyRewardOnAuth]
  );

  const resetAuthenticatedUserState = useCallback(() => {
    if (loginRewardTimerRef.current) {
      window.clearTimeout(loginRewardTimerRef.current);
      loginRewardTimerRef.current = null;
    }
    lastAuthPromptedEmailRef.current = null;
    authTokenRef.current = null;
    wcCustomerProfileRef.current = null;
    setIsDailyRewardOpen(false);
    setAuthToken(null);
    setUser(null);
    setWcCustomerProfile(null);
  }, []);

  const handleCustomerLogout = useCallback(
    async (allDevices?: boolean) => {
      const revokeAll = allDevices === true;
      const token = authTokenRef.current;
      const hadWcSession = Boolean(wcCustomerProfileRef.current);
      if (hadWcSession) {
        await wcCustomerLogout({ allDevices: revokeAll });
      }
      if (token) {
        try {
          await fetch('/api/auth/logout', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
          });
        } catch {
          // ignore logout request errors
        }
      }
      if (supabase) {
        try {
          await supabase.auth.signOut();
        } catch {
          // ignore supabase signout errors
        }
      }
      resetAuthenticatedUserState();
      showToast(
        revokeAll
          ? 'You have been signed out on all devices.'
          : 'You have signed out safely.'
      );
    },
    [resetAuthenticatedUserState, showToast]
  );

  const launchProductFlight = useCallback(
    (product: Product, target: 'cart' | 'fav', sourceRect?: FlightSourceRect) => {
      if (!sourceRect) {
        if (target === 'cart') setCartLandPulse((n) => n + 1);
        else setFavLandPulse((n) => n + 1);
        return;
      }
      setFlights((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          image: product.image,
          name: product.name,
          target,
          sourceRect,
        },
      ]);
    },
    []
  );

  const handleFlightLanded = useCallback((flight: FlightRequest) => {
    setFlights((prev) => prev.filter((f) => f.id !== flight.id));
    if (flight.target === 'cart') {
      setCartLandPulse((n) => n + 1);
    } else {
      setFavLandPulse((n) => n + 1);
      setIsFavPeekOpen(true);
      if (favPeekAutoCloseRef.current) clearTimeout(favPeekAutoCloseRef.current);
      favPeekAutoCloseRef.current = window.setTimeout(() => {
        setIsFavPeekOpen(false);
      }, 2400);
    }
  }, []);

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleAddToCart = (
    product: Product,
    qty = 1,
    variantNote?: string,
    sourceRect?: FlightSourceRect,
    wcVariation?: {
      id: number;
      label: string;
      attributes: Array<{ attribute: string; value: string }>;
      maxStock?: number;
    },
    openCartAfter = true
  ) => {
    if (
      product.wcInStock === false ||
      product.wcIsPurchasable === false ||
      (typeof product.stock === 'number' && product.stock <= 0)
    ) {
      showToast(`"${product.name}" is currently out of stock.`);
      return;
    }

    const itemId = wcVariation
      ? `${product.id}::v${wcVariation.id}`
      : variantNote
      ? `${product.id}::${variantNote}`
      : product.id;
    const prevCartSnapshot = cart;

    setCart((prev) => {
      const existing = prev.find((i) => i.id === itemId);
      if (existing) {
        return prev.map((i) => (i.id === itemId ? { ...i, quantity: i.quantity + qty } : i));
      }
      return [
        ...prev,
        {
          id: itemId,
          name: product.name,
          subtitle: wcVariation?.label || variantNote || product.subtitle,
          price: product.price,
          originalPrice: product.originalPrice,
          image: product.image,
          quantity: qty,
          wcProductId: product.wcProductId,
          wcVariationId: wcVariation?.id,
          wcVariationLabel: wcVariation?.label,
          wcAttributes: wcVariation?.attributes,
          maxStock: wcVariation?.maxStock ?? product.wcAddToCartLimit?.max,
        },
      ];
    });
    launchProductFlight(product, 'cart', sourceRect);

    if (openCartAfter) {
      openCartPage(product.name);
    }

    showToast(`Added to Cart`, {
      subtitle: `${product.name}${variantNote ? ` · ${variantNote}` : ''}`,
      image: product.image,
      actionLabel: 'Checkout',
      onAction: () => {
        setOpenToCheckoutSignal((n) => n + 1);
        setIsCartOpen(true);
      },
    });

    if (wcStoreActiveRef.current && product.wcProductId) {
      const targetWcId = wcVariation?.id || product.wcProductId;
      addWcCartItem(targetWcId, qty, wcVariation?.attributes).then((res) => {
        if (res.ok && res.cart) {
          applyWcCartState(res.cart);
        } else if (!res.ok) {
          setCart(prevCartSnapshot);
          showToast(res.error || 'Could not add item to WooCommerce cart.');
        }
      });
    }
  };

  const handleBuyNow = (
    product: Product,
    qty = 1,
    variantNote?: string,
    wcVariation?: {
      id: number;
      label: string;
      attributes: Array<{ attribute: string; value: string }>;
      maxStock?: number;
    },
    sourceRect?: FlightSourceRect
  ) => {
    handleAddToCart(product, qty, variantNote, sourceRect, wcVariation, false);
    setOpenToCheckoutSignal((n) => n + 1);
    setIsCartOpen(true);
  };

  const handleAddCustomBasket = (
    basket: BasketDeal,
    selectedNames: string[],
    discountedPrice: number
  ) => {
    const customId = `${basket.id}-${selectedNames.join('-')}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.id === customId);
      if (existing) {
        return prev.map((i) => (i.id === customId ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          id: customId,
          name: basket.name,
          price: discountedPrice,
          originalPrice: basket.originalPrice,
          image: basket.image,
          quantity: 1,
          customItems: selectedNames,
        },
      ];
    });
    openCartPage(basket.name);
    showToast(`Custom 3-piece basket added`, {
      subtitle: `${basket.name} (30% savings applied!)`,
      image: basket.image,
      actionLabel: 'Checkout',
      onAction: () => {
        setOpenToCheckoutSignal((n) => n + 1);
        setIsCartOpen(true);
      },
    });
  };

  const handleUpdateQty = (id: string, delta: number) => {
    const target = cart.find((i) => i.id === id);
    const nextQty = target ? target.quantity + delta : 0;
    const prevSnapshot = cart;
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
    if (wcStoreActiveRef.current && target?.wcCartItemKey) {
      if (nextQty <= 0) {
        void removeWcCartItem(target.wcCartItemKey).then((res) => {
          if (res.ok && res.cart) {
            applyWcCartState(res.cart);
          } else if (!res.ok) {
            setCart(prevSnapshot);
            showToast(res.error || 'Could not remove item from WooCommerce cart.');
          }
        });
      } else {
        void updateWcCartItem(target.wcCartItemKey, nextQty).then((res) => {
          if (res.ok && res.cart) {
            applyWcCartState(res.cart);
          } else if (!res.ok) {
            setCart(prevSnapshot);
            showToast(res.error || 'Could not update quantity in WooCommerce cart.');
          }
        });
      }
    }
  };

  const handleRemoveFromCart = (id: string) => {
    const target = cart.find((i) => i.id === id);
    const prevSnapshot = cart;
    setCart((prev) => prev.filter((item) => item.id !== id));
    if (wcStoreActiveRef.current && target?.wcCartItemKey) {
      void removeWcCartItem(target.wcCartItemKey).then((res) => {
        if (res.ok && res.cart) {
          applyWcCartState(res.cart);
        } else if (!res.ok) {
          setCart(prevSnapshot);
          showToast(res.error || 'Could not remove item from WooCommerce cart.');
        }
      });
    }
  };

  const handleApplyWcCoupon = useCallback(
    async (code: string) => {
      const res = await applyWcCoupon(code);
      if (res.ok && res.cart) {
        applyWcCartState(res.cart);
        return { ok: true };
      }
      return { ok: false, error: res.error || 'Invalid coupon code.' };
    },
    [applyWcCartState]
  );

  const handleRemoveWcCoupon = useCallback(
    async (code: string) => {
      const res = await removeWcCoupon(code);
      if (res.ok && res.cart) {
        applyWcCartState(res.cart);
        return { ok: true };
      }
      return { ok: false, error: res.error || 'Could not remove coupon.' };
    },
    [applyWcCartState]
  );

  const handleSelectWcShippingRate = useCallback(
    async (packageId: number, rateId: string) => {
      const res = await selectWcShippingRate(packageId, rateId);
      if (res.ok && res.cart) {
        applyWcCartState(res.cart);
      } else if (res.error) {
        showToast(res.error);
      }
    },
    [applyWcCartState]
  );

  const handleToggleSaveProduct = (product: Product, sourceRect?: FlightSourceRect) => {
    const exists = savedProducts.some((p) => p.id === product.id);
    setSavedProducts((prev) =>
      exists ? prev.filter((p) => p.id !== product.id) : [product, ...prev]
    );
    if (!exists) {
      launchProductFlight(product, 'fav', sourceRect);
      showToast('Saved to Favourites', {
        subtitle: product.name,
        image: product.image,
        actionLabel: 'View',
        onAction: () => setIsFavPeekOpen(true),
      });
    } else {
      showToast(`Removed "${product.name}" from Favourites`);
    }

    if (supabase) {
      supabase.auth.getUser().then(({ data }) => {
        if (data.user?.id) {
          toggleWishlistItem(data.user.id, product.id, !exists).catch(() => {});
        }
      });
    }
  };

  const handleMoveSavedToCart = (product: Product) => {
    setSavedProducts((prev) => prev.filter((p) => p.id !== product.id));
    handleAddToCart(product, 1);
  };

  const handlePlaceOrder = async (
    orderData: Omit<PlacedOrder, 'orderId' | 'createdAt' | 'status'>,
    clearCart = true,
    onError?: (message: string) => void
  ): Promise<PlacedOrder | null> => {
    const hasWcItems = orderData.items.some(
      (it) => typeof it.wcProductId === 'number' && it.wcProductId > 0
    );

    // Primary path: WooCommerce is active & cart contains WooCommerce products.
    // Await real WooCommerce order creation BEFORE clearing cart or showing confirmation — prevents duplicates and competing Supabase orders.
    if (wcStoreActiveRef.current && hasWcItems) {
      if (wcCheckoutInFlightRef.current) {
        const msg = 'Your order is already being submitted. Please wait...';
        onError?.(msg);
        showToast(msg);
        return null;
      }
      wcCheckoutInFlightRef.current = true;
      try {
        const wcRes = await createWcOrder({
          customerName: orderData.customerName,
          email: orderData.email,
          phone: orderData.phone,
          address: orderData.address,
          addressLine2: orderData.addressLine2,
          city: orderData.city,
          state: orderData.state,
          country: orderData.country,
          postalCode: orderData.postalCode,
          billingAddress: orderData.billingAddress,
          paymentMethodId: orderData.paymentMethodId || 'cod',
          note: orderData.notes,
          items: orderData.items,
          couponCode: orderData.couponCode,
        });

        if (!wcRes.ok || !wcRes.orderNumber) {
          const errMsg = wcRes.error || 'WooCommerce checkout failed. Your cart was kept intact.';
          onError?.(errMsg);
          showToast(errMsg);
          return null;
        }

        const wcStatusSlug = String(wcRes.status || 'processing').toLowerCase();
        const mappedStatus: PlacedOrder['status'] =
          wcStatusSlug === 'pending'
            ? 'Pending payment'
            : wcStatusSlug === 'on-hold'
            ? 'On hold'
            : wcStatusSlug === 'completed'
            ? 'Completed'
            : wcStatusSlug === 'cancelled'
            ? 'Cancelled'
            : wcStatusSlug === 'refunded'
            ? 'Refunded'
            : wcStatusSlug === 'failed'
            ? 'Failed'
            : 'Processing';

        const realOrder: PlacedOrder = {
          ...orderData,
          orderId: wcRes.orderNumber,
          wcOrderId: wcRes.orderId,
          wcOrderKey: wcRes.orderKey,
          wcStatus: wcStatusSlug,
          source: 'woocommerce',
          currency: storeConfig.currency,
          paymentMethodId: wcRes.paymentMethod || orderData.paymentMethodId || 'cod',
          paymentMethod:
            orderData.paymentMethod || formatPaymentMethodLabel(wcRes.paymentMethod || 'cod'),
          paymentRedirectUrl: wcRes.paymentRedirectUrl,
          createdAt: new Date().toISOString(),
          status: mappedStatus,
          awaitingConfirmation: wcStatusSlug === 'pending',
          notes: orderData.notes || 'Order placed directly in WooCommerce.',
        };

        pushRealtimeOrderNotification(realOrder, 'created');
        if (clearCart) {
          setCart([]);
          setWcCartTotals(null);
          setWcAppliedCoupons([]);
        }
        showToast(`WooCommerce Order #${realOrder.orderId} placed (${realOrder.status})!`);
        void refreshCatalog();
        return realOrder;
      } finally {
        wcCheckoutInFlightRef.current = false;
      }
    }

    // Fallback path: ONLY used when WooCommerce Store API is NOT active
    const newOrder: PlacedOrder = {
      ...orderData,
      orderId: `KM-${Math.floor(1000 + Math.random() * 9000)}`,
      source: supabase ? 'supabase' : 'local',
      createdAt: new Date().toISOString(),
      status: 'Confirmed',
      awaitingConfirmation: false,
      notes: 'Order confirmed at checkout · Awaiting Admin dispatch updates',
    };
    pushRealtimeOrderNotification(newOrder, 'created');
    if (clearCart) {
      setCart([]);
    }
    showToast(`Order #${newOrder.orderId} confirmed! Live order alert sent.`);

    if (supabase) {
      supabase.auth.getUser().then(({ data }) => {
        createSupabaseOrder(newOrder, data.user?.id ?? null).then((res) => {
          if (!res.ok && res.error) {
            showToast(`Order #${newOrder.orderId} saved locally, database sync failed: ${res.error}`);
          } else {
            refreshCatalog();
          }
        });
      });
    }

    fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newOrder),
    })
      .then(() => {
        refreshCatalog();
        void refreshCoinWallet();
        if (user) {
          playCoinCollectChime();
          setCoinPulseCount((c) => c + 1);
          setCoinGainPop({ id: Date.now(), amount: 10 });
          window.setTimeout(() => setCoinGainPop(null), 1900);
        }
      })
      .catch(() => {
        // Vercel static deployment uses WooCommerce/Supabase directly
      });

    return newOrder;
  };

  const openProduct = (product: Product) => {
    openProductPage(product);
  };

  const catalogWithReviews = useMemo(() => {
    const safeRevs = sanitizePublicReviews(reviews);
    if (safeRevs.length === 0) return catalog;
    const norm = (s: string) => String(s || '').trim().toLowerCase().replace(/^wc-/, '');
    const statsByNormId = new Map<
      string,
      { sum: number; count: number; latestReview?: { authorName: string; comment: string } }
    >();
    for (const r of safeRevs) {
      const key = norm(r.productId);
      if (!key) continue;
      const cur = statsByNormId.get(key) || {
        sum: 0,
        count: 0,
        latestReview: { authorName: r.authorName, comment: r.comment },
      };
      cur.sum += Number(r.rating) || 5;
      cur.count += 1;
      statsByNormId.set(key, cur);
    }
    return catalog.map((p) => {
      const st = statsByNormId.get(norm(p.id));
      if (!st) return p;
      return {
        ...p,
        rating: Number((st.sum / st.count).toFixed(1)),
        reviewCount: Math.max(Number(p.reviewCount) || 0, st.count),
        latestReview: st.latestReview,
      };
    });
  }, [catalog, reviews]);

  const recentlyViewedProducts = useMemo(() => {
    const map = new Map(catalogWithReviews.map((p) => [p.id, p]));
    const resolved = recentlyViewedIds
      .map((id) => map.get(id))
      .filter((p): p is Product => Boolean(p));
    const merged: Product[] = [...resolved];
    const buyAgainPool = catalogWithReviews.filter((p) => p.section === 'buy-again');
    for (const p of [...buyAgainPool, ...catalogWithReviews]) {
      if (merged.length >= 5) break;
      if (!merged.some((x) => x.id === p.id)) merged.push(p);
    }
    return merged.slice(0, 5);
  }, [catalogWithReviews, recentlyViewedIds]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim();
    if (!q && !activeCategory) return [];
    const ranked = q ? rankSearchProducts(q, catalogWithReviews) : catalogWithReviews;
    if (!activeCategory) return ranked;
    return ranked.filter(
      (p) =>
        p.category === activeCategory ||
        (Array.isArray(p.categories) && p.categories.includes(activeCategory))
    );
  }, [searchQuery, activeCategory, catalogWithReviews]);

  const bundleDeals = useMemo(() => {
    const live = catalogWithReviews.filter((p) => p.section === 'bundle');
    return live.length > 0 ? live.slice(0, 5) : catalogWithReviews.slice(0, 5);
  }, [catalogWithReviews]);
  const superDeals = useMemo(() => {
    const live = catalogWithReviews.filter((p) => p.section === 'super');
    return live.length > 0 ? live.slice(0, 5) : catalogWithReviews.slice(0, 5);
  }, [catalogWithReviews]);
  const bestSellingTop = useMemo(() => {
    const live = catalogWithReviews.filter((p) => p.section === 'bestselling-top');
    return live.length > 0 ? live.slice(0, 5) : catalogWithReviews.slice(0, 5);
  }, [catalogWithReviews]);
  const flashOfferProducts = useMemo(() => {
    const live = catalogWithReviews.filter((p) => p.section === 'flash-grid' || !p.section);
    return live.length > 0 ? live : catalogWithReviews;
  }, [catalogWithReviews]);

  // Allocate 5 distinct products across Featured, New Arrivals, Trending, and Recommended
  const curatedSections = useMemo(() => {
    const assigned = new Set<string>();

    const pickDistinct = (
      primary: Product[],
      fallback: Product[],
      maxCount = 5
    ): Product[] => {
      const picked: Product[] = [];
      for (const p of primary) {
        if (picked.length >= maxCount) break;
        if (!assigned.has(p.id) && !picked.some((x) => x.id === p.id)) {
          picked.push(p);
          assigned.add(p.id);
        }
      }
      for (const p of fallback) {
        if (picked.length >= maxCount) break;
        if (!assigned.has(p.id) && !picked.some((x) => x.id === p.id)) {
          picked.push(p);
          assigned.add(p.id);
        }
      }
      if (picked.length < maxCount) {
        for (const p of catalogWithReviews) {
          if (picked.length >= maxCount) break;
          if (!picked.some((x) => x.id === p.id)) picked.push(p);
        }
      }
      return picked;
    };

    const bestIds = new Set(bestSellingTop.slice(0, 5).map((p) => p.id));
    const nonBestCatalog = catalogWithReviews.filter((p) => !bestIds.has(p.id));
    const wcFirstFeatured = [
      ...catalogWithReviews.filter((p) => Boolean(p.wcProductId)),
      ...catalogWithReviews.filter((p) => p.isFeatured),
    ];

    const featured = pickDistinct(wcFirstFeatured, nonBestCatalog, 5);
    const newArrivals = pickDistinct(
      catalogWithReviews.filter((p) => p.isNewArrival),
      nonBestCatalog,
      5
    );
    const trending = pickDistinct(
      catalogWithReviews.filter((p) => p.isTrending),
      nonBestCatalog,
      5
    );
    const recommended = pickDistinct(
      [...nonBestCatalog].sort((a, b) => (b.rating || 4.8) - (a.rating || 4.8)),
      [...catalogWithReviews].sort((a, b) => (b.rating || 4.8) - (a.rating || 4.8)),
      5
    );
    return { featured, newArrivals, trending, recommended };
  }, [catalogWithReviews, bestSellingTop]);

  const featuredProducts = curatedSections.featured;
  const newArrivalProducts = curatedSections.newArrivals;
  const trendingProducts = curatedSections.trending;
  const recommendedProducts = curatedSections.recommended;

  useEffect(() => {
    const syncRouteFromLocation = () => {
      const hash = window.location.hash;
      const path = window.location.pathname;
      setMegaMenuOpen(false);
      if (hash === '#payment') {
        setActiveCategoryPage(null);
        setActiveSitePage(null);
        setActiveAdminPage(false);
        setActiveCustomerPage(false);
        setActiveUpdatesPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(null);
        setActivePaymentPage(true);
      } else if (
        hash === '#blog' ||
        path === '/blog' ||
        path.endsWith('/blog')
      ) {
        setActivePaymentPage(false);
        setActiveCategoryPage(null);
        setActiveAdminPage(false);
        setActiveCustomerPage(false);
        setActiveUpdatesPage(false);
        setActiveCartPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(null);
        setActiveSitePage('blog');
      } else if (
        hash === '#updates' ||
        hash === '#page/updates' ||
        path === '/updates' ||
        path.endsWith('/updates')
      ) {
        setActivePaymentPage(false);
        setActiveCategoryPage(null);
        setActiveSitePage(null);
        setActiveAdminPage(false);
        setActiveCustomerPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(null);
        setActiveUpdatesPage(true);
      } else if (
        hash === '#page/admin' ||
        hash === '#page/adman' ||
        hash === '#admin' ||
        hash === '#adman' ||
        path === '/admin' ||
        path === '/adman' ||
        path.endsWith('/admin') ||
        path.endsWith('/adman')
      ) {
        setActivePaymentPage(false);
        setActiveCategoryPage(null);
        setActiveSitePage(null);
        setActiveCustomerPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(null);
        setActiveAdminPage(true);
      } else if (hash === '#page/customer') {
        setActivePaymentPage(false);
        setActiveCategoryPage(null);
        setActiveSitePage(null);
        setActiveAdminPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(null);
        setActiveCustomerPage(true);
      } else if (hash.startsWith('#category/')) {
        const slug = hash.replace('#category/', '');
        const found = liveCategories.find((c) => c.id === slug);
        setActivePaymentPage(false);
        setActiveSitePage(null);
        setActiveAdminPage(false);
        setActiveCustomerPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(null);
        setActiveCategoryPage(found ? found.name : null);
      } else if (hash === '#login' || path === '/login' || path.endsWith('/login')) {
        setActivePaymentPage(false);
        setActiveCategoryPage(null);
        setActiveAdminPage(false);
        setActiveCustomerPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(null);
        setActiveSitePage('login');
      } else if (hash === '#signup' || path === '/signup' || path.endsWith('/signup')) {
        setActivePaymentPage(false);
        setActiveCategoryPage(null);
        setActiveAdminPage(false);
        setActiveCustomerPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(null);
        setActiveSitePage('signup');
      } else if (
        hash === '#affiliate-store' ||
        hash === '#page/affiliate-store' ||
        path === '/affiliate-store' ||
        path.endsWith('/affiliate-store') ||
        hash === '#affiliate-products' ||
        hash === '#page/affiliate-products' ||
        path === '/affiliate-products' ||
        path.endsWith('/affiliate-products')
      ) {
        setActivePaymentPage(false);
        setActiveCategoryPage(null);
        setActiveAdminPage(false);
        setActiveCustomerPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(null);
        setActiveSitePage('affiliate-store');
      } else if (hash === '#cart' || hash === '#page/cart' || path === '/cart' || path.endsWith('/cart')) {
        setActivePaymentPage(false);
        setActiveCategoryPage(null);
        setActiveSitePage(null);
        setActiveAdminPage(false);
        setActiveCustomerPage(false);
        setActiveUpdatesPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(null);
        setActiveCartPage(true);
      } else if (hash.startsWith('#page/')) {
        const id = hash.replace('#page/', '') as SitePageId;
        setActivePaymentPage(false);
        setActiveCategoryPage(null);
        setActiveAdminPage(false);
        setActiveCustomerPage(false);
        setActiveCartPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(null);
        setActiveSitePage(VALID_SITE_PAGES.includes(id) ? id : null);
      } else if (hash.startsWith('#product/')) {
        const id = decodeURIComponent(hash.replace('#product/', ''));
        const found = catalog.find((p) => p.id === id) || null;
        setActivePaymentPage(false);
        setActiveCategoryPage(null);
        setActiveSitePage(null);
        setActiveAdminPage(false);
        setActiveCustomerPage(false);
        setActiveCartPage(false);
        setActiveSearchPageQuery(null);
        setActiveProductPage(found);
      } else if (hash.startsWith('#search/')) {
        const q = decodeURIComponent(hash.replace('#search/', ''));
        setActivePaymentPage(false);
        setActiveCategoryPage(null);
        setActiveSitePage(null);
        setActiveAdminPage(false);
        setActiveCustomerPage(false);
        setActiveCartPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(q.trim() ? q : null);
      } else {
        setActivePaymentPage(false);
        setActiveCategoryPage(null);
        setActiveSitePage(null);
        setActiveAdminPage(false);
        setActiveCustomerPage(false);
        setActiveCartPage(false);
        setActiveUpdatesPage(false);
        setActiveProductPage(null);
        setActiveSearchPageQuery(null);
      }
    };
    window.addEventListener('hashchange', syncRouteFromLocation);
    window.addEventListener('popstate', syncRouteFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncRouteFromLocation);
      window.removeEventListener('popstate', syncRouteFromLocation);
    };
  }, [catalog, liveCategories]);

  useEffect(() => {
    let title = 'Karar Matab — Pure Unani Herbal Care in Pakistan';
    let desc =
      'Shop traditional Unani herbal formulations across Pakistan with Cash on Delivery, WhatsApp ordering, manual JazzCash/Easypaisa payments, and Hakeem consultation.';

    if (activeAdminPage) {
      title = 'Admin Portal | Karar Matab';
    } else if (activeUpdatesPage) {
      title = 'App Updates & Releases | Karar Matab';
    } else if (activeCartPage) {
      title = 'Shopping Cart | Karar Matab';
      desc = 'Review your Karar Matab herbal cart, delivery charges, and checkout options.';
    } else if (activeProductPage) {
      title = `${activeProductPage.name} | Karar Matab`;
      desc = `${activeProductPage.name} — view ingredients, pack size, usage guidance, precautions, and Cash on Delivery details at Karar Matab.`;
    } else if (activeCategoryPage) {
      title = `${activeCategoryPage} | Karar Matab`;
      desc = `Browse ${activeCategoryPage} Unani herbal products at Karar Matab with nationwide delivery in Pakistan.`;
    } else if (activeSitePage === 'affiliate-store' || activeSitePage === 'affiliate-products') {
      title = 'Affiliate Store | Karar Matab';
      desc = 'Browse curated external partner products via Karar Matab Affiliate Store.';
    } else if (activeSitePage === 'consult') {
      title = 'Hakeem se Mashwara — Consultation | Karar Matab';
      desc = 'Request a Unani wellness consultation or message Karar Matab on WhatsApp before choosing your remedy.';
    } else if (activeSitePage === 'delivery') {
      title = 'Delivery Policy | Karar Matab';
      desc = 'Pakistan-wide shipping timelines, delivery charges, and Cash on Delivery details.';
    } else if (activeSitePage === 'returns') {
      title = 'Return & Refund Policy | Karar Matab';
      desc = 'Learn about Karar Matab return, replacement, and refund eligibility.';
    } else if (activeSitePage === 'privacy') {
      title = 'Privacy Policy | Karar Matab';
    } else if (activeSitePage === 'faq') {
      title = 'FAQs & Policies | Karar Matab';
    } else if (activeSitePage === 'terms') {
      title = 'Terms & Conditions | Karar Matab';
    } else if (activeSitePage === 'signup') {
      title = 'Sign Up | Karar Matab';
    } else if (activeSitePage === 'login') {
      title = 'Login | Karar Matab';
    }

    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);
  }, [activeAdminPage, activeUpdatesPage, activeCartPage, activeSitePage, activeProductPage, activeCategoryPage]);

  // Sync active Web Push subscription status on load
  useEffect(() => {
    void getActivePushSubscription().then((sub) => {
      setIsPushSubscribed(Boolean(sub));
    });
  }, []);

  // Keep deep-linked category & product views synced when live Supabase data loads or updates
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#category/')) {
      const slug = hash.replace('#category/', '');
      const found = liveCategories.find((c) => c.id === slug);
      if (found) setActiveCategoryPage(found.name);
    } else if (hash.startsWith('#product/')) {
      const id = decodeURIComponent(hash.replace('#product/', ''));
      const found = catalog.find((p) => p.id === id);
      if (found) setActiveProductPage(found);
    }
  }, [catalog, liveCategories]);

  // Smooth living spotlight wave across Health Categories when idle
  useEffect(() => {
    if (hoveredCategoryIdx !== null || activeCategory || liveCategories.length === 0) return;
    const timer = window.setInterval(() => {
      setSpotlightCategoryIdx((prev) => (prev + 1) % liveCategories.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [hoveredCategoryIdx, activeCategory, liveCategories.length]);

  const scrollToSection = (id: string) => {
    let attempts = 0;
    const tryScroll = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      attempts += 1;
      if (attempts < 18) {
        window.setTimeout(tryScroll, 50);
      }
    };
    tryScroll();
  };

  const clearRouteFlags = () => {
    setMegaMenuOpen(false);
    setActiveCategory(null);
    setActivePaymentPage(false);
    setActiveCategoryPage(null);
    setActiveSitePage(null);
    setActiveAdminPage(false);
    setActiveCustomerPage(false);
    setActiveUpdatesPage(false);
    setActiveCartPage(false);
    setActiveProductPage(null);
    setActiveSearchPageQuery(null);
  };

  const openCartPage = (justAddedName?: string) => {
    setSearchQuery('');
    clearRouteFlags();
    setQuickViewProduct(null);
    setCustomizeBasket(null);
    setIsCartOpen(false);
    setLastAddedCartItemName(justAddedName || null);
    setActiveCartPage(true);
    if (window.location.hash !== '#page/cart') {
      window.history.pushState(null, '', '#page/cart');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPaymentPage = (draft: OnlinePaymentDraft) => {
    setSearchQuery('');
    clearRouteFlags();
    setPaymentDraft(draft);
    setActivePaymentPage(true);
    setIsCartOpen(false);
    setOnlineModalContext(null);
    window.history.pushState(null, '', '#payment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToCategoryImmediate = useCallback(
    (categoryName: string) => {
      const found = liveCategories.find((c) => c.name === categoryName);
      setSearchQuery('');
      clearRouteFlags();
      setActiveCategoryPage(categoryName);
      if (categoryName === 'Pure Raw Herbs') {
        setActiveNav('Jari Bootiyan');
      }
      if (found) {
        window.history.pushState(null, '', `#category/${found.id}`);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [liveCategories]
  );

  const triggerGlassSplash = useCallback((target: CategoryRecord, onNavigate: () => void) => {
    if (categorySwitchTimerRef.current) {
      window.clearTimeout(categorySwitchTimerRef.current);
      categorySwitchTimerRef.current = null;
    }
    if (categorySplashTimerRef.current) {
      window.clearTimeout(categorySplashTimerRef.current);
      categorySplashTimerRef.current = null;
    }
    categoryVoiceHandleRef.current?.cancel();

    pendingSplashActionRef.current = onNavigate;
    playCategoryOpenChime();
    categoryVoiceHandleRef.current = speakCategoryOpeningVoice(target.name);

    setCategorySplashTarget(target);

    categorySwitchTimerRef.current = window.setTimeout(() => {
      pendingSplashActionRef.current?.();
      pendingSplashActionRef.current = null;
    }, 900);

    categorySplashTimerRef.current = window.setTimeout(() => {
      setCategorySplashTarget(null);
    }, 2100);
  }, []);

  const openCategoryPage = (categoryName: string) => {
    const found: CategoryRecord = liveCategories.find((c) => c.name === categoryName) ?? {
      id: categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: categoryName,
      iconType: inferCategoryIconType({ name: categoryName }),
    };

    triggerGlassSplash(found, () => navigateToCategoryImmediate(categoryName));
  };

  const openSitePage = (pageId: SitePageId) => {
    setSearchQuery('');
    clearRouteFlags();
    const resolvedId = pageId === 'affiliate-products' ? 'affiliate-store' : pageId;
    setActiveSitePage(resolvedId);
    const navMap: Partial<Record<SitePageId, string>> = {
      remedies: 'Herbal Remedies',
      baskets: 'Custom Baskets',
      deals: 'Combo Deals',
      consult: 'Hakeem Consult',
      blog: 'Blog',
      'affiliate-store': 'Affiliate Store',
      'affiliate-products': 'Affiliate Store',
    };
    if (navMap[resolvedId]) {
      setActiveNav(navMap[resolvedId]!);
    }
    window.history.pushState(null, '', `#page/${resolvedId}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAffiliateStoreWithFilter = (opts?: { country?: string; category?: string }) => {
    setAffiliateInitialCountry(opts?.country || 'All');
    setAffiliateInitialCategory(opts?.category || 'All');
    openSitePage('affiliate-store');
  };

  const openAdminPage = () => {
    setSearchQuery('');
    clearRouteFlags();
    setActiveAdminPage(true);
    window.history.pushState(null, '', '/admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCustomerPage = () => {
    setSearchQuery('');
    clearRouteFlags();
    setActiveCustomerPage(true);
    window.history.pushState(null, '', '#page/customer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openUpdatesPage = () => {
    setSearchQuery('');
    clearRouteFlags();
    setActiveUpdatesPage(true);
    window.history.pushState(null, '', '/updates');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateNotificationUrl = (rawUrl?: string) => {
    const target = (rawUrl || '/updates').trim();
    if (!target || target === '/updates' || target === '#updates' || target === '#page/updates') {
      openUpdatesPage();
      return;
    }
    if (target === '/' || target === '#home') {
      goHome();
      return;
    }
    if (target.startsWith('/#page/') || target.startsWith('#page/')) {
      const pageId = target.replace(/^\/?#page\//, '') as SitePageId;
      if (VALID_SITE_PAGES.includes(pageId)) {
        openSitePage(pageId);
        return;
      }
    }
    if (target.startsWith('/') && !target.startsWith('//')) {
      window.location.assign(target);
      return;
    }
    try {
      const parsed = new URL(target);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        window.location.assign(parsed.href);
        return;
      }
    } catch {
      // fallback safely
    }
    openUpdatesPage();
  };

  const handleTogglePushSubscribe = async () => {
    if (isPushSubscribed) {
      const res = await unsubscribeUserFromPush();
      if (res.ok) {
        setIsPushSubscribed(false);
        showToast('Push notifications disabled on this device.');
      } else {
        showToast(res.error || 'Could not disable push notifications.');
      }
      return;
    }
    const res = await subscribeUserToPush({
      userEmail: user?.email,
    });
    if (res.ok) {
      setIsPushSubscribed(true);
      setBrowserNotifPerm('granted');
      showToast('Push notifications enabled! You will get alerts for every new update.');
    } else {
      showToast(res.error || 'Could not enable push notifications.');
    }
  };

  const openProductPage = (product: Product) => {
    setIsSearchFocused(false);
    clearRouteFlags();
    setActiveProductPage(product);
    setRecentlyViewedIds((prev) => [product.id, ...prev.filter((id) => id !== product.id)].slice(0, 4));
    window.history.pushState(null, '', `#product/${encodeURIComponent(product.id)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    return () => {
      if (searchScanTimerRef.current) {
        window.clearTimeout(searchScanTimerRef.current);
      }
    };
  }, []);

  const runAfterSearchScan = useCallback((label: string, onDone: () => void) => {
    if (searchScanTimerRef.current) {
      window.clearTimeout(searchScanTimerRef.current);
    }
    setIsSearchFocused(false);
    setSearchScanLabel(label);
    setIsSearchScanOpen(true);
    searchScanTimerRef.current = window.setTimeout(() => {
      setIsSearchScanOpen(false);
      searchScanTimerRef.current = null;
      onDone();
    }, 3000);
  }, []);

  const openSearchPage = (queryText: string, skipScan = false) => {
    const q = queryText.trim();
    setIsSearchFocused(false);
    if (!q) {
      goHome();
      return;
    }
    const navigateToResults = () => {
      const matches = rankSearchProducts(q, catalog);
      const exactMatch = matches.find((p) => p.name.toLowerCase() === q.toLowerCase());
      if (exactMatch || matches.length === 1) {
        openProductPage(exactMatch || matches[0]);
        return;
      }
      clearRouteFlags();
      setActiveSearchPageQuery(q);
      window.history.pushState(null, '', `#search/${encodeURIComponent(q)}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (skipScan) {
      navigateToResults();
    } else {
      runAfterSearchScan(q, navigateToResults);
    }
  };

  const goHome = (scrollTargetId?: string) => {
    clearRouteFlags();
    const path = window.location.pathname;
    if (
      path === '/admin' ||
      path === '/adman' ||
      path === '/updates' ||
      path === '/affiliate-store' ||
      path === '/affiliate-products' ||
      path.endsWith('/admin') ||
      path.endsWith('/adman') ||
      path.endsWith('/updates') ||
      path.endsWith('/affiliate-store') ||
      path.endsWith('/affiliate-products') ||
      window.location.hash === '#payment' ||
      window.location.hash === '#admin' ||
      window.location.hash === '#adman' ||
      window.location.hash === '#updates' ||
      window.location.hash === '#affiliate-store' ||
      window.location.hash === '#affiliate-products' ||
      window.location.hash.startsWith('#category/') ||
      window.location.hash.startsWith('#page/') ||
      window.location.hash.startsWith('#product/') ||
      window.location.hash.startsWith('#search/')
    ) {
      window.history.pushState(null, '', '/');
    }
    if (scrollTargetId) {
      window.setTimeout(() => scrollToSection(scrollTargetId), 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNavClick = (label: string) => {
    setActiveNav(label);
    if (label === 'Herbal Remedies') {
      triggerGlassSplash(
        { id: 'nav-remedies', name: 'Herbal Remedies', iconType: 'nav-remedies' },
        () => openSitePage('remedies')
      );
    } else if (label === 'Jari Bootiyan') {
      openCategoryPage('Pure Raw Herbs');
    } else if (label === 'Custom Baskets') {
      triggerGlassSplash(
        { id: 'nav-baskets', name: 'Custom Baskets', iconType: 'nav-baskets' },
        () => openSitePage('baskets')
      );
    } else if (label === 'Combo Deals') {
      triggerGlassSplash(
        { id: 'nav-deals', name: 'Combo Deals', iconType: 'nav-deals' },
        () => openSitePage('deals')
      );
    } else if (label === 'Videos') {
      triggerGlassSplash(
        { id: 'nav-videos', name: 'Videos', iconType: 'nav-videos' },
        () => openSitePage('videos')
      );
    } else if (label === 'Hakeem Consult') {
      triggerGlassSplash(
        { id: 'nav-consult', name: 'Hakeem Consult', iconType: 'nav-consult' },
        () => openSitePage('consult')
      );
    } else if (label === 'Blog') {
      triggerGlassSplash(
        { id: 'nav-blog', name: 'Blog', iconType: 'nav-blog' },
        () => openSitePage('blog')
      );
    } else if (label === 'Affiliate Store' || label === 'Affiliate Products') {
      openAffiliateStoreWithFilter({ country: 'All', category: 'All' });
    }
  };

  const handleNotifyMe = async (id: string, name: string, emailValue?: string) => {
    if (notifiedIds.includes(id)) return;
    const cleanEmail = (emailValue ?? user?.email ?? '').trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setNotifyPromptId(id);
      return;
    }
    setNotifySubmitting(true);
    try {
      const res = await submitContactMessage({
        name: user?.name || 'Upcoming Launch Subscriber',
        email: cleanEmail,
        subject: `Launch Alert: ${name}`,
        message: `Customer requested a launch notification for "${name}" (${id}).`,
      });
      if (!res.ok) {
        showToast(res.error || 'Could not save launch alert right now. Please try again.');
        return;
      }
      setNotifiedIds((prev) => {
        const next = prev.includes(id) ? prev : [...prev, id];
        try {
          localStorage.setItem('karar_matab_notified_ids', JSON.stringify(next));
        } catch {}
        return next;
      });
      setNotifyPromptId(null);
      setNotifyEmail('');
      showToast(`Subscribed! We'll email ${cleanEmail} when "${name}" launches.`);
    } finally {
      setNotifySubmitting(false);
    }
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = newsletterEmail.trim();
    if (!cleanedEmail) return;
    const res = await submitContactMessage({
      name: 'Newsletter Subscriber',
      email: cleanedEmail,
      subject: 'Newsletter Subscription',
      message: `Customer subscribed to herbal updates: ${cleanedEmail}`,
    });
    if (!res.ok) {
      showToast(res.error || 'Could not subscribe right now. Please try again.');
      return;
    }
    setNewsletterDone(true);
    setNewsletterEmail('');
    showToast('Subscribed to Karar Matab herbal updates & exclusive deals!');
  };

  const currentSlide = HERO_SLIDES[heroIndex];

  const openOnlineOrderFromCart = () => {
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const defaultMessage =
      cart.length > 0
        ? `Assalam-o-Alaikum Karar Matab! I'd like to order:\n${cart
            .map((i) => `- ${i.name} x${i.quantity} (${formatStorePrice(i.price * i.quantity, storeConfig.currency)})`)
            .join('\n')}\nTotal: ${formatStorePrice(total, storeConfig.currency)}`
        : 'Assalam-o-Alaikum Karar Matab! I would like to order a Unani herbal product.';
    setOnlineModalContext({
      title: cart.length > 0 ? 'Send Online Order on WhatsApp' : 'Online Order & WhatsApp Inquiry',
      defaultMessage,
      items: cart.length > 0 ? cart : undefined,
      total: cart.length > 0 ? total : undefined,
      clearCartOnPlace: true,
    });
  };

  const activeRouteKey = activePaymentPage
    ? 'payment-page'
    : activeAdminPage
    ? 'admin-page'
    : activeUpdatesPage
    ? 'updates-page'
    : activeCartPage
    ? 'cart-page'
    : activeCustomerPage
    ? 'customer-page'
    : activeCategoryPage
    ? `cat-${activeCategoryPage}`
    : activeProductPage
    ? `prod-${activeProductPage.id}`
    : activeSearchPageQuery !== null
    ? `search-${activeSearchPageQuery}`
    : activeSitePage
    ? `site-${activeSitePage}`
    : 'home';

  const isStandaloneAuthPage = activeSitePage === 'login' || activeSitePage === 'signup';

  const renderCustomSections = (placement: CustomHomepageSection['placement']) => {
    const list = (storeConfig.customSections || []).filter(
      (sec) => sec.isVisible && sec.placement === placement
    );
    if (list.length === 0) return null;

    return list.map((sec) => {
      if (sec.layoutType === 'products') {
        let matched: Product[] = [];
        if (sec.productIds && sec.productIds.length > 0) {
          const map = new Map(catalogWithReviews.map((p) => [p.id, p]));
          matched = sec.productIds
            .map((id) => map.get(id))
            .filter((p): p is Product => Boolean(p));
        } else if (sec.categoryFilter && sec.categoryFilter !== 'All') {
          matched = catalogWithReviews.filter((p) => p.category === sec.categoryFilter).slice(0, 8);
        } else {
          matched = catalogWithReviews.slice(0, 8);
        }
        if (matched.length === 0) {
          matched = catalogWithReviews.slice(0, 4);
        }

        const bgClass =
          sec.bgStyle === 'mint'
            ? 'bg-[#f3fbf1] dark:bg-[#102518]'
            : sec.bgStyle === 'amber'
            ? 'bg-[#fdf4d1] dark:bg-[#142318]'
            : sec.bgStyle === 'emerald'
            ? 'bg-[#eef8eb] dark:bg-[#0d2216]'
            : 'bg-white dark:bg-[#0e1b14]';

        return (
          <ProductShowcaseSection
            key={sec.id}
            id={`custom-sec-${sec.id}`}
            title={sec.title}
            badgeText={sec.badgeText || undefined}
            products={matched}
            currency={storeConfig.currency}
            lang={language}
            bgClass={bgClass}
            savedProductIds={savedProducts.map((p) => p.id)}
            onOpenProduct={(p) => openProductPage(p)}
            onAddToCart={(p, sourceRect) => handleAddToCart(p, 1, undefined, sourceRect)}
            onBuyNow={(p, sourceRect) => handleBuyNow(p, 1, undefined, undefined, sourceRect)}
            onToggleSave={handleToggleSaveProduct}
          />
        );
      }

      const isEmerald = sec.bgStyle === 'emerald';
      const wrapperStyle =
        sec.bgStyle === 'emerald'
          ? 'bg-gradient-to-r from-[#023815] via-[#064e21] to-[#023b16] text-white border-y border-emerald-900/60'
          : sec.bgStyle === 'amber'
          ? 'bg-gradient-to-r from-[#fef4d0] via-[#fdf0bc] to-[#fae49c] dark:from-[#1d2817] dark:to-[#132014] text-gray-900 dark:text-white border-y border-amber-200/80 dark:border-emerald-900/60'
          : sec.bgStyle === 'mint'
          ? 'bg-[#eef8eb] dark:bg-[#102518] text-gray-900 dark:text-white border-y border-[#c7e8bd] dark:border-emerald-900/60'
          : 'bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white border-y border-gray-100 dark:border-emerald-950/60';

      return (
        <ScrollRevealSection
          key={sec.id}
          id={`custom-sec-${sec.id}`}
          className={`relative overflow-hidden scroll-mt-20 py-7 ${wrapperStyle}`}
        >
          <AmbientBotanicalBackdrop variant={isEmerald ? 'hero' : 'soft'} />
          <div className="max-w-[980px] mx-auto px-4 relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              {sec.badgeText && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                    isEmerald
                      ? 'bg-[#facc15] text-[#142611]'
                      : 'bg-[#074d1b] text-[#facc15]'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{sec.badgeText}</span>
                </span>
              )}
              <h2 className="font-display font-extrabold text-xl sm:text-2xl leading-tight">
                <MaskedTextReveal>{sec.title}</MaskedTextReveal>
              </h2>
              {sec.subtitle && (
                <p
                  className={`text-xs sm:text-sm leading-relaxed ${
                    isEmerald
                      ? 'text-emerald-100/90'
                      : 'text-gray-600 dark:text-emerald-200/80'
                  }`}
                >
                  {sec.subtitle}
                </p>
              )}
            </div>

            {sec.ctaLabel && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => openSitePage(sec.ctaPage || 'deals')}
                className={`btn-sheen shrink-0 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-sm cursor-pointer ${
                  isEmerald
                    ? 'bg-[#facc15] hover:bg-[#eab308] text-[#142611]'
                    : 'bg-[#074d1b] hover:bg-[#053b14] text-white'
                }`}
              >
                <span>{sec.ctaLabel}</span>
                <span aria-hidden="true">→</span>
              </motion.button>
            )}
          </div>
        </ScrollRevealSection>
      );
    });
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#0b1610] text-gray-900 dark:text-gray-100 transition-colors">
      <PageLoadCurtain />
      <GlobalSweepLine
        triggerKey={`${activeRouteKey}|qv:${quickViewProduct?.id ?? ''}|cart:${isCartOpen ? 1 : 0}|qty:${totalCartCount}|ord:${orders.length}|util:${utilityModal ?? ''}`}
      />
      {!activeAdminPage && !isStandaloneAuthPage && (
        <>
      {/* 0. SCROLLING FREE DELIVERY MARQUEE BANNER */}
      {storeConfig.sections.announcementBar &&
        storeConfig.topMarqueeEnabled !== false && (
        <div
          className="karar-top-marquee w-full overflow-hidden bg-white dark:bg-[#0e1b14] text-[#054223] dark:text-emerald-300 border-b border-emerald-200 dark:border-emerald-900 py-1.5 select-none"
          role="region"
          aria-label="Store announcement marquee"
        >
          <div className="karar-top-marquee-track text-[11px] sm:text-[11.5px] font-extrabold tracking-[0.04em]">
            {[0, 1].map((dupIdx) => (
              <div
                key={`marquee-half-${dupIdx}`}
                aria-hidden={dupIdx === 1}
                className="flex items-center shrink-0"
              >
                {Array.from({ length: 6 }).map((_, itemIdx) => (
                  <span
                    key={`marquee-item-${dupIdx}-${itemIdx}`}
                    className="inline-flex items-center gap-4 px-3 whitespace-nowrap"
                  >
                    <span>
                      {language === 'ur'
                        ? DEFAULT_CLEAN_MARQUEE_UR(storeConfig.freeDeliveryThreshold)
                        : sanitizeMarqueeText(storeConfig.topMarqueeText, storeConfig.freeDeliveryThreshold)}
                    </span>
                    <span aria-hidden="true" className="text-[#16a34a] dark:text-[#4ade80] text-xs">
                      •
                    </span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 1. TOP ANNOUNCEMENT BAR */}
      {storeConfig.sections.announcementBar && (
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE_PREMIUM }}
        className="bg-[#054223] text-white text-[12px] py-2 border-b border-white/10"
      >
        <div className="max-w-[980px] mx-auto px-4 flex flex-wrap items-center justify-center sm:justify-end gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-white/95">
            <button onClick={() => openSitePage('track')} className="hover:text-[#facc15] transition-colors cursor-pointer">
              {t.trackOrder}
            </button>
            <span className="text-white/40">|</span>
            <button onClick={() => openSitePage('faq')} className="hover:text-[#facc15] transition-colors cursor-pointer">
              {t.help}
            </button>
            <span className="text-white/40">|</span>
            <button
              onClick={openCustomerPage}
              className="inline-flex items-center gap-1 hover:text-[#facc15] transition-colors cursor-pointer"
            >
              <User className="w-3 h-3" />
              <span>{t.myHub}</span>
            </button>
            <span className="text-white/40">|</span>
            <button
              type="button"
              onClick={() => setLanguage((l) => (l === 'en' ? 'ur' : 'en'))}
              className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10.5px] font-bold cursor-pointer"
            >
              {language === 'en' ? 'اردو' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setIsLampModalOpen(true)}
              aria-label={darkMode ? 'Lights off — open room lamp chain' : 'Lights on — open room lamp chain'}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[#facc15] font-semibold text-[10.5px] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {darkMode ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span>{darkMode ? 'Lights off' : 'Lights on'}</span>
            </button>
            <PWAInstallButton variant="topbar" />
          </div>
        </div>
      </motion.div>
      )}

      {/* 2. MAIN HEADER */}
      <header className="bg-white dark:bg-[#0e1b14] py-2.5 border-b border-gray-100 dark:border-emerald-950 sticky top-0 z-40 shadow-2xs">
        <div className="max-w-[1220px] mx-auto px-4 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
          {/* Logo */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setSearchQuery('');
              goHome();
            }}
            className="flex items-center gap-2 shrink-0"
          >
            <img
              src="/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png"
              alt="Karar Matab"
              className="h-11 sm:h-12 w-auto object-contain rounded-lg mix-blend-multiply dark:mix-blend-normal dark:bg-white dark:px-2 dark:py-0.5"
            />
            <span className="sr-only">Karar Matab</span>
          </a>

          {/* Expandable Circular-Orb-to-Pill Search Bar */}
          <div
            ref={searchWrapperRef}
            className="order-3 sm:order-2 w-full sm:flex-1 sm:max-w-[440px] flex justify-center relative"
          >
            <motion.form
              onSubmit={(e) => {
                e.preventDefault();
                if (!isSearchExpanded) {
                  speakHologramGreeting();
                  setIsSearchHologramOpen(true);
                  return;
                }
                if (searchQuery.trim()) {
                  setIsSearchFocused(false);
                  openSearchPage(searchQuery);
                } else {
                  searchInputRef.current?.focus();
                }
              }}
              initial={false}
              animate={{
                width: isSearchExpanded ? '100%' : 44,
                paddingLeft: isSearchExpanded ? 4 : 0,
                paddingRight: isSearchExpanded ? 10 : 0,
              }}
              transition={{
                duration: 0.4,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{ maxWidth: 440, minWidth: 44, height: 44 }}
              className={`relative flex items-center rounded-full transition-colors duration-300 ${
                isSearchExpanded
                  ? 'bg-white dark:bg-[#13241b] border-[1.5px] border-[#16a34a] dark:border-emerald-500 shadow-[0_4px_18px_rgba(22,163,74,0.14)] ring-2 ring-emerald-500/10'
                  : 'bg-transparent border-[1.5px] border-transparent'
              }`}
            >
              {/* Morphing Circular Search Orb: Search icon when collapsed, Website Logo when expanded */}
              <motion.button
                type="button"
                aria-label={isSearchExpanded ? 'Submit search' : 'Open search'}
                onClick={() => {
                  if (!isSearchExpanded) {
                    speakHologramGreeting();
                    setIsSearchHologramOpen(true);
                  } else if (searchQuery.trim()) {
                    setIsSearchFocused(false);
                    openSearchPage(searchQuery);
                  } else {
                    searchInputRef.current?.focus();
                  }
                }}
                whileHover={{ scale: isSearchExpanded ? 1.05 : 1.08 }}
                whileTap={{ scale: 0.94 }}
                animate={{
                  width: isSearchExpanded ? 34 : 44,
                  height: isSearchExpanded ? 34 : 44,
                }}
                transition={{
                  duration: 0.35,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`shrink-0 rounded-full flex items-center justify-center cursor-pointer transition-shadow duration-300 ${
                  isSearchExpanded
                    ? 'p-[2px] bg-gradient-to-br from-[#16a34a] via-[#0c7a2c] to-[#054223] shadow-[0_4px_14px_rgba(7,77,27,0.28)] hover:shadow-[0_6px_18px_rgba(22,163,74,0.4)]'
                    : 'bg-gradient-to-br from-[#16a34a] via-[#0c7a2c] to-[#054223] text-white shadow-[0_4px_14px_rgba(7,77,27,0.34)] hover:shadow-[0_6px_18px_rgba(22,163,74,0.42)]'
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isSearchExpanded ? (
                    <motion.span
                      key="brand-logo"
                      initial={{ opacity: 0, scale: 0.65, rotate: -18 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      exit={{ opacity: 0, scale: 0.65, rotate: 18 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full h-full rounded-full bg-white flex items-center justify-center overflow-hidden p-1"
                    >
                      <img
                        src="/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png"
                        alt="Karar Matab"
                        className="w-full h-full object-contain"
                      />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="search-icon"
                      initial={{ opacity: 0, scale: 0.65, rotate: 18 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      exit={{ opacity: 0, scale: 0.65, rotate: -18 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="flex items-center justify-center"
                    >
                      <Search className="w-[18px] h-[18px] stroke-[2.3]" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              {/* Expanding Input & Close Button */}
              <AnimatePresence initial={false}>
                {isSearchExpanded && (
                  <motion.div
                    key="expanded-search-fields"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -6 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-center flex-1 min-w-0 gap-1.5 pl-2.5"
                  >
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onFocus={() => setIsSearchFocused(true)}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setIsSearchFocused(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setIsSearchFocused(false);
                          setIsSearchExpanded(false);
                        }
                      }}
                      placeholder={t.searchPlaceholder}
                      aria-label="Search for products"
                      className="flex-1 min-w-0 bg-transparent text-[13.5px] text-gray-800 dark:text-white placeholder:text-gray-400 dark:placeholder:text-emerald-300/50 focus:outline-none"
                    />
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => {
                        setIsSearchFocused(false);
                        setIsHeaderVoiceAIModalOpen(true);
                      }}
                      title="3D Holographic Voice AI"
                      aria-label="Open 3D Holographic Voice AI"
                      className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer shrink-0 transition-all bg-sky-500/15 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 hover:bg-sky-500 hover:text-white border border-sky-400/35"
                    >
                      <Mic className="w-3.5 h-3.5" />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.12 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => {
                        if (searchQuery.trim()) {
                          setSearchQuery('');
                          searchInputRef.current?.focus();
                        } else {
                          setIsSearchFocused(false);
                          setIsSearchExpanded(false);
                        }
                      }}
                      aria-label={searchQuery.trim() ? 'Clear search text' : 'Close search'}
                      className="w-6 h-6 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-emerald-900/50 cursor-pointer shrink-0 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.form>

            {/* Instant Search Dropdown */}
            <AnimatePresence>
            {isSearchExpanded && isSearchFocused && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.99 }}
                transition={{ duration: 0.18, ease: EASE_PREMIUM }}
                className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-800 shadow-xl z-50 overflow-hidden max-h-[420px] overflow-y-auto"
              >

                {searchQuery.trim() === '' ? (
                  <div className="p-3">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-emerald-300/80 uppercase tracking-wide mb-2">
                      Popular Searches
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Pure Shilajit',
                        'Herbal Capsules',
                        'Amla Powder',
                        'Neem Powder',
                        'Moringa Powder',
                        'Majoon e Ajeeb',
                      ].map((term) => (
                        <button
                          key={term}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setSearchQuery(term);
                            setIsSearchFocused(false);
                            openSearchPage(term);
                          }}
                          className="text-xs px-2.5 py-1 rounded-full bg-[#eef8eb] dark:bg-emerald-900/60 text-[#074d1b] dark:text-emerald-200 font-semibold hover:bg-[#074d1b] hover:text-white transition-colors cursor-pointer"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="p-4 text-xs text-gray-500 dark:text-emerald-200/80 text-center space-y-2">
                    <p>No herbal product found for &ldquo;{searchQuery}&rdquo;.</p>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setIsSearchFocused(false);
                        openSearchPage(searchQuery);
                      }}
                      className="text-[#074d1b] dark:text-[#facc15] font-bold hover:underline cursor-pointer"
                    >
                      Open Search Page →
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="divide-y divide-gray-100 dark:divide-emerald-900/50">
                      {filteredProducts.map((product) => (
                        <div
                          key={`drop-${product.id}`}
                          className="flex items-center justify-between gap-2.5 px-3 py-2 hover:bg-[#f3fbf1] dark:hover:bg-emerald-900/30 transition-colors"
                        >
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setSearchQuery(product.name);
                              setIsSearchFocused(false);
                              runAfterSearchScan(product.name, () => openProductPage(product));
                            }}
                            className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-10 h-10 object-contain rounded border border-gray-100 bg-white p-0.5 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{product.name}</p>
                                {product.badge && (
                                  <span className="bg-[#e61610] text-white text-[8.5px] font-bold px-1.5 py-0.5 rounded-full leading-none shrink-0">
                                    {product.badge}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-gray-500 dark:text-emerald-300/70 tabular-nums">
                                {product.category} · <strong className="text-[#054223] dark:text-[#facc15]">{formatStorePrice(product.price, storeConfig.currency)}</strong>
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleAddToCart(product)}
                            className="bg-[#074d1b] hover:bg-[#053b14] text-white text-[10.5px] font-bold px-2.5 py-1 rounded shrink-0 cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setIsSearchFocused(false);
                        openSearchPage(searchQuery);
                      }}
                      className="w-full py-2.5 px-3 bg-[#f4fbf1] dark:bg-emerald-950/60 hover:bg-[#e8f5e3] border-t border-gray-100 dark:border-emerald-900 text-xs font-bold text-[#074d1b] dark:text-[#facc15] text-center transition-colors cursor-pointer"
                    >
                      View all {filteredProducts.length} result{filteredProducts.length === 1 ? '' : 's'} on page →
                    </button>
                  </div>
                )}
              </motion.div>
            )}
            </AnimatePresence>
          </div>

          {/* Coins (visible once signed in) + Bell + Favourites + Cart + WhatsApp CTA */}
          <div className="order-2 sm:order-3 flex flex-wrap justify-end lg:flex-nowrap items-center gap-2 sm:gap-2 shrink-0">
            {/* Accumulating Coins Balance Pill (opens Daily Reward & Owner Vault) */}
            {user && (
              <div className="relative flex items-center justify-center">
                <motion.button
                  key={`header-coins-${coinPulseCount}`}
                  type="button"
                  initial={coinPulseCount > 0 ? { scale: 1.14 } : false}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setIsDailyRewardOpen(true)}
                  aria-label={`Karar Coins balance: ${coinWallet.coins} coins`}
                  title="Daily Reward & Owner Coin Balance"
                  className="relative h-9 px-2.5 rounded-full bg-amber-50 dark:bg-amber-950/55 border border-amber-300/85 dark:border-amber-600/70 text-[#054223] dark:text-[#fef08a] flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  {coinPulseCount > 0 && (
                    <motion.span
                      key={`coin-ring-${coinPulseCount}`}
                      aria-hidden="true"
                      initial={{ scale: 0.7, opacity: 0.75 }}
                      animate={{ scale: 1.65, opacity: 0 }}
                      transition={{ duration: 0.65, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-full border-2 border-amber-400 pointer-events-none"
                    />
                  )}
                  {!coinWallet.claimedToday && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#16a34a] ring-2 ring-white dark:ring-[#0e1b14] animate-pulse"
                    />
                  )}
                  <GoldCoinEmblem className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
                  <span className="hidden lg:inline text-[11px] font-bold text-amber-800 dark:text-amber-300">
                    Coins
                  </span>
                  <span className="text-xs font-extrabold tabular-nums">
                    {animatedHeaderCoins.toLocaleString()}
                  </span>
                </motion.button>

                <AnimatePresence>
                  {coinGainPop && (
                    <motion.span
                      key={coinGainPop.id}
                      initial={{ opacity: 0, y: 6, scale: 0.75 }}
                      animate={{ opacity: 1, y: -22, scale: 1 }}
                      exit={{ opacity: 0, y: -34, scale: 0.9 }}
                      transition={{ duration: 0.55, ease: EASE_PREMIUM }}
                      className="pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#16a34a] text-white text-[10px] font-black shadow-md whitespace-nowrap z-30"
                    >
                      +{coinGainPop.amount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Real-Time Order Notification Bell Button & Dropdown */}
            <div ref={notifBellWrapperRef} className="relative flex items-center justify-center">
              <motion.button
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => setIsNotifOpen((v) => !v)}
                aria-label="Real-time order notifications"
                className="relative w-10 h-10 rounded-full flex items-center justify-center cursor-pointer group"
              >
                {/* Rotating Purple Conic-Gradient Comet Ring */}
                <span aria-hidden="true" className="karar-comet-ring karar-comet-ring-purple" />

                <span className="relative z-10 flex items-center justify-center">
                  <Bell className="karar-bell-wiggle w-[18px] h-[18px] text-[#1e1b4b] dark:text-[#facc15] stroke-[2]" />
                </span>

                {(() => {
                  const unreadPushCount = pwaUpdate.livePushAlerts.filter((a) => !a.read).length;
                  const unreadCount = orderNotifications.filter((n) => !n.read).length + unreadPushCount;
                  return unreadCount > 0 ? (
                    <motion.span
                      key={unreadCount}
                      initial={{ scale: 0.6 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                      className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#f43f5e] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-xs z-20"
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </motion.span>
                  ) : (
                    <span
                      title="Real-time alerts connected"
                      className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0c1811] z-20"
                    />
                  );
                })()}
              </motion.button>

              <OrderNotificationDropdown
                isOpen={isNotifOpen}
                notifications={orderNotifications}
                appUpdates={pwaUpdate.updatesHistory.map((u) => ({
                  id: u.id,
                  version: u.version,
                  title: u.title,
                  description: u.description,
                  targetUrl: u.targetUrl,
                  publishedAt: u.publishedAt,
                }))}
                unreadUpdatesCount={
                  pwaUpdate.livePushAlerts.filter((a) => !a.read).length +
                  (pwaUpdate.updateAvailable ? 1 : 0)
                }
                isPushSubscribed={isPushSubscribed}
                onTogglePushSubscribe={() => void handleTogglePushSubscribe()}
                onOpenUpdatesPage={(url) => handleNavigateNotificationUrl(url)}
                onMarkUpdatesRead={pwaUpdate.markAllPushAlertsRead}
                currency={storeConfig.currency}
                browserPerm={browserNotifPerm}
                onRequestBrowserPerm={requestBrowserNotifications}
                onMarkAllRead={() =>
                  setOrderNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                }
                onSelectOrder={(oid) => {
                  setPreselectedTrackOrderId(oid);
                  openSitePage('track');
                }}
                onOpenAdminOrders={() => openAdminPage()}
                onClose={() => setIsNotifOpen(false)}
              />
            </div>

            {/* Favourites Pill Button (born from 0 width/scale) + Peek Grid Dropdown */}
            <div ref={favBtnRef} className="relative flex items-center justify-center">
              <AnimatePresence>
                {savedProducts.length > 0 && (
                  <motion.div
                    key="fav-pill-wrap"
                    initial={{ width: 0, scale: 0, opacity: 0 }}
                    animate={{ width: 'auto', scale: 1, opacity: 1 }}
                    exit={{ width: 0, scale: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="relative overflow-visible"
                  >
                    <motion.button
                      key={`fav-btn-${favLandPulse}`}
                      initial={favLandPulse > 0 ? { scaleX: 1.09, scaleY: 0.9 } : false}
                      animate={{ scaleX: 1, scaleY: 1 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.93 }}
                      type="button"
                      onClick={() => {
                        if (favPeekAutoCloseRef.current) clearTimeout(favPeekAutoCloseRef.current);
                        setIsFavPeekOpen((v) => !v);
                      }}
                      aria-label="Favourites"
                      aria-expanded={isFavPeekOpen}
                      className="relative h-9 px-2.5 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-300/80 dark:border-amber-700/70 text-[#0c4a22] dark:text-[#facc15] flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      {favLandPulse > 0 && (
                        <motion.span
                          key={`fav-burst-${favLandPulse}`}
                          aria-hidden="true"
                          initial={{ scale: 0.4, opacity: 0.65 }}
                          animate={{ scale: 1.55, opacity: 0 }}
                          transition={{ duration: 0.55, ease: 'easeOut' }}
                          className="absolute inset-0 rounded-full border-2 border-amber-400 pointer-events-none"
                        />
                      )}
                      <Heart className="w-4 h-4 fill-rose-500 text-rose-500 shrink-0" />
                      <span className="text-xs font-extrabold tabular-nums">
                        <RollingBadgeCount value={savedProducts.length} />
                      </span>
                    </motion.button>

                    {/* Peek Grid Dropdown (1 to 4 pieces) */}
                    <AnimatePresence>
                      {isFavPeekOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -8, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -4, scale: 0.96 }}
                          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute right-0 top-full mt-2 w-60 bg-white dark:bg-[#0e1b14] rounded-2xl border border-gray-200 dark:border-emerald-800 shadow-2xl p-3 z-50"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-extrabold text-gray-800 dark:text-gray-100 uppercase tracking-wide">
                              Favourites ({savedProducts.length}{' '}
                              {savedProducts.length === 1 ? 'piece' : 'pieces'})
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setIsFavPeekOpen(false);
                                openCustomerPage();
                              }}
                              className="text-[11px] font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                            >
                              View all
                            </button>
                          </div>
                          <div
                            className={`grid gap-2 ${
                              savedProducts.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                            }`}
                          >
                            {savedProducts.slice(0, 4).map((favItem, idx) => (
                              <motion.button
                                key={`peek-${favItem.id}`}
                                type="button"
                                initial={{ scale: 0.86, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{
                                  type: 'spring',
                                  stiffness: 380,
                                  damping: 20,
                                  delay: 0.04 + idx * 0.05,
                                }}
                                onClick={() => {
                                  setIsFavPeekOpen(false);
                                  openProduct(favItem);
                                }}
                                className="rounded-xl border border-gray-100 dark:border-emerald-900 bg-[#fafafa] dark:bg-[#13241b] p-2 hover:border-[#074d1b] transition-colors flex flex-col items-center text-center cursor-pointer"
                              >
                                <img
                                  src={favItem.image}
                                  alt={favItem.name}
                                  className="h-12 object-contain mb-1"
                                />
                                <span className="text-[10px] font-bold text-gray-800 dark:text-gray-200 line-clamp-1">
                                  {favItem.name}
                                </span>
                              </motion.button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Shopping Cart Button with Crisp Rotating Emerald Conic-Gradient Ring */}
            <div className="relative flex items-center justify-center">
              <motion.button
                ref={cartBtnRef}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => openCartPage()}
                aria-label="Open shopping cart page"
                className="relative w-10 h-10 rounded-full flex items-center justify-center cursor-pointer group"
              >
                {/* Rotating Emerald Conic-Gradient Comet Ring */}
                <span aria-hidden="true" className="karar-comet-ring karar-comet-ring-emerald" />

                {cartLandPulse > 0 && (
                  <>
                    <motion.span
                      key={`cart-burst-emerald-${cartLandPulse}`}
                      aria-hidden="true"
                      initial={{ scale: 0.45, opacity: 0.85 }}
                      animate={{ scale: 1.75, opacity: 0 }}
                      transition={{ duration: 0.62, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-full border-2 border-[#19b34a] pointer-events-none"
                    />
                    <motion.span
                      key={`cart-burst-gold-${cartLandPulse}`}
                      aria-hidden="true"
                      initial={{ scale: 0.6, opacity: 0.7 }}
                      animate={{ scale: 2.05, opacity: 0 }}
                      transition={{ duration: 0.7, delay: 0.06, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-full border border-[#facc15] pointer-events-none"
                    />
                  </>
                )}

                <motion.span
                  key={`cart-squash-${cartLandPulse}`}
                  initial={cartLandPulse > 0 ? { scale: 0.76, rotate: -14, y: 2 } : false}
                  animate={
                    cartLandPulse > 0
                      ? {
                          scale: [0.76, 1.3, 0.9, 1.08, 1],
                          rotate: [0, -12, 10, -4, 0],
                          y: [2, -3, 0, -1, 0],
                        }
                      : { scale: 1, rotate: 0, y: 0 }
                  }
                  transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 flex items-center justify-center"
                >
                  <ShoppingCart className="w-[18px] h-[18px] text-[#0c4a22] dark:text-[#facc15] stroke-[2]" />
                </motion.span>
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#054223] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-xs z-20 border border-white dark:border-[#0b1610]">
                  <RollingBadgeCount value={totalCartCount} />
                </span>
              </motion.button>
            </div>

            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => openSitePage('track')}
              aria-label="Track Package"
              title="Track Package"
              className="btn-sheen hidden md:inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#054223] hover:bg-[#074d1b] border border-emerald-700/50 text-white cursor-pointer shadow-xs shrink-0"
            >
              <Truck className="w-[18px] h-[18px] text-[#facc15]" />
            </motion.button>

            <div className="flex items-center gap-1.5 pl-1 shrink-0">
              {user ? (
                <button
                  type="button"
                  onClick={() => openCustomerPage()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#054223] text-[#facc15] font-bold text-[12px] whitespace-nowrap hover:bg-[#074d1b] transition-colors cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{language === 'ur' ? 'میرا اکاؤنٹ' : 'My Account'}</span>
                  <span className="hidden xl:inline text-emerald-100/90 font-semibold max-w-[96px] truncate">
                    · {user.name}
                  </span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => openSitePage('login')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#054223]/25 dark:border-emerald-700 text-[#054223] dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950 font-bold text-[12px] whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{t.login}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openSitePage('signup')}
                    className="px-2.5 py-1.5 rounded-md bg-[#dcb555] hover:bg-[#e5bf60] text-[#142611] font-extrabold text-[12px] whitespace-nowrap shadow-xs transition-colors cursor-pointer"
                  >
                    {t.signUp}
                  </button>
                </>
              )}
              <select
                aria-label="Currency"
                value={storeConfig.currency}
                onChange={(e) =>
                  setStoreConfig((prev) => ({
                    ...prev,
                    currency: e.target.value as 'PKR' | 'USD' | 'AED',
                  }))
                }
                className="bg-[#054223] text-[#facc15] font-bold text-[12px] px-2 py-1.5 rounded-md border border-emerald-700/60 cursor-pointer focus:outline-none"
              >
                <option value="PKR">PKR</option>
                <option value="USD">USD</option>
                <option value="AED">AED</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* 3. SUB-NAVIGATION BAR + MEGA MENU */}
      <nav
        className="bg-[#0d4834] text-white text-[13px] border-b border-[#6b6d2e]/60 relative"
        onMouseLeave={() => setMegaMenuOpen(false)}
      >
        <div className="max-w-[980px] mx-auto px-4 flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-5">
          <button
            type="button"
            onClick={() =>
              triggerGlassSplash(
                { id: 'nav-categories', name: 'All Categories', iconType: 'nav-categories' },
                () => setMegaMenuOpen(true)
              )
            }
            onMouseEnter={() => setMegaMenuOpen(true)}
            className="py-2 inline-flex items-center gap-1 text-[#facc15] font-bold hover:text-white whitespace-nowrap cursor-pointer"
          >
            <span>All Categories</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${megaMenuOpen ? 'rotate-180' : ''}`} />
          </button>
          {[
            { id: 'Herbal Remedies', label: t.herbalRemedies, tag: '[HOT]', tagClass: 'text-[#d96a53]' },
            { id: 'Jari Bootiyan', label: t.jariBootiyan, tag: '[NEW]', tagClass: 'text-[#a3cf62]' },
            { id: 'Custom Baskets', label: t.customBaskets, tag: '[BUILD YOURS]', isGoldBlock: true },
            { id: 'Combo Deals', label: t.comboDeals, tag: '[SAVE 30%]', tagClass: 'text-[#a3cf62]' },
            { id: 'Affiliate Store', label: language === 'ur' ? 'افلیئیٹ اسٹور' : 'Affiliate Store', tag: '[GLOBAL]', tagClass: 'text-[#facc15]' },
            { id: 'Videos', label: t.dealVideos, tag: '[NEW]', tagClass: 'text-[#facc15]' },
            { id: 'Hakeem Consult', label: t.hakeemConsult, tag: '[FREE]', tagClass: 'text-[#a3cf62]' },
            { id: 'Blog', label: t.blog },
          ].map((item) => {
            if (item.isGoldBlock) {
              return (
                <motion.button
                  key={item.id}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleNavClick(item.id)}
                  className="btn-sheen bg-[#dcb555] hover:bg-[#e5bf60] text-[#1c2312] font-semibold px-3.5 py-2 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <span>{item.label}</span>{' '}
                  <span className="font-bold">{item.tag}</span>
                </motion.button>
              );
            }
            const isSelected = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`relative py-2 whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected ? 'text-[#facc15] font-semibold' : 'text-white/95 hover:text-[#facc15] font-medium'
                }`}
              >
                <span>{item.label}</span>
                {item.tag && <span className={`ml-1 font-semibold ${item.tagClass}`}>{item.tag}</span>}
                {isSelected && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#facc15] rounded-full"
                  />
                )}
              </button>
            );
          })}
          {(storeConfig.customSections || [])
            .filter((sec) => sec.isVisible && sec.showInNavbar !== false)
            .map((sec) => {
              const navKey = `custom:${sec.id}`;
              const isSelected = activeNav === navKey;
              return (
                <button
                  key={`nav-custom-${sec.id}`}
                  type="button"
                  onClick={() => {
                    setActiveNav(navKey);
                    triggerGlassSplash(
                      { id: navKey, name: sec.title, iconType: 'nav-custom' },
                      () => goHome(`custom-sec-${sec.id}`)
                    );
                  }}
                  className={`relative py-2 whitespace-nowrap transition-colors cursor-pointer ${
                    isSelected ? 'text-[#facc15] font-semibold' : 'text-white/95 hover:text-[#facc15] font-medium'
                  }`}
                >
                  <span>{sec.title}</span>
                  {sec.badgeText && sec.badgeText.length <= 14 && (
                    <span className="ml-1 font-semibold text-[#a3cf62]">[{sec.badgeText}]</span>
                  )}
                  {isSelected && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#facc15] rounded-full"
                    />
                  )}
                </button>
              );
            })}
        </div>

        <AnimatePresence>
          {megaMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_PREMIUM }}
              className="absolute left-0 right-0 top-full bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-gray-100 border-b border-gray-200 dark:border-emerald-900 shadow-xl z-40"
            >
              <div className="max-w-[980px] mx-auto px-4 py-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {liveCategories.map((cat) => {
                  const sample = catalog.filter((p) => p.category === cat.name).slice(0, 2);
                  return (
                    <div
                      key={`mega-${cat.id}`}
                      className="p-3 rounded-xl bg-[#f7f9f7] dark:bg-[#13241b] border border-gray-200 dark:border-emerald-900/70 space-y-2"
                    >
                      <button
                        type="button"
                        onClick={() => openCategoryPage(cat.name)}
                        className="text-xs font-extrabold text-[#054223] dark:text-[#facc15] hover:underline text-left cursor-pointer block"
                      >
                        {cat.name} →
                      </button>
                      <div className="space-y-1">
                        {sample.map((p) => (
                          <button
                            key={`mega-p-${p.id}`}
                            type="button"
                            onClick={() => openProductPage(p)}
                            className="block text-[11px] text-gray-600 dark:text-gray-300 hover:text-[#074d1b] dark:hover:text-white truncate text-left w-full cursor-pointer"
                          >
                            • {p.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
        </>
      )}

      <AnimatePresence mode="wait">
      <motion.div
        key={activeRouteKey}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.28, ease: EASE_PREMIUM }}
        className="flex-1 flex flex-col"
      >
      {activePaymentPage ? (
        <OnlinePaymentPage
          draft={paymentDraft}
          cartItems={cart}
          currency={storeConfig.currency}
          wcActive={wcActive}
          wcPaymentMethods={wcPaymentMethods}
          onBackToStore={() => goHome()}
          onBackToCart={() => openCartPage()}
          onPlaceOrder={handlePlaceOrder}
          onTrackOrder={() => openSitePage('track')}
          onNotify={showToast}
        />
      ) : activeAdminPage ? (
        <AdminDashboardPage
          catalog={catalog}
          storeConfig={storeConfig}
          user={user}
          authToken={authToken}
          onLogin={(loggedUser, token) =>
            handleAuthenticatedUser(loggedUser, token, `Signed in to Admin Panel as ${loggedUser.name}`)
          }
          onLogout={async () => {
            if (authToken) {
              try {
                await fetch('/api/auth/logout', {
                  method: 'POST',
                  headers: { Authorization: `Bearer ${authToken}` },
                });
              } catch {}
            }
            if (supabase) {
              try {
                await supabase.auth.signOut();
              } catch {}
            }
            resetAuthenticatedUserState();
            showToast('Signed out from Admin Panel.');
          }}
          onRefreshCatalog={refreshCatalog}
          onRefreshCategories={refreshCategories}
          onRefreshReviews={refreshReviews}
          onUpdateConfig={(nextCfg) => setStoreConfig(nextCfg)}
          blogs={blogs}
          onAddBlog={handleAddBlog}
          onSaveBlog={handleSaveBlog}
          onDeleteBlog={handleDeleteBlog}
          onBackHome={() => goHome()}
          onNotify={showToast}
          liveOrders={orders}
          ownerCoins={ownerCoins}
          ownerClaimedToday={ownerClaimedToday}
          ownerStreakDay={ownerStreakDay}
          onOpenDailyReward={() => setIsDailyRewardOpen(true)}
          browserNotifPerm={browserNotifPerm}
          onRequestBrowserNotifications={requestBrowserNotifications}
          onOpenPublicUpdates={openUpdatesPage}
          affiliateProducts={affiliateProducts}
          onUpdateAffiliateProducts={(next) => {
            setAffiliateProducts(next);
            setStoreConfig((prev) => ({
              ...prev,
              affiliateProducts: next,
            }));
          }}
          onOpenPublicAffiliatePage={() =>
            openAffiliateStoreWithFilter({ country: 'All', category: 'All' })
          }
        />
      ) : activeUpdatesPage ? (
        <UpdatesPage
          currentVersion={pwaUpdate.currentVersion}
          updates={pwaUpdate.updatesHistory}
          updateAvailable={pwaUpdate.updateAvailable}
          isUpdating={pwaUpdate.isUpdating}
          userEmail={user?.email}
          onCheckForUpdate={pwaUpdate.checkForUpdate}
          onApplyUpdate={() => void pwaUpdate.applyUpdate()}
          onNavigateUrl={(url) => handleNavigateNotificationUrl(url)}
          onBackHome={() => goHome()}
          onNotify={showToast}
        />
      ) : activeCustomerPage ? (
        <CustomerDashboardPage
          orders={orders}
          savedProducts={savedProducts}
          recentlyViewedProducts={recentlyViewedProducts}
          currency={storeConfig.currency}
          user={user}
          coinWallet={coinWallet}
          onOpenDailyReward={() => setIsDailyRewardOpen(true)}
          onMoveSavedToCart={handleMoveSavedToCart}
          onToggleSave={handleToggleSaveProduct}
          onOpenProduct={(p) => openProductPage(p)}
          onTrackOrder={(orderId) => {
            setPreselectedTrackOrderId(orderId || null);
            openSitePage('track');
          }}
          onBackHome={() => goHome()}
          onOpenAuth={(mode) => openSitePage(mode === 'register' ? 'signup' : 'login')}
          onLogout={async () => {
            await handleCustomerLogout(false);
            goHome();
          }}
          onLogoutAllDevices={async () => {
            await handleCustomerLogout(true);
            goHome();
          }}
          wcProfile={wcCustomerProfile}
          onWcProfileUpdated={(profile) => {
            wcCustomerProfileRef.current = profile;
            setWcCustomerProfile(profile);
            setUser({ name: profile.name, email: profile.email });
          }}
          onRefreshOrders={wcActive || authToken || wcCustomerProfile ? () => refreshWcCustomerOrders() : undefined}
          wcOrdersNote={wcActive ? wcOrdersNote : null}
          onNotify={showToast}
        />
      ) : activeCartPage ? (
        <CartPage
          items={cart}
          orders={orders}
          savedItems={savedProducts}
          catalog={catalogWithReviews}
          currency={storeConfig.currency}
          taxRatePercent={storeConfig.taxRatePercent}
          freeDeliveryThreshold={storeConfig.freeDeliveryThreshold}
          standardShippingFee={storeConfig.standardShippingFee}
          justAddedProductName={lastAddedCartItemName}
          onDismissJustAdded={() => setLastAddedCartItemName(null)}
          wcActive={wcActive}
          wcCartTotals={wcCartTotals}
          wcAppliedCoupons={wcAppliedCoupons}
          onApplyWcCoupon={wcActive ? handleApplyWcCoupon : undefined}
          onRemoveWcCoupon={wcActive ? handleRemoveWcCoupon : undefined}
          onUpdateQty={handleUpdateQty}
          onRemove={handleRemoveFromCart}
          onAddToCart={(p, sourceRect) => handleAddToCart(p, 1, undefined, sourceRect)}
          onToggleSaveProduct={handleToggleSaveProduct}
          onMoveSavedToCart={handleMoveSavedToCart}
          onOpenProduct={(p) => openProductPage(p)}
          onBackHome={() => goHome()}
          onProceedToCheckout={(promo) => {
            setSyncedPromoCode(promo || null);
            setOpenToCheckoutSignal((n) => n + 1);
            setIsCartOpen(true);
          }}
          onOpenOnlineSend={(ctx) => setOnlineModalContext(ctx)}
          onTrackOrder={(oid) => {
            setPreselectedTrackOrderId(oid || null);
            openSitePage('track');
          }}
          onNotify={showToast}
        />
      ) : activeCategoryPage ? (
        <CategoryPage
          categoryName={activeCategoryPage}
          catalog={catalogWithReviews}
          categories={liveCategories}
          currency={storeConfig.currency}
          savedProductIds={savedProducts.map((p) => p.id)}
          onBackHome={() => goHome()}
          onSelectCategory={(name) => openCategoryPage(name)}
          onOpenProduct={openProduct}
          onAddToCart={(p, sourceRect) => handleAddToCart(p, 1, undefined, sourceRect)}
          onBuyNow={(p, sourceRect) => handleBuyNow(p, 1, undefined, undefined, sourceRect)}
          onToggleSave={handleToggleSaveProduct}
          onBookRemedy={() => openSitePage('consult')}
          onOpenOnlineSend={(ctx) => setOnlineModalContext(ctx)}
        />
      ) : activeProductPage ? (
        <ProductDetailPage
          product={catalogWithReviews.find((p) => p.id === activeProductPage.id) || activeProductPage}
          catalog={catalogWithReviews}
          recentlyViewedProducts={recentlyViewedProducts}
          currency={storeConfig.currency}
          savedProductIds={savedProducts.map((p) => p.id)}
          sharedReviews={reviews}
          onBackHome={() => goHome()}
          onOpenCategory={(name) => openCategoryPage(name)}
          onOpenProduct={(p) => openProductPage(p)}
          onAddToCart={(p, qty, variantNote, sourceRect) => handleAddToCart(p, qty, variantNote, sourceRect)}
          onBuyNow={handleBuyNow}
          onToggleSave={handleToggleSaveProduct}
          onOpenOnlineSend={(ctx) => setOnlineModalContext(ctx)}
          onReviewAdded={refreshReviews}
          onNotify={showToast}
        />
      ) : activeSearchPageQuery !== null ? (
        <SearchResultsPage
          query={activeSearchPageQuery}
          catalog={catalogWithReviews}
          categories={liveCategories}
          currency={storeConfig.currency}
          lang={language}
          savedProductIds={savedProducts.map((p) => p.id)}
          onSearchSubmit={(newQ, skipScan) => {
            setSearchQuery(newQ);
            openSearchPage(newQ, skipScan);
          }}
          onBackHome={() => {
            setSearchQuery('');
            goHome();
          }}
          onOpenProduct={(p) => openProductPage(p)}
          onAddToCart={(p, qty, variantNote, sourceRect) =>
            handleAddToCart(p, qty || 1, variantNote, sourceRect)
          }
          onToggleSave={handleToggleSaveProduct}
        />
      ) : isStandaloneAuthPage ? (
        <AuthPortalPage
          initialMode={activeSitePage === 'signup' ? 'register' : 'login'}
          user={user}
          orders={orders}
          wcActive={wcActive}
          onLogin={(loggedUser, token, wcProfile) => {
            handleAuthenticatedUser(
              loggedUser,
              token,
              `Welcome, ${loggedUser.name}!`,
              wcProfile
            );
            openCustomerPage();
          }}
          onLogout={() => void handleCustomerLogout(false)}
          onBackHome={() => goHome()}
          onOpenCustomerHub={() => openCustomerPage()}
          onTrackOrders={() => openSitePage('track')}
        />
      ) : activeSitePage === 'affiliate-store' || activeSitePage === 'affiliate-products' ? (
        <AffiliateStorePage
          affiliateProducts={affiliateProducts}
          currency={storeConfig.currency}
          lang={language}
          initialCountry={affiliateInitialCountry}
          initialCategory={affiliateInitialCategory}
          onBackHome={() => goHome()}
        />
      ) : activeSitePage ? (
        <SitePages
          page={activeSitePage}
          catalog={catalog}
          categories={liveCategories}
          currency={storeConfig.currency}
          dealMediaItems={storeConfig.dealMediaItems || DEFAULT_DEAL_MEDIA_ITEMS}
          orders={orders}
          user={user}
          initialTrackOrderId={preselectedTrackOrderId}
          blogs={blogs}
          hakeemProfile={storeConfig.hakeemProfile}
          whatsappNumber={storeConfig.whatsappNumber || '+92 309 7668510'}
          onLogin={(loggedUser, token) =>
            handleAuthenticatedUser(loggedUser, token, `Welcome, ${loggedUser.name}!`)
          }
          onLogout={() => void handleCustomerLogout(false)}
          onBackHome={() => goHome()}
          onNavigatePage={(p) => openSitePage(p)}
          onOpenCategory={(name) => openCategoryPage(name)}
          onOpenProduct={openProduct}
          onAddToCart={(p, sourceRect) => handleAddToCart(p, 1, undefined, sourceRect)}
          onAddCustomBasket={handleAddCustomBasket}
          onOpenOnlineSend={(ctx) => setOnlineModalContext(ctx)}
        />
      ) : (
        <>
      {/* 4. HERO CAROUSEL BANNER */}
      {storeConfig.sections.hero && (
      <section
        onMouseEnter={() => setIsHeroPaused(true)}
        onMouseLeave={() => setIsHeroPaused(false)}
        className="relative overflow-hidden bg-gradient-to-r from-[#023815] via-[#055821] to-[#023b16] text-white"
      >
        {/* Animated Organic Botanical Backdrop */}
        <AmbientBotanicalBackdrop variant="hero" />

        {/* Auto-changing herbal slide images on right side with zoom-forward entrance & smooth crossfade */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: ZOOM_FORWARD_DURATION,
            delay: heroInitialDelayMs / 1000 + 0.34,
            ease: EASE_ZOOM_OUT,
          }}
          className="pointer-events-none absolute inset-y-0 right-0 w-[56%] hidden md:block overflow-hidden"
        >
          {HERO_SLIDES.map((slide, idx) => (
            <motion.div
              key={slide.id}
              initial={false}
              animate={{
                opacity: idx === heroIndex ? 1 : 0,
                scale: idx === heroIndex ? 1 : 1.06,
              }}
              transition={{ duration: 0.85, ease: EASE_PREMIUM }}
              className="absolute inset-0 flex justify-end"
            >
              <img
                src={slide.image}
                alt={`${slide.titleTop} ${slide.titleHighlight}`}
                className="h-full w-full object-cover object-center"
                style={{
                  maskImage: 'linear-gradient(to right, transparent 0%, black 22%, black 100%)',
                  WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 22%, black 100%)',
                }}
              />
            </motion.div>
          ))}
        </motion.div>

        {/* Carousel Arrows */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            setHeroInitialDelayMs(0);
            setHeroIndex((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
          }}
          aria-label="Previous slide"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            setHeroInitialDelayMs(0);
            setHeroIndex((i) => (i + 1) % HERO_SLIDES.length);
          }}
          aria-label="Next slide"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </motion.button>

        {/* Hero Inner Content with Staggered Zoom-Forward Reveal */}
        <div className="max-w-[980px] mx-auto px-12 sm:px-16 py-8 sm:py-10 relative z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: EASE_ZOOM_OUT }}
              className="max-w-[565px]"
            >
              <div className="flex items-center gap-4 sm:gap-5">
                <motion.div
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    duration: ZOOM_FORWARD_DURATION,
                    delay: heroInitialDelayMs / 1000,
                    ease: EASE_ZOOM_OUT,
                  }}
                >
                  <LineworkHeroTitle
                    titleTop={currentSlide.titleTop}
                    titleHighlight={currentSlide.titleHighlight}
                    slideKey={currentSlide.id}
                    initialDelayMs={heroInitialDelayMs}
                  />
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, scale: 0.85, rotate: -10 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.25, ease: 'easeIn' } }}
                  transition={{
                    duration: ZOOM_FORWARD_DURATION,
                    delay: heroInitialDelayMs / 1000 + 0.14,
                    ease: EASE_ZOOM_OUT,
                  }}
                >
                  <motion.div
                    animate={{ scale: [1, 1.04, 1] }}
                    transition={{
                      scale: {
                        duration: 3.5,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: heroInitialDelayMs / 1000 + 1.35,
                      },
                    }}
                  >
                    <ScallopedDiscountBadge
                      topText={currentSlide.badgeTop}
                      mainText={currentSlide.badgeMain}
                      bottomText={currentSlide.badgeBottom}
                    />
                  </motion.div>
                </motion.div>
              </div>

              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: heroInitialDelayMs / 1000 + 0.18, ease: EASE_PREMIUM }}
                className="mt-3 text-xs sm:text-sm text-emerald-50/90 max-w-[460px] leading-relaxed"
              >
                {t.heroSubtitle}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  duration: ZOOM_FORWARD_DURATION,
                  delay: heroInitialDelayMs / 1000 + 0.26,
                  ease: EASE_ZOOM_OUT,
                }}
                className="mt-5 flex flex-wrap items-center gap-3 origin-left"
              >
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => openSitePage('deals')}
                  className="btn-sheen bg-[#dcb555] hover:bg-[#c59b38] text-[#142611] font-extrabold text-[14px] px-5 py-2.5 rounded-md inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <span>{language === 'ur' ? t.shopNow : currentSlide.primaryCta}</span>
                  <span aria-hidden="true">{language === 'ur' ? '←' : '→'}</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => openSitePage('consult')}
                  className="btn-sheen bg-[#06381a]/90 hover:bg-[#0b5428] text-white border border-white/60 font-semibold text-[14px] px-5 py-2.5 rounded-md cursor-pointer shadow-xs"
                >
                  {language === 'ur' ? t.consultHakeemCta : currentSlide.secondaryCta}
                </motion.button>
              </motion.div>
            </motion.div>
          </AnimatePresence>

          {/* Bottom Dots */}
          <div className="flex items-center justify-center gap-2 mt-4">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => {
                  setHeroInitialDelayMs(0);
                  setHeroIndex(idx);
                }}
                aria-label={`Slide ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === heroIndex ? 'w-6 bg-[#facc15]' : 'w-2.5 bg-white/85 hover:bg-white'
                }`}
              />
            ))}
          </div>
        </div>
      </section>
      )}

      {/* SHOP BY HEALTH CONCERN QUICK STRIP */}
      <ConcernsQuickStrip
        lang={language}
        onOpenConcern={({ category, searchQuery: q }) => {
          if (category && liveCategories.some((c) => c.name === category)) {
            openCategoryPage(category);
          } else if (q) {
            openSearchPage(q);
          } else {
            openSitePage('deals');
          }
        }}
      />

      {/* 5. SHOP BY HEALTH CATEGORY */}
      {storeConfig.sections.categories && (
      <ScrollRevealSection className="relative overflow-hidden bg-white dark:bg-[#0e1b14] py-6">
        <AmbientBotanicalBackdrop variant="soft" />
        <div className="relative z-10 max-w-[980px] mx-auto px-4">
          <h2 className="section-heading-lines font-display font-bold text-[20px] sm:text-[23px] text-gray-900 dark:text-white text-center">
            <MaskedTextReveal>{t.shopByCategory}</MaskedTextReveal>
          </h2>

          <StaggerGrid
            className="grid grid-cols-3 sm:grid-cols-6 gap-4 max-w-[900px] mx-auto mt-5"
          >
            {liveCategories.map((cat, idx) => {
              const isActive = activeCategory === cat.name;
              const isHovered = hoveredCategoryIdx === idx;
              const isAutoSpotlight =
                hoveredCategoryIdx === null && !activeCategory && spotlightCategoryIdx === idx;
              const isHighlighted = isActive || isHovered || isAutoSpotlight;
              const resolvedIconType = cat.iconType || inferCategoryIconType(cat);

              return (
                <StaggerItem key={cat.id}>
                  <motion.button
                    type="button"
                    onMouseEnter={() => setHoveredCategoryIdx(idx)}
                    onMouseLeave={() => setHoveredCategoryIdx((cur) => (cur === idx ? null : cur))}
                    onFocus={() => setHoveredCategoryIdx(idx)}
                    onBlur={() => setHoveredCategoryIdx((cur) => (cur === idx ? null : cur))}
                    animate={{
                      y: isHighlighted ? -7 : [0, -3, 0],
                      scale: isHighlighted ? 1.05 : 1,
                    }}
                    transition={
                      isHighlighted
                        ? { type: 'spring', stiffness: 320, damping: 20 }
                        : {
                            y: {
                              duration: 3.1,
                              repeat: Infinity,
                              repeatType: 'mirror',
                              ease: 'easeInOut',
                              delay: idx * 0.28,
                            },
                            scale: { duration: 0.25 },
                          }
                    }
                    whileHover={{
                      y: -11,
                      scale: 1.09,
                      rotate: [-0.8, 0.8, 0],
                      transition: {
                        y: { type: 'spring', stiffness: 420, damping: 18 },
                        scale: { type: 'spring', stiffness: 420, damping: 18 },
                        rotate: { duration: 0.45, ease: 'easeInOut' },
                      },
                    }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => openCategoryPage(cat.name)}
                    className="group w-full flex flex-col items-center text-center cursor-pointer py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#074d1b] rounded-2xl"
                  >
                    <div className="relative flex items-center justify-center">
                      {/* Pulsing Sonar Ripple Wave on Spotlight / Hover */}
                      {isHighlighted && (
                        <motion.span
                          key={`cat-sonar-${cat.id}-${isHovered ? 'hover' : 'auto'}`}
                          aria-hidden="true"
                          initial={{ scale: 0.92, opacity: 0.58 }}
                          animate={{ scale: 1.44, opacity: 0 }}
                          transition={{ duration: 1.55, repeat: Infinity, ease: 'easeOut' }}
                          className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#22c55e]/70 dark:border-[#facc15]/70"
                        />
                      )}

                      {/* Ambient Emerald-Gold Halo */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute -inset-3 rounded-full bg-[radial-gradient(circle,rgba(22,163,74,0.38),rgba(250,204,21,0.18)_55%,transparent_76%)] blur-md transition-opacity duration-400 ${
                          isHighlighted ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      />

                      {/* Outer Clockwise Dashed Orbital Ring */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute -inset-2 rounded-full border-[1.5px] border-dashed border-[#16a34a]/80 dark:border-[#facc15]/80 transition-all duration-350 motion-reduce:animate-none ${
                          isHighlighted
                            ? 'opacity-100 scale-100 animate-[spin_7s_linear_infinite]'
                            : 'opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 group-hover:animate-[spin_7s_linear_infinite]'
                        }`}
                      />

                      {/* Inner Counter-Clockwise Dotted Gold-Emerald Ring */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute -inset-3 rounded-full border border-dotted border-[#facc15]/80 dark:border-[#4ade80]/75 transition-all duration-400 motion-reduce:animate-none ${
                          isHighlighted
                            ? 'opacity-90 scale-100 animate-[spin_11s_linear_infinite_reverse]'
                            : 'opacity-0 scale-75 group-hover:opacity-90 group-hover:scale-100 group-hover:animate-[spin_11s_linear_infinite_reverse]'
                        }`}
                      />

                      {/* Orbiting Golden Spark Particles when Highlighted */}
                      {isHighlighted && (
                        <motion.span
                          aria-hidden="true"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
                          className="pointer-events-none absolute -inset-2.5 rounded-full motion-reduce:hidden"
                        >
                          <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#facc15] shadow-[0_0_8px_#facc15]" />
                          <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#4ade80] shadow-[0_0_8px_#4ade80]" />
                        </motion.span>
                      )}

                      {/* Category Circle Emblem */}
                      <div
                        className={`relative w-[76px] h-[76px] rounded-full flex items-center justify-center overflow-hidden transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] [--cat-badge-bg:#dde7df] dark:[--cat-badge-bg:#193324] ${
                          isHighlighted
                            ? 'bg-gradient-to-br from-[#0f5a2e] via-[#072d18] to-[#021209] text-[#facc15] [--cat-badge-bg:#072d18] ring-2 ring-[#facc15] ring-offset-2 ring-offset-white dark:ring-offset-[#0e1b14] shadow-[0_16px_34px_-6px_rgba(7,77,27,0.55)] scale-105'
                            : 'bg-[#dde7df] dark:bg-[#193324] text-[#234d36] dark:text-[#b6e6c3] shadow-2xs group-hover:bg-gradient-to-br group-hover:from-[#0f5a2e] group-hover:via-[#072d18] group-hover:to-[#021209] group-hover:text-[#facc15] group-hover:[--cat-badge-bg:#072d18] group-hover:ring-2 group-hover:ring-[#facc15]/90 group-hover:ring-offset-2 group-hover:ring-offset-white dark:group-hover:ring-offset-[#0e1b14] group-hover:shadow-[0_16px_34px_-6px_rgba(7,77,27,0.55)] group-hover:scale-108'
                        }`}
                      >
                        {resolvedIconType === 'herbs-img' && cat.image ? (
                          <img
                            src={cat.image}
                            alt={cat.name}
                            className={`w-full h-full object-cover transition-transform duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isHighlighted
                                ? 'scale-128 rotate-3'
                                : 'scale-115 group-hover:scale-130 group-hover:rotate-3'
                            }`}
                          />
                        ) : (
                          <motion.div
                            animate={
                              isHighlighted
                                ? { scale: [1.08, 1.18, 1.1], rotate: [0, -6, 3, 0] }
                                : { scale: 1, rotate: 0 }
                            }
                            transition={
                              isHighlighted
                                ? { duration: 1.4, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }
                                : { duration: 0.28 }
                            }
                            className="relative z-10 flex items-center justify-center"
                          >
                            <CategoryIcon
                              type={resolvedIconType}
                              className={`w-11 h-11 text-current transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                isHighlighted
                                  ? 'drop-shadow-[0_0_8px_rgba(250,204,21,0.7)]'
                                  : 'group-hover:scale-112 group-hover:-rotate-6'
                              }`}
                            />
                          </motion.div>
                        )}

                        {/* Automatic & Hover Diagonal Glass Sheen Sweep */}
                        {isHighlighted && (
                          <motion.span
                            key={`cat-sheen-${cat.id}-${isHovered ? 'hover' : spotlightCategoryIdx}`}
                            aria-hidden="true"
                            initial={{ x: '-140%', skewX: -24 }}
                            animate={{ x: '280%', skewX: -24 }}
                            transition={{ duration: 0.85, ease: 'easeInOut' }}
                            className="pointer-events-none absolute inset-y-0 w-9 bg-gradient-to-r from-transparent via-white/50 to-transparent motion-reduce:hidden"
                          />
                        )}
                      </div>
                    </div>

                    <span
                      className={`mt-2.5 text-[11.5px] font-bold leading-tight transition-all duration-250 ${
                        isHighlighted
                          ? 'text-[#074d1b] dark:text-[#facc15] -translate-y-0.5'
                          : 'text-gray-900 dark:text-gray-100 group-hover:text-[#074d1b] dark:group-hover:text-[#facc15]'
                      }`}
                    >
                      {cat.name}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`mt-1 h-[2.5px] rounded-full bg-gradient-to-r from-[#16a34a] via-[#22c55e] to-[#facc15] transition-all duration-350 ${
                        isHighlighted
                          ? 'w-11 opacity-100 shadow-[0_0_8px_rgba(34,197,94,0.45)]'
                          : 'w-0 opacity-0 group-hover:w-11 group-hover:opacity-100'
                      }`}
                    />
                  </motion.button>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </ScrollRevealSection>
      )}

      {/* LIVE FLASH SALE COUNTDOWN BAR */}
      {storeConfig.sections.flashCountdown && (
        <FlashSaleCountdownBar
          endsAt={storeConfig.flashSaleEndsAt}
          lang={language}
          onShopDeals={() => openSitePage('deals')}
        />
      )}

      {renderCustomSections('top')}

      {/* ACTIVE CATEGORY FILTER RESULTS (Appears below categories when filtering by category) */}
      {!searchQuery.trim() && activeCategory && (
        <ScrollRevealSection id="filtered-results" className="bg-[#f3fbf1] py-5 border-y border-[#c7e8bd]">
          <div className="max-w-[980px] mx-auto px-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="font-bold text-sm text-[#054223]">
                Showing {filteredProducts.length} result{filteredProducts.length === 1 ? '' : 's'}
                {activeCategory ? ` in "${activeCategory}"` : ''}
                {searchQuery.trim() ? ` for "${searchQuery.trim()}"` : ''}
              </h3>
              <button
                onClick={() => {
                  setActiveCategory(null);
                  setSearchQuery('');
                }}
                className="text-xs font-bold text-[#074d1b] hover:underline cursor-pointer"
              >
                Clear Filter
              </button>
            </div>

            {filteredProducts.length === 0 ? (
              <p className="text-xs text-gray-600 py-3">No remedies matched your filter. Try clearing the search or choosing another category.</p>
            ) : (
              <StaggerGrid className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4" stagger={0.04}>
                {filteredProducts.map((product) => (
                  <StaggerItem key={`filt-${product.id}`}>
                    <StoreProductCard
                      product={product}
                      currency={storeConfig.currency}
                      isSaved={savedProducts.some((p) => p.id === product.id)}
                      onOpenProduct={openProduct}
                      onAddToCart={(p, r) => handleAddToCart(p, 1, undefined, r)}
                      onBuyNow={(p, r) => handleBuyNow(p, 1, undefined, undefined, r)}
                      onToggleSave={handleToggleSaveProduct}
                    />
                  </StaggerItem>
                ))}
              </StaggerGrid>
            )}
          </div>
        </ScrollRevealSection>
      )}

      {/* 6. TODAY'S DEALS (BUNDLE DEALS + SUPER DEALS) */}
      {storeConfig.sections.todaysDeals && (bundleDeals.length > 0 || superDeals.length > 0) && (
      <ScrollRevealSection id="todays-deals" className="relative overflow-hidden bg-[#fef4d0] dark:bg-[#142318] py-5">
        <AmbientBotanicalBackdrop variant="soft" />
        <div className="max-w-[980px] mx-auto px-4 relative z-10">
          <h2 className="section-heading-lines font-display font-bold text-[21.5px] text-gray-900 dark:text-white text-center">
            <MaskedTextReveal>{t.todaysDeals}</MaskedTextReveal>
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
            {/* Bundle Deals Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: ZOOM_FORWARD_DURATION, ease: EASE_ZOOM_OUT }}
              className="bg-white dark:bg-[#13241b] rounded-xl border border-amber-200/80 dark:border-emerald-900/70 p-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-display font-extrabold text-[19px] text-gray-900 dark:text-white">{t.bundleDeals}</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {bundleDeals.slice(0, 5).map((bundle) => (
                  <button
                    key={bundle.id}
                    type="button"
                    data-product-card="true"
                    onClick={() => openProduct(bundle)}
                    className="group flex flex-col rounded-lg bg-[#f9faf9] dark:bg-[#06140A] p-2.5 text-center cursor-pointer hover:shadow-sm transition-shadow"
                  >
                    <div className="rounded-lg p-1.5 h-[112px] sm:h-[118px] w-full flex items-center justify-center bg-[#f4f5f6] dark:bg-[#1a2e23] overflow-hidden">
                      <img
                        src={bundle.image}
                        alt={bundle.name}
                        loading="lazy"
                        className="w-[88%] h-[88%] object-contain mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <p className="mt-2 line-clamp-2 text-[13.5px] font-bold text-[#142314] dark:text-white leading-snug">
                      {bundle.name}
                    </p>
                    <div className="mt-1 flex items-center justify-center gap-1.5 tabular-nums">
                      <span className="text-[13.5px] font-extrabold text-[#074d1b] dark:text-[#facc15]">
                        {formatStorePrice(bundle.price, storeConfig.currency)}
                      </span>
                      {bundle.originalPrice && bundle.originalPrice > bundle.price && (
                        <span className="text-[11px] text-gray-400 line-through">
                          {formatStorePrice(bundle.originalPrice, storeConfig.currency)}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Super Deals Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: ZOOM_FORWARD_DURATION, delay: 0.12, ease: EASE_ZOOM_OUT }}
              className="bg-white dark:bg-[#13241b] rounded-xl border border-amber-200/80 dark:border-emerald-900/70 p-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-display font-extrabold text-[19px] text-gray-900 dark:text-white">{t.superDeals}</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {superDeals.slice(0, 5).map((deal) => (
                  <button
                    key={deal.id}
                    type="button"
                    data-product-card="true"
                    onClick={() => openProduct(deal)}
                    className="group flex flex-col rounded-lg bg-[#f9faf9] dark:bg-[#06140A] p-2.5 text-center cursor-pointer hover:shadow-sm transition-shadow"
                  >
                    <div className="relative rounded-lg p-1.5 h-[112px] sm:h-[118px] w-full flex items-center justify-center bg-[#f4f5f6] dark:bg-[#1a2e23] overflow-hidden">
                      <img
                        src={deal.image}
                        alt={deal.name}
                        loading="lazy"
                        className="w-[88%] h-[88%] object-contain mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <p className="mt-2 line-clamp-2 text-[13.5px] font-bold text-[#142314] dark:text-white leading-snug">
                      {deal.name}
                    </p>
                    <div className="mt-1 flex items-center justify-center gap-1.5 tabular-nums">
                      <span className="text-[13.5px] font-extrabold text-[#074d1b] dark:text-[#facc15]">
                        {formatStorePrice(deal.price, storeConfig.currency)}
                      </span>
                      {deal.originalPrice && deal.originalPrice > deal.price && (
                        <span className="text-[11px] text-gray-400 line-through">
                          {formatStorePrice(deal.originalPrice, storeConfig.currency)}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </ScrollRevealSection>
      )}

      {/* 6B. VIDEOS & IMAGES SHOWCASE */}
      {storeConfig.sections.videoDeals !== false && (
        <DealMediaShowcase
          items={storeConfig.dealMediaItems || DEFAULT_DEAL_MEDIA_ITEMS}
          onOpenVideosPage={() => handleNavClick('Videos')}
        />
      )}

      {/* 7. BUILD YOUR CUSTOM HERBAL BASKET */}
      {storeConfig.sections.customBaskets && (
      <ScrollRevealSection id="custom-baskets" className="relative overflow-hidden bg-[#c7e8bd] dark:bg-[#102518] py-6">
        <AmbientBotanicalBackdrop variant="soft" />
        <div className="max-w-[980px] mx-auto px-4 relative z-10">
          <h2 className="section-heading-lines font-display font-bold text-[19px] sm:text-[22px] text-gray-900 dark:text-white text-center">
            <MaskedTextReveal>{t.customBasketTitle}</MaskedTextReveal>
          </h2>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mt-4" stagger={0.09}>
            {CUSTOM_BASKETS.map((basket) => (
              <StaggerItem key={basket.id}>
                <div className="bg-white dark:bg-[#13241b] rounded-2xl p-4 flex flex-col items-center text-center shadow-[0_2px_14px_rgba(0,0,0,0.06)] h-full">
                  <div className="w-full h-[88px] sm:h-[94px] rounded-xl bg-[#f4f5f6] dark:bg-[#1a2e23] flex items-center justify-center p-2 mb-2.5 overflow-hidden">
                    <img
                      src={basket.image}
                      alt={basket.name}
                      className="w-[88%] h-[90%] max-h-[94px] object-contain mix-blend-multiply dark:mix-blend-normal"
                    />
                  </div>
                  <h3 className="text-[14px] font-bold text-gray-900 dark:text-white leading-snug">{basket.name}</h3>
                  <p className="text-[16px] font-extrabold text-gray-900 dark:text-[#facc15] my-1 tabular-nums">
                    {formatStorePrice(basket.price, storeConfig.currency)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setCustomizeBasket(basket)}
                    className="bg-[#054223] dark:bg-[#0b5c2f] text-white text-[12.5px] font-extrabold uppercase tracking-wider px-5 py-2.5 rounded-xl mt-1 cursor-pointer"
                  >
                    Customize Basket
                  </button>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </ScrollRevealSection>
      )}

      {/* 8. TRUST / FEATURES BAR (CLICKABLE -> CREDIT CARD PAYMENT MODAL) */}
      {storeConfig.sections.trustBar && (
      <ScrollRevealSection className="bg-[#023118] text-white py-4 border-y border-emerald-950/40">
        <StaggerGrid className="max-w-[960px] mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4" stagger={0.06}>
          {/* Badge 1: 100% Pure & Natural */}
          <StaggerItem>
            <motion.button
              type="button"
              whileHover={{ y: -3, scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setCreditCardModalSource('100% Pure & Natural Guarantee');
                setIsCreditCardModalOpen(true);
              }}
              className="w-full group flex items-center justify-start sm:justify-center gap-3 px-3 py-2.5 rounded-2xl bg-white/5 hover:bg-emerald-900/40 border border-emerald-400/20 hover:border-lime-400/60 transition-all duration-200 shadow-xs cursor-pointer text-left"
            >
              <div className="relative w-11 h-11 rounded-full bg-[#04331a] border-[1.75px] border-lime-400 flex items-center justify-center shrink-0 shadow-[0_0_14px_rgba(163,230,53,0.75)] group-hover:shadow-[0_0_20px_rgba(163,230,53,0.95)] transition-shadow">
                <ShieldCheck className="w-5 h-5 text-lime-400 group-hover:scale-110 transition-transform stroke-[2.2]" />
              </div>
              <div className="leading-tight">
                <p className="font-extrabold text-[15px] sm:text-[16px] text-white tracking-tight">100%</p>
                <p className="text-[11px] sm:text-[11.5px] text-emerald-100/90 font-medium whitespace-nowrap">
                  Pure &amp; Natural
                </p>
              </div>
            </motion.button>
          </StaggerItem>

          {/* Badge 2: 500+ Happy Customers */}
          <StaggerItem>
            <motion.button
              type="button"
              whileHover={{ y: -3, scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setCreditCardModalSource('500+ Happy Customers Verification');
                setIsCreditCardModalOpen(true);
              }}
              className="w-full group flex items-center justify-start sm:justify-center gap-3 px-3 py-2.5 rounded-2xl bg-white/5 hover:bg-emerald-900/40 border border-emerald-400/20 hover:border-lime-400/60 transition-all duration-200 shadow-xs cursor-pointer text-left"
            >
              <div className="relative w-11 h-11 rounded-full bg-[#04331a] border-[1.75px] border-lime-400 flex items-center justify-center shrink-0 shadow-[0_0_14px_rgba(163,230,53,0.75)] group-hover:shadow-[0_0_20px_rgba(163,230,53,0.95)] transition-shadow">
                <BadgeCheck className="w-5 h-5 text-lime-400 group-hover:scale-110 transition-transform stroke-[2.2]" />
              </div>
              <div className="leading-tight">
                <p className="font-extrabold text-[15px] sm:text-[16px] text-white tracking-tight tabular-nums">500+</p>
                <p className="text-[11px] sm:text-[11.5px] text-emerald-100/90 font-medium whitespace-nowrap">
                  Happy Customers
                </p>
              </div>
            </motion.button>
          </StaggerItem>

          {/* Badge 3: Cash On Delivery */}
          <StaggerItem>
            <motion.button
              type="button"
              whileHover={{ y: -3, scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setCreditCardModalSource('Cash On Delivery (Card Alternate)');
                setIsCreditCardModalOpen(true);
              }}
              className="w-full group flex items-center justify-start sm:justify-center gap-3 px-3 py-2.5 rounded-2xl bg-white/5 hover:bg-emerald-900/40 border border-emerald-400/20 hover:border-lime-400/60 transition-all duration-200 shadow-xs cursor-pointer text-left"
            >
              <div className="relative w-11 h-11 rounded-full bg-[#04331a] border-[1.75px] border-lime-400 flex items-center justify-center shrink-0 shadow-[0_0_14px_rgba(163,230,53,0.75)] group-hover:shadow-[0_0_20px_rgba(163,230,53,0.95)] transition-shadow">
                <Banknote className="w-5 h-5 text-lime-400 group-hover:scale-110 transition-transform stroke-[2]" />
              </div>
              <div className="leading-tight">
                <p className="font-extrabold text-[15px] sm:text-[16px] text-white tracking-tight">Cash</p>
                <p className="text-[11px] sm:text-[11.5px] text-emerald-100/90 font-medium whitespace-nowrap">
                  On Delivery
                </p>
              </div>
            </motion.button>
          </StaggerItem>

          {/* Badge 4: 24/7 Patient Support */}
          <StaggerItem>
            <motion.button
              type="button"
              whileHover={{ y: -3, scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setCreditCardModalSource('24/7 Patient Support Fast Pay');
                setIsCreditCardModalOpen(true);
              }}
              className="w-full group flex items-center justify-start sm:justify-center gap-3 px-3 py-2.5 rounded-2xl bg-white/5 hover:bg-emerald-900/40 border border-emerald-400/20 hover:border-lime-400/60 transition-all duration-200 shadow-xs cursor-pointer text-left"
            >
              <div className="relative w-11 h-11 rounded-full bg-[#04331a] border-[1.75px] border-lime-400 flex items-center justify-center shrink-0 shadow-[0_0_14px_rgba(163,230,53,0.75)] group-hover:shadow-[0_0_20px_rgba(163,230,53,0.95)] transition-shadow">
                <Headphones className="w-5 h-5 text-lime-400 group-hover:scale-110 transition-transform stroke-[2]" />
              </div>
              <div className="leading-tight">
                <p className="font-extrabold text-[15px] sm:text-[16px] text-white tracking-tight">24/7</p>
                <p className="text-[11px] sm:text-[11.5px] text-emerald-100/90 font-medium whitespace-nowrap">
                  Patient Support
                </p>
              </div>
            </motion.button>
          </StaggerItem>
        </StaggerGrid>
      </ScrollRevealSection>
      )}

      {/* FEATURED PRODUCTS SHOWCASE */}
      {storeConfig.sections.featuredProducts && (
        <ProductShowcaseSection
          id="featured-products"
          title={t.featuredTitle}
          badgeText="Featured"
          products={featuredProducts}
          currency={storeConfig.currency}
          lang={language}
          bgClass="bg-white dark:bg-[#0e1b14]"
          savedProductIds={savedProducts.map((p) => p.id)}
          onOpenProduct={(p) => openProductPage(p)}
          onAddToCart={(p, sourceRect) => handleAddToCart(p, 1, undefined, sourceRect)}
          onBuyNow={(p, sourceRect) => handleBuyNow(p, 1, undefined, undefined, sourceRect)}
          onToggleSave={handleToggleSaveProduct}
        />
      )}

      {/* AFFILIATE PRODUCTS SECTION (BELOW MAIN WOOCOMMERCE SHOWCASE) */}
      {storeConfig.sections.affiliateProducts !== false && (
        <AffiliateProductsHomeSection
          affiliateProducts={affiliateProducts}
          currency={storeConfig.currency}
          lang={language}
          onViewAll={() => openAffiliateStoreWithFilter({ country: 'All', category: 'All' })}
          onOpenWithFilter={(opts) => openAffiliateStoreWithFilter(opts)}
        />
      )}

      {renderCustomSections('middle')}

      {/* 9. BEST SELLING & BUY AGAIN / RECENTLY VIEWED */}
      {storeConfig.sections.bestsellingAndRecent && (bestSellingTop.length > 0 || recentlyViewedProducts.length > 0) && (
      <ScrollRevealSection className="bg-[#f4f6f5] dark:bg-[#0b1610] py-5">
        <div className="max-w-[980px] mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left 4 cards */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="h-[1px] flex-1 bg-gray-300 dark:bg-emerald-900" />
              <h2 className="font-display font-extrabold text-[13.5px] text-gray-900 dark:text-white whitespace-nowrap">
                <MaskedTextReveal>{t.bestSellingTitle}</MaskedTextReveal>
              </h2>
              <span className="h-[1px] flex-1 bg-gray-300 dark:bg-emerald-900" />
            </div>

            <StaggerGrid className="bg-white dark:bg-[#13241b] rounded-2xl p-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5 shadow-[0_2px_14px_rgba(0,0,0,0.06)]" stagger={0.05}>
              {bestSellingTop.slice(0, 5).map((product) => (
                <StaggerItem key={product.id}>
                  <button
                    type="button"
                    data-product-card="true"
                    onClick={() => openProduct(product)}
                    className="group w-full h-full rounded-xl p-2 bg-[#f4f5f6] dark:bg-[#1a2e23] text-center flex flex-col items-center cursor-pointer hover:shadow-xs transition-shadow"
                  >
                    <div className="w-full h-[84px] sm:h-[92px] flex items-center justify-center mb-1.5">
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="w-[88%] h-[90%] object-contain mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <p className="text-[12px] font-bold text-[#142314] dark:text-white leading-tight line-clamp-2">
                      {product.name}
                    </p>
                    <p className="mt-1 text-[12px] font-extrabold text-[#074d1b] dark:text-[#facc15] tabular-nums">
                      {formatStorePrice(product.price, storeConfig.currency)}
                    </p>
                  </button>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>

          {/* Right 4 cards */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Sparkles className="w-4 h-4 text-[#19b34a] shrink-0" />
              <h2 className="font-display font-extrabold text-[14.5px] text-gray-900 dark:text-white">
                <MaskedTextReveal>Buy Again / Recently Viewed</MaskedTextReveal>
              </h2>
            </div>

            <StaggerGrid className="bg-white dark:bg-[#13241b] rounded-2xl p-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5 shadow-[0_2px_14px_rgba(0,0,0,0.06)]" stagger={0.05}>
              {recentlyViewedProducts.slice(0, 5).map((product) => (
                <StaggerItem key={`recent-${product.id}`}>
                  <button
                    type="button"
                    data-product-card="true"
                    onClick={() => openProduct(product)}
                    className="group w-full h-full rounded-xl p-2 bg-[#f4f5f6] dark:bg-[#1a2e23] text-center flex flex-col items-center cursor-pointer hover:shadow-xs transition-shadow"
                  >
                    <div className="w-full h-[84px] sm:h-[92px] flex items-center justify-center mb-1.5">
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="w-[88%] h-[90%] object-contain mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <p className="text-[12px] font-bold text-[#142314] dark:text-white leading-tight line-clamp-2">
                      {product.name}
                    </p>
                    <p className="mt-1 text-[12px] font-extrabold text-[#074d1b] dark:text-[#facc15] tabular-nums">
                      {formatStorePrice(product.price, storeConfig.currency)}
                    </p>
                  </button>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </div>
      </ScrollRevealSection>
      )}

      {/* NEW ARRIVALS */}
      {storeConfig.sections.newArrivals && (
        <ProductShowcaseSection
          id="new-arrivals"
          title={t.newArrivalsTitle}
          badgeText="Fresh Harvest"
          products={newArrivalProducts}
          currency={storeConfig.currency}
          lang={language}
          bgClass="bg-white dark:bg-[#0e1b14]"
          savedProductIds={savedProducts.map((p) => p.id)}
          onOpenProduct={(p) => openProductPage(p)}
          onAddToCart={(p, sourceRect) => handleAddToCart(p, 1, undefined, sourceRect)}
          onBuyNow={(p, sourceRect) => handleBuyNow(p, 1, undefined, undefined, sourceRect)}
          onToggleSave={handleToggleSaveProduct}
        />
      )}

      {/* TRENDING PRODUCTS */}
      {storeConfig.sections.trendingProducts && (
        <ProductShowcaseSection
          id="trending-products"
          title={t.trendingTitle}
          badgeText="Trending"
          products={trendingProducts}
          currency={storeConfig.currency}
          lang={language}
          bgClass="bg-[#f4f6f5] dark:bg-[#0b1610]"
          savedProductIds={savedProducts.map((p) => p.id)}
          onOpenProduct={(p) => openProductPage(p)}
          onAddToCart={(p, sourceRect) => handleAddToCart(p, 1, undefined, sourceRect)}
          onBuyNow={(p, sourceRect) => handleBuyNow(p, 1, undefined, undefined, sourceRect)}
          onToggleSave={handleToggleSaveProduct}
        />
      )}

      {/* 10. BESTSELLING HERBAL PRODUCTS & FLASH OFFERS */}
      {storeConfig.sections.flashGrid && (
      <ScrollRevealSection id="flash-offers-grid" className="bg-[#fdf4d1] dark:bg-[#142318] py-7 sm:py-8">
        <div className="max-w-[980px] mx-auto px-4">
          <h2 className="section-heading-lines font-display font-bold text-[20px] sm:text-[22px] text-gray-900 dark:text-white text-center mb-5">
            <MaskedTextReveal>{t.bestSellingTitle}</MaskedTextReveal>
          </h2>

          <StaggerGrid className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5" stagger={0.05}>
            {flashOfferProducts.slice(0, 5).map((product) => (
              <StaggerItem key={product.id} className="h-full">
                <StoreProductCard
                  product={product}
                  currency={storeConfig.currency}
                  isSaved={savedProducts.some((p) => p.id === product.id)}
                  onOpenProduct={openProduct}
                  onAddToCart={(p, r) => handleAddToCart(p, 1, undefined, r)}
                  onBuyNow={(p, r) => handleBuyNow(p, 1, undefined, undefined, r)}
                  onToggleSave={handleToggleSaveProduct}
                />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </ScrollRevealSection>
      )}

      {/* RECOMMENDED PRODUCTS */}
      {storeConfig.sections.recommendedProducts && (
        <ProductShowcaseSection
          id="recommended-products"
          title={t.recommendedTitle}
          badgeText="Top Rated"
          products={recommendedProducts}
          currency={storeConfig.currency}
          lang={language}
          bgClass="bg-white dark:bg-[#0e1b14]"
          savedProductIds={savedProducts.map((p) => p.id)}
          onOpenProduct={(p) => openProductPage(p)}
          onAddToCart={(p, sourceRect) => handleAddToCart(p, 1, undefined, sourceRect)}
          onBuyNow={(p, sourceRect) => handleBuyNow(p, 1, undefined, undefined, sourceRect)}
          onToggleSave={handleToggleSaveProduct}
        />
      )}

      {/* AI RECOMMENDED PRODUCTS CONCIERGE */}
      {storeConfig.sections.aiRecommended && (
        <AiRecommendedSection
          catalog={catalog}
          cartIds={cart.map((c) => c.id.split('::')[0])}
          viewedIds={recentlyViewedIds}
          currency={storeConfig.currency}
          lang={language}
          onOpenProduct={(p) => openProductPage(p)}
          onAddToCart={(p, sourceRect) => handleAddToCart(p, 1, undefined, sourceRect)}
        />
      )}

      {/* TOP BRANDS */}
      {storeConfig.sections.topBrands && (
        <TopBrandsSection
          lang={language}
          onSelectBrand={(brandName) => {
            setSearchQuery(brandName);
            openSearchPage(brandName);
          }}
        />
      )}

      {renderCustomSections('bottom')}

      {/* VERIFIED CUSTOMER REVIEWS */}
      {storeConfig.sections.customerReviews && (
        <CustomerReviewsSection
          reviews={reviews}
          catalog={catalogWithReviews}
          lang={language}
          onOpenProduct={(p) => openProductPage(p)}
          onReviewAdded={refreshReviews}
          onNotify={showToast}
        />
      )}

      {/* 11. UPCOMING HERBAL FORMULATIONS */}
      {storeConfig.sections.upcomingFormulations && (
      <ScrollRevealSection className="relative overflow-hidden bg-gradient-to-b from-[#f9df94] to-[#f4c661] dark:from-[#1b2919] dark:to-[#132014] py-5">
        <AmbientBotanicalBackdrop variant="soft" />
        <div className="max-w-[980px] mx-auto px-4 relative z-10">
          <h2 className="section-heading-lines font-display font-bold text-[19px] text-gray-900 dark:text-white text-center">
            <MaskedTextReveal>{t.upcomingTitle}</MaskedTextReveal>
          </h2>
          <p className="text-center text-[11.5px] font-semibold text-gray-800 dark:text-amber-200 mb-3">Coming Soon!</p>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-3" stagger={0.07}>
            {UPCOMING_FORMULATIONS.map((item) => {
              const isNotified = notifiedIds.includes(item.id);
              return (
                <StaggerItem key={item.id}>
                  <div className="herbal-card-hover group bg-[#efc66b]/95 dark:bg-[#13241b] border border-[#deb14b] dark:border-emerald-900/70 rounded-xl p-2.5 flex items-center gap-3 shadow-xs h-full">
                    <div className="bg-white dark:bg-[#0c1811] rounded-lg p-1.5 w-[92px] h-[72px] flex items-center justify-center shrink-0 overflow-hidden">
                      <AnimatedImageReveal
                        src={item.image}
                        alt={item.name}
                        className="max-h-[60px] object-contain transition-transform duration-300 group-hover:scale-108"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-[12.5px] font-bold text-gray-900 dark:text-gray-100 leading-snug mb-2">
                        {item.name}
                      </h3>
                      {notifyPromptId === item.id && !isNotified ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleNotifyMe(item.id, item.name, notifyEmail);
                          }}
                          className="space-y-1.5"
                        >
                          <input
                            type="email"
                            required
                            value={notifyEmail}
                            onChange={(e) => setNotifyEmail(e.target.value)}
                            placeholder="Your email for alert"
                            className="w-full px-2 py-1 text-[11px] rounded border border-[#074d1b]/40 bg-white dark:bg-[#0c1811] text-gray-900 dark:text-white focus:outline-none"
                          />
                          <div className="flex items-center gap-1">
                            <button
                              type="submit"
                              disabled={notifySubmitting}
                              className="flex-1 py-1 rounded bg-[#074d1b] text-white text-[10.5px] font-bold cursor-pointer disabled:opacity-60"
                            >
                              {notifySubmitting ? 'Saving...' : 'Save Alert'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setNotifyPromptId(null)}
                              className="px-2 py-1 rounded bg-white/80 text-gray-700 text-[10.5px] font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <SendAnimatedButton
                          type="button"
                          fullWidth
                          size="xs"
                          variant={isNotified ? 'whatsapp' : 'emerald'}
                          label="Notify Me"
                          sentLabel="Saved!"
                          isSent={isNotified}
                          onClick={() => void handleNotifyMe(item.id, item.name)}
                          className="btn-sheen"
                        />
                      )}
                    </div>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </ScrollRevealSection>
      )}

      {/* SOCIAL & DISPENSARY SHOWCASE */}
      {storeConfig.sections.socialShowcase && (
        <SocialShowcaseSection
          lang={language}
          catalog={catalog}
          onOpenProduct={(p) => openProductPage(p)}
        />
      )}

      {/* HOW ORDERING WORKS */}
      <HowOrderingWorksSection
        lang={language}
        freeDeliveryThreshold={storeConfig.freeDeliveryThreshold}
        standardShippingFee={storeConfig.standardShippingFee}
        currency={storeConfig.currency}
      />

      {/* HAKEEM PROFILE & TRUST SECTION */}
      <HakeemProfileSection
        lang={language}
        whatsappNumber={storeConfig.whatsappNumber || '+92 309 7668510'}
        profile={storeConfig.hakeemProfile}
        onBookConsult={() => openSitePage('consult')}
      />

      {/* WELLNESS JOURNAL ARTICLES (ABOVE FAQ) */}
      <HomeArticlesSection
        lang={language}
        articles={blogs}
        onViewAllArticles={() => openSitePage('blog')}
      />

      {/* FAQ SECTION */}
      <HomeFaqSection
        lang={language}
        freeDeliveryThreshold={storeConfig.freeDeliveryThreshold}
        standardShippingFee={storeConfig.standardShippingFee}
        currency={storeConfig.currency}
        onViewFullFaq={() => openSitePage('faq')}
      />

      {/* OPEN KARAR MATAB ON ANY PHONE QR SECTION */}
      <MobileQRSection />
        </>
      )}
      </motion.div>
      </AnimatePresence>

      {/* 12. FOOTER */}
      {!activeAdminPage && !isStandaloneAuthPage && (
      <motion.footer
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.45, ease: EASE_PREMIUM }}
        className="bg-[#03331b] text-white mt-auto"
      >
        <div className="max-w-[980px] mx-auto px-4 py-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {/* Brand Column */}
          <div className="space-y-2.5 self-start">
            <div className="flex items-center gap-2.5">
              <img src="/src/assets/images/footer_leaf_hd_1798270173758.jpg" alt="Karar Matab" className="w-11 h-11 object-cover rounded-xl border border-emerald-400/25 shadow-xs" />
              <div className="flex flex-col leading-[0.95] font-display font-extrabold text-[21px] text-white">
                <span>Karar</span>
                <span>Matab</span>
              </div>
            </div>
            <div className="text-[11px] text-green-100/80 space-y-1 leading-snug">
              <p className="font-semibold text-[#dcb555]">
                WhatsApp: <span className="tabular-nums">{storeConfig.whatsappNumber || '+92 309 7668510'}</span>
              </p>
              <p>[Clinic Address — Placeholder, City, Pakistan]</p>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-bold text-[12.5px] text-white mb-2">{t.quickLinks}</h4>
            <ul className="space-y-1 text-[11.5px] text-green-100/85">
              <li>
                <button
                  onClick={() => goHome()}
                  className="hover:text-[#facc15] cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button onClick={() => openSitePage('about')} className="hover:text-[#facc15] cursor-pointer">
                  About Us
                </button>
              </li>
              <li>
                <button onClick={() => openSitePage('contact')} className="hover:text-[#facc15] cursor-pointer">
                  Contact Us
                </button>
              </li>
              <li>
                <button onClick={() => openSitePage('videos')} className="hover:text-[#facc15] cursor-pointer">
                  Videos &amp; Images
                </button>
              </li>
              <li>
                <button onClick={() => openSitePage('track')} className="hover:text-[#facc15] cursor-pointer">
                  Track Order
                </button>
              </li>
              <li>
                <button
                  onClick={() => openAffiliateStoreWithFilter({ country: 'All', category: 'All' })}
                  className="hover:text-[#facc15] cursor-pointer"
                >
                  Affiliate Store
                </button>
              </li>
              <li>
                <button onClick={openUpdatesPage} className="hover:text-[#facc15] cursor-pointer">
                  App Updates
                </button>
              </li>
            </ul>
          </div>

          {/* Health Categories */}
          <div>
            <h4 className="font-bold text-[12.5px] text-white mb-2">{t.healthCategories}</h4>
            <ul className="space-y-1 text-[11.5px] text-green-100/85">
              <li>
                <button
                  onClick={() => openCategoryPage('Joint & Pain Relief')}
                  className="hover:text-[#facc15] cursor-pointer"
                >
                  Pain Relief
                </button>
              </li>
              <li>
                <button
                  onClick={() => openCategoryPage('Immunity & Stamina')}
                  className="hover:text-[#facc15] cursor-pointer"
                >
                  Immunity Care
                </button>
              </li>
              <li>
                <button
                  onClick={() => openCategoryPage('Herbal Oils')}
                  className="hover:text-[#facc15] cursor-pointer"
                >
                  Herbal Oils
                </button>
              </li>
              <li>
                <button
                  onClick={() => openCategoryPage('Piles & Gut Care')}
                  className="hover:text-[#facc15] cursor-pointer"
                >
                  Piles &amp; Gut Care
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Support */}
          <div>
            <h4 className="font-bold text-[12.5px] text-white mb-2">{t.customerSupport}</h4>
            <ul className="space-y-1 text-[11.5px] text-green-100/85">
              <li>
                <button onClick={() => openSitePage('login')} className="hover:text-[#facc15] cursor-pointer">
                  Login / Sign Up
                </button>
              </li>
              <li>
                <button onClick={() => openSitePage('faq')} className="hover:text-[#facc15] cursor-pointer">
                  FAQs
                </button>
              </li>
              <li>
                <button onClick={() => openSitePage('delivery')} className="hover:text-[#facc15] cursor-pointer">
                  {t.deliveryPolicy}
                </button>
              </li>
              <li>
                <button onClick={() => openSitePage('returns')} className="hover:text-[#facc15] cursor-pointer">
                  {t.returnPolicy}
                </button>
              </li>
              <li>
                <button onClick={() => openSitePage('privacy')} className="hover:text-[#facc15] cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button onClick={() => openSitePage('terms')} className="hover:text-[#facc15] cursor-pointer">
                  Terms &amp; Conditions
                </button>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="font-bold text-[12.5px] text-white mb-2">Newsletter</h4>
            <form onSubmit={handleNewsletterSubmit} className="flex items-center gap-1.5">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Enter your email address"
                className="w-full min-w-0 bg-white text-gray-900 text-[11px] px-2.5 py-2 rounded-md focus:outline-none"
              />
              <SendAnimatedButton
                type="submit"
                size="xs"
                variant="gold"
                label="Subscribe"
                sentLabel="Sent!"
                isSent={newsletterDone}
                wrapperClassName="shrink-0"
              />
            </form>
            <PWAInstallButton variant="footer-qr-card" />
          </div>
        </div>

        {/* Admin Added Custom Sections in Footer */}
        {(() => {
          const footerCustomSections = (storeConfig.customSections || []).filter(
            (sec) => sec.isVisible && sec.showInFooter !== false
          );
          if (footerCustomSections.length === 0) return null;
          return (
            <div className="max-w-[980px] mx-auto px-4 pb-5 pt-3.5 border-t border-white/10">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <h4 className="font-bold text-[12px] text-[#facc15] shrink-0">
                  Featured Sections:
                </h4>
                <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-green-100/90">
                  {footerCustomSections.map((sec) => (
                    <li key={`footer-custom-${sec.id}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveNav(`custom:${sec.id}`);
                          goHome(`custom-sec-${sec.id}`);
                        }}
                        className="hover:text-[#facc15] hover:underline transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <span>{sec.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })()}

        {/* Bottom Copyright + Payment Methods + Social Strip */}
        <div className="bg-[#022714] border-t border-white/10 py-2.5">
          <div className="max-w-[980px] mx-auto px-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-green-100/80">
            <div className="flex flex-wrap items-center gap-3">
              <p>&copy; 2026 Karar Matab. All Rights Reserved. <span className="text-green-100/65">Herbal wellness products — not guaranteed cures; consult a qualified practitioner.</span></p>
              {isAdminSession && (
                <button
                  type="button"
                  onClick={openAdminPage}
                  className="text-[10px] text-emerald-300 hover:text-[#facc15] transition-colors underline cursor-pointer"
                >
                  Admin Portal
                </button>
              )}
              <button
                type="button"
                onClick={openUpdatesPage}
                title="View app updates & release notes"
                className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-900/80 border border-emerald-500/40 text-[#facc15] hover:bg-emerald-800 transition-colors cursor-pointer tabular-nums"
              >
                v{pwaUpdate.currentVersion}
              </button>
              <PWAInstallButton variant="footer" />
            </div>
            <div className="flex items-center justify-center gap-2" aria-label="Visa, Mastercard, Discover accepted payment methods">
              <span className="h-7 px-3 rounded-md bg-white flex items-center justify-center shadow-xs">
                <span className="font-display font-black italic text-[11px] tracking-tight text-[#1a1f71]">VISA</span>
              </span>
              <span className="h-7 px-2.5 rounded-md bg-white flex items-center justify-center shadow-xs">
                <span className="inline-flex items-center -space-x-1.5" aria-hidden="true">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#eb001b] inline-block" />
                  <span className="w-3.5 h-3.5 rounded-full bg-[#f79e1b]/95 inline-block" />
                </span>
              </span>
              <span className="h-7 px-2.5 rounded-md bg-white flex items-center justify-center shadow-xs">
                <span className="font-display font-extrabold text-[9.5px] tracking-wide text-[#111827]">DISCOVER</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-6 h-6 rounded bg-[#1877f2] text-white font-bold text-xs flex items-center justify-center hover:opacity-90"
              >
                f
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="w-6 h-6 rounded bg-[#ff0000] text-white font-bold text-[10px] flex items-center justify-center hover:opacity-90"
              >
                ▶
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-6 h-6 rounded bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white font-bold text-[10px] flex items-center justify-center hover:opacity-90"
              >
                IG
              </a>
              <button
                type="button"
                onClick={openOnlineOrderFromCart}
                aria-label="WhatsApp"
                className="w-6 h-6 rounded bg-[#25d366] text-white flex items-center justify-center hover:opacity-90 cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </motion.footer>
      )}

      {/* FLYING PARABOLIC PRODUCT ANIMATIONS + 5s TIMER TOAST NOTICE */}
      <FlyingProductLayer
        flights={flights}
        cartTargetRef={cartBtnRef}
        favTargetRef={favBtnRef}
        onLanded={handleFlightLanded}
      />
      <AnimorioToastNotice
        notice={toastNotice}
        onDismiss={() => setToastNotice(null)}
      />
      <OrderLiveAlertBanner
        alert={activeLiveAlert}
        currency={storeConfig.currency}
        onDismiss={() => setActiveLiveAlert(null)}
        onTrackOrder={(oid) => {
          setPreselectedTrackOrderId(oid);
          openSitePage('track');
        }}
        onOpenAdminOrders={activeAdminPage ? undefined : () => openAdminPage()}
      />

      {/* MODALS & DRAWERS */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        orders={orders}
        savedItems={savedProducts}
        currency={storeConfig.currency}
        taxRatePercent={storeConfig.taxRatePercent}
        freeDeliveryThreshold={storeConfig.freeDeliveryThreshold}
        standardShippingFee={storeConfig.standardShippingFee}
        expressShippingFee={storeConfig.expressShippingFee}
        openToCheckoutSignal={openToCheckoutSignal}
        user={user}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveFromCart}
        onPlaceOrder={handlePlaceOrder}
        onToggleSaveProduct={handleToggleSaveProduct}
        onMoveSavedToCart={handleMoveSavedToCart}
        onTrackOrder={() => openSitePage('track')}
        onNotify={showToast}
        onOpenOnlineSend={(ctx) => setOnlineModalContext(ctx)}
        onOpenPaymentPage={(draft) => openPaymentPage(draft)}
        wcActive={wcActive}
        wcCartTotals={wcCartTotals}
        wcPaymentMethods={wcPaymentMethods}
        wcShippingRates={wcShippingRates}
        wcAppliedCoupons={wcAppliedCoupons}
        onApplyWcCoupon={wcActive ? handleApplyWcCoupon : undefined}
        onRemoveWcCoupon={wcActive ? handleRemoveWcCoupon : undefined}
        onSelectWcShippingRate={wcActive ? handleSelectWcShippingRate : undefined}
        initialPromoCode={syncedPromoCode}
        onReturnToCartPage={() => openCartPage()}
      />

      <OnlineOrderModal
        context={onlineModalContext}
        onClose={() => setOnlineModalContext(null)}
        onPlaceOrder={handlePlaceOrder}
        onNotify={showToast}
        onOpenPaymentPage={(draft) => openPaymentPage(draft)}
      />

      <ProductQuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
        isSaved={Boolean(quickViewProduct && savedProducts.some((p) => p.id === quickViewProduct.id))}
        onToggleSave={handleToggleSaveProduct}
        onViewFullPage={(p) => openProductPage(p)}
      />

      <CustomizeBasketModal
        basket={customizeBasket}
        onClose={() => setCustomizeBasket(null)}
        onAddCustomBasket={handleAddCustomBasket}
      />

      <BookRemedyModal
        isOpen={isRemedyModalOpen}
        onClose={() => setIsRemedyModalOpen(false)}
        categories={liveCategories}
      />

      <UtilityModal
        type={utilityModal}
        onClose={() => setUtilityModal(null)}
        orders={orders}
        user={user}
        onLogin={(loggedUser) => handleAuthenticatedUser(loggedUser)}
        onLogout={async () => {
          if (supabase) {
            try {
              await supabase.auth.signOut();
            } catch {}
          }
          resetAuthenticatedUserState();
        }}
      />

      <CreditCardPaymentModal
        isOpen={isCreditCardModalOpen}
        onClose={() => setIsCreditCardModalOpen(false)}
        sourceBadge={creditCardModalSource}
        cartItems={cart}
        currency={storeConfig.currency}
        wcActive={wcActive}
        wcPaymentMethods={wcPaymentMethods}
        onPlaceOrder={handlePlaceOrder}
        onNotify={showToast}
        onTrackOrder={(orderId) => {
          setIsCreditCardModalOpen(false);
          openSitePage('track');
        }}
      />

      <SearchHologramGreeting
        isOpen={isSearchHologramOpen}
        onComplete={() => {
          setIsSearchHologramOpen(false);
          setIsSearchExpanded(true);
          setIsSearchFocused(true);
          window.setTimeout(() => searchInputRef.current?.focus(), 160);
        }}
      />

      <SearchScanGlobeOverlay
        isOpen={isSearchScanOpen}
        queryLabel={searchScanLabel}
      />

      <CategoryLogoSplash
        category={categorySplashTarget}
        onSkip={() => {
          if (!categorySplashTarget) return;
          if (categorySwitchTimerRef.current) {
            window.clearTimeout(categorySwitchTimerRef.current);
            categorySwitchTimerRef.current = null;
          }
          if (categorySplashTimerRef.current) {
            window.clearTimeout(categorySplashTimerRef.current);
            categorySplashTimerRef.current = null;
          }
          setCategorySplashTarget(null);
          pendingSplashActionRef.current?.();
          pendingSplashActionRef.current = null;
        }}
      />

      {!activeAdminPage && !isStandaloneAuthPage && (
        <HangingLampTrigger
          darkMode={darkMode}
          onOpen={() => setIsLampModalOpen(true)}
        />
      )}

      <PullChainLampModal
        isOpen={isLampModalOpen}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onClose={() => setIsLampModalOpen(false)}
      />

      {!activeAdminPage && !isStandaloneAuthPage && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.8, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          whileHover={{ scale: 1.08, y: -2 }}
          whileTap={{ scale: 0.94 }}
          transition={{ duration: 0.22, ease: EASE_PREMIUM }}
          onClick={openOnlineOrderFromCart}
          aria-label="Order on WhatsApp"
          title="Order on WhatsApp"
          className="fixed bottom-5 right-4 sm:right-5 z-[74] w-12 h-12 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-[0_10px_26px_rgba(37,211,102,0.45)] border-2 border-white dark:border-[#0d1c14] flex items-center justify-center cursor-pointer"
        >
          <MessageCircle className="w-6 h-6 fill-white/15" />
        </motion.button>
      )}

      <VoiceAIHologramModal
        isOpen={isHeaderVoiceAIModalOpen}
        mode="search"
        catalog={catalog}
        currency={storeConfig.currency}
        language={language}
        cartIds={cart.map((c) => c.id.split('::')[0])}
        onClose={() => setIsHeaderVoiceAIModalOpen(false)}
        onSearchSubmit={(spoken) => {
          setSearchQuery(spoken);
          openSearchPage(spoken, true);
        }}
        onOpenProduct={(p) => openProductPage(p)}
        onAddToCart={(p) => handleAddToCart(p)}
      />

      <DailyRewardCoinsModal
        isOpen={isDailyRewardOpen}
        wallet={coinWallet}
        ownerCoins={ownerCoins}
        language={language}
        onClaimReward={handleClaimDailyReward}
        onCelebrateComplete={handleDailyRewardCelebration}
        onClose={() => setIsDailyRewardOpen(false)}
      />

      <ConfettiBurstOverlay triggerKey={confettiTriggerKey} />

      <UpdateAvailableModal
        isOpen={pwaUpdate.updateAvailable}
        latestUpdate={pwaUpdate.latestUpdate}
        candidateVersion={pwaUpdate.candidateVersion}
        currentVersion={pwaUpdate.currentVersion}
        isUpdating={pwaUpdate.isUpdating}
        onUpdateNow={() => void pwaUpdate.applyUpdate()}
        onLater={pwaUpdate.dismissUpdate}
      />

      <OfflineIndicator />
    </div>
    </MotionConfig>
  );
}
