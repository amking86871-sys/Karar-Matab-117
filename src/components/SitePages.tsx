import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Film,
  HelpCircle,
  Leaf,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  PackageCheck,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Star,
  Truck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  ALL_PRODUCTS,
  BASKET_PICK_OPTIONS,
  BUNDLE_DEALS,
  CUSTOM_BASKETS,
  DealMediaItem,
  DEFAULT_DEAL_MEDIA_ITEMS,
  FLASH_OFFER_PRODUCTS,
  HEALTH_CATEGORIES,
  SUPER_DEALS,
  UPCOMING_FORMULATIONS,
  BasketDeal,
  HakeemProfileConfig,
  Product,
  formatStorePrice,
} from '../data/products';
import { trackWcOrder } from '../lib/woocommerceStoreApi';
import { supabase } from '../lib/supabase';
import { CategoryRecord, submitContactMessage, trackSupabaseOrder } from '../lib/supabaseService';
import {
  OnlineOrderContext,
  PlacedOrder,
  buildWhatsAppOrderUrl,
  launchWhatsAppLink,
} from './StoreModals';
import { SendAnimatedButton } from './SendAnimatedButton';
import { StoreProductCard } from './StoreProductCard';
import type { FlightSourceRect } from './FlyingProductOverlay';
import {
  AmbientBotanicalBackdrop,
  AnimatedImageReveal,
  EASE_PREMIUM,
  MaskedTextReveal,
  ScrollRevealSection,
  StaggerGrid,
  StaggerItem,
} from './MotionPrimitives';
import { LivePackageTrackerCard } from './LivePackageTrackerCard';
import { ThermalReceiptPrinter } from './ThermalReceiptPrinter';
import { DealMediaShowcase } from './DealMediaShowcase';
import { PractitionerDisclaimer } from './TrustAndGuideSections';

export type SitePageId =
  | 'remedies'
  | 'deals'
  | 'videos'
  | 'baskets'
  | 'affiliate-store'
  | 'affiliate-products'
  | 'consult'
  | 'blog'
  | 'track'
  | 'about'
  | 'contact'
  | 'faq'
  | 'privacy'
  | 'delivery'
  | 'returns'
  | 'terms'
  | 'login'
  | 'signup';

export interface BlogArticle {
  id: string;
  title: string;
  readTime: string;
  category: string;
  summary: string;
  content: string[];
  relatedProductId: string;
}

export const INITIAL_BLOG_ARTICLES: BlogArticle[] = [
  {
    id: 'shilajit-vitality',
    title: 'How Pure Himalayan Shilajit Restores Daily Vitality & Stamina',
    readTime: '4 min read',
    category: "Men's Vitality",
    summary:
      'Discover why classical Unani Hakims prize purified mountain Shilajit rich in fulvic acid and 84+ trace minerals.',
    content: [
      'In classical Tibb-e-Unani, authentic Shilajit (Salajeet) is purified using herbal decoctions so heavy impurities are removed while preserving its natural fulvic mineral matrix.',
      'Taken in a pea-sized portion dissolved in warm milk or lukewarm water, it supports cellular energy metabolism, reduces afternoon fatigue, and promotes healthy recovery after physical work.',
      'At Karar Matab, every batch is shade-purified and tested for clean solubility before jarring.',
    ],
    relatedProductId: 'best-1',
  },
  {
    id: 'gut-balance-unani',
    title: 'Gentle Gut & Piles Comfort with Classical Triphala & Majoon e Ajeeb',
    readTime: '3 min read',
    category: 'Piles & Gut Care',
    summary:
      'Learn how balancing digestive heat (Safra) with cooling fruits and figs keeps bowel movement effortless.',
    content: [
      'Chronic constipation and acidity often stem from dry digestive heat. Harsh chemical laxatives irritate the gut lining over time.',
      'Classical Unani remedies combine Anjeer (figs), Triphala (Amla, Haritaki, Bibhitaki), and gentle carminative herbs to soften digestion naturally without dependency.',
      'Pairing warm water in the morning with light herbal churna restores regular comfort within days.',
    ],
    relatedProductId: 'flash-2',
  },
  {
    id: 'cold-pressed-oils',
    title: 'Cold-Pressed Argan & Juniper Oils for Joint Mobility and Hair Roots',
    readTime: '5 min read',
    category: 'Herbal Oils',
    summary:
      'Why slow-infused botanical oils penetrate deeper than mineral-oil blends for knee stiffness and scalp dryness.',
    content: [
      'Mineral oil sits on top of the skin without nourishing follicles or joints. Cold-pressed Unani oils retain natural fatty acids and warming herbal essences.',
      'Massaging warm Argan & Karishar oil into knees and shoulders for 5 minutes before sleep stimulates local circulation and eases morning stiffness.',
      'For hair fall, weekly scalp massage with Juniper Hair Relief nourishes dry roots naturally.',
    ],
    relatedProductId: 'flash-4',
  },
  {
    id: 'seasonal-immunity',
    title: 'Building Family Immunity Naturally with Tulsi, Amla & Moringa',
    readTime: '4 min read',
    category: 'Immunity & Stamina',
    summary:
      'Simple daily Unani habits using Vitamin C-rich Amla, adaptogenic Tulsi, and iron-boosting herbal tonics.',
    content: [
      'Seasonal weather changes challenge throat comfort and energy levels across all age groups.',
      'Combining sun-dried Amla powder with Tulsi extract capsules delivers bioavailable antioxidants and gentle respiratory protection throughout the year.',
    ],
    relatedProductId: 'buy-2',
  },
];

function PageBreadcrumb({
  title,
  onBackHome,
}: {
  title: string;
  onBackHome: () => void;
}) {
  return (
    <div className="bg-white dark:bg-[#0e1b14] border-b border-gray-200 dark:border-emerald-900">
      <div className="max-w-[980px] mx-auto px-4 py-3 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
          <span className="text-gray-300 dark:text-emerald-800">/</span>
          <span className="font-bold text-gray-900 dark:text-white">{title}</span>
        </div>
        <span className="text-[11px] font-semibold text-[#054223] dark:text-emerald-300 hidden sm:inline">
          100% Pure Unani Herbal Care
        </span>
      </div>
    </div>
  );
}

export function SitePages({
  page,
  catalog = ALL_PRODUCTS,
  categories = HEALTH_CATEGORIES,
  currency = 'PKR',
  dealMediaItems = DEFAULT_DEAL_MEDIA_ITEMS,
  orders,
  user,
  initialTrackOrderId,
  blogs = INITIAL_BLOG_ARTICLES,
  hakeemProfile,
  whatsappNumber = '+92 309 7668510',
  onLogin,
  onLogout,
  onBackHome,
  onNavigatePage,
  onOpenCategory,
  onOpenProduct,
  onAddToCart,
  onAddCustomBasket,
  onOpenOnlineSend,
}: {
  page: SitePageId;
  catalog?: Product[];
  categories?: CategoryRecord[];
  currency?: 'PKR' | 'USD' | 'AED';
  dealMediaItems?: DealMediaItem[];
  orders: PlacedOrder[];
  user: { name: string; email: string } | null;
  initialTrackOrderId?: string | null;
  blogs?: BlogArticle[];
  hakeemProfile?: HakeemProfileConfig;
  whatsappNumber?: string;
  onLogin: (user: { name: string; email: string }, token: string) => void;
  onLogout: () => void;
  onBackHome: () => void;
  onNavigatePage: (page: SitePageId) => void;
  onOpenCategory: (categoryName: string) => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product, sourceRect?: FlightSourceRect) => void;
  onAddCustomBasket: (basket: BasketDeal, selectedNames: string[], discountedPrice: number) => void;
  onOpenOnlineSend?: (ctx: OnlineOrderContext) => void;
}) {
  // Remedies page state
  const [remedyFilter, setRemedyFilter] = useState<string>('All');
  const [remedySort, setRemedySort] = useState<'featured' | 'asc' | 'desc'>('featured');

  // Basket builder page state
  const [pickedItems, setPickedItems] = useState<string[]>([
    'Pure Shilajit',
    'Herbal Capsules',
    'Majoon e Ajeeb',
  ]);

  // Consult form state
  const [consultName, setConsultName] = useState('');
  const [consultPhone, setConsultPhone] = useState('');
  const [consultType, setConsultType] = useState<'WhatsApp Online' | 'In-Clinic Matab'>('WhatsApp Online');
  const [consultPreferredSlot, setConsultPreferredSlot] = useState('');
  const [consultConcern, setConsultConcern] = useState(
    categories[0]?.name || HEALTH_CATEGORIES[0].name
  );
  const [consultNotes, setConsultNotes] = useState('');
  const [consultDone, setConsultDone] = useState(false);
  const [consultError, setConsultError] = useState<string | null>(null);
  const [consultSubmitting, setConsultSubmitting] = useState(false);

  // Blog expanded article
  const [expandedBlogId, setExpandedBlogId] = useState<string | null>(
    (blogs && blogs[0]?.id) || INITIAL_BLOG_ARTICLES[0].id
  );

  // Track order lookup
  const [trackInput, setTrackInput] = useState(initialTrackOrderId || '');
  const [remoteTrackedOrder, setRemoteTrackedOrder] = useState<PlacedOrder | null>(null);
  const [trackingLookupBusy, setTrackingLookupBusy] = useState(false);
  const [trackingSearched, setTrackingSearched] = useState(false);
  const [selectedStepIdx, setSelectedStepIdx] = useState<number | null>(null);

  // Contact form
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSubmitting, setContactSubmitting] = useState(false);

  // Login / Sign Up page state
  const [authMode, setAuthMode] = useState<'login' | 'register'>(() =>
    page === 'signup' ? 'register' : 'login'
  );
  const [authFullName, setAuthFullName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    if (page === 'signup') {
      setAuthMode('register');
      setAuthError(null);
      setAuthNotice(null);
    } else if (page === 'login') {
      setAuthMode('login');
      setAuthError(null);
      setAuthNotice(null);
    }
  }, [page]);

  const runOrderLookup = async (rawQuery: string) => {
    const cleaned = rawQuery.trim().replace(/^#/, '').trim();
    if (!cleaned) {
      setRemoteTrackedOrder(null);
      setTrackingSearched(false);
      return;
    }
    setTrackingLookupBusy(true);
    setTrackingSearched(true);
    try {
      // 1. If this matches a WooCommerce order (numeric ID with stored order key or email), fetch live WC status first
      if (/^\d+$/.test(cleaned)) {
        const localMatch = orders.find(
          (o) =>
            o.orderId.replace(/^#/, '').trim() === cleaned ||
            (o.wcOrderId && String(o.wcOrderId) === cleaned)
        );
        const lookupEmail = localMatch?.email || '';
        const lookupKey = localMatch?.wcOrderKey || '';
        if (lookupEmail || lookupKey) {
          const wcRes = await trackWcOrder(cleaned, {
            email: lookupEmail || undefined,
            orderKey: lookupKey || undefined,
          });
          if (wcRes.ok && wcRes.order) {
            setRemoteTrackedOrder(wcRes.order);
            return;
          }
        }
      }

      // 2. Fallback: Supabase / local Express tracking
      const supaOrd = await trackSupabaseOrder(cleaned);
      if (supaOrd) {
        setRemoteTrackedOrder(supaOrd);
        return;
      }
      const res = await fetch(`/api/orders/${encodeURIComponent(cleaned)}`);
      if (res.ok) {
        const data = (await res.json()) as { order?: PlacedOrder };
        setRemoteTrackedOrder(data.order || null);
      } else {
        setRemoteTrackedOrder(null);
      }
    } catch {
      setRemoteTrackedOrder(null);
    } finally {
      setTrackingLookupBusy(false);
    }
  };

  useEffect(() => {
    if (page === 'track' && initialTrackOrderId) {
      setTrackInput(initialTrackOrderId);
    }
  }, [page, initialTrackOrderId]);

  useEffect(() => {
    if (page !== 'track') return;
    const cleaned = trackInput.trim().replace(/^#/, '').trim();
    if (!cleaned) {
      setTrackingSearched(false);
      if (orders.length > 0) {
        let active = true;
        const refreshLatest = () => {
          trackSupabaseOrder(orders[0].orderId)
            .then((supaOrd) => {
              if (active && supaOrd) setRemoteTrackedOrder(supaOrd);
            })
            .catch(() => {});
        };
        refreshLatest();
        const pollId = window.setInterval(refreshLatest, 6000);
        return () => {
          active = false;
          window.clearInterval(pollId);
        };
      }
      setRemoteTrackedOrder(null);
      return;
    }

    const timer = window.setTimeout(() => {
      void runOrderLookup(cleaned);
    }, 300);
    const pollId = window.setInterval(() => {
      void trackSupabaseOrder(cleaned).then((supaOrd) => {
        if (supaOrd) setRemoteTrackedOrder(supaOrd);
      });
    }, 6000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(pollId);
    };
  }, [page, trackInput, orders]);

  useEffect(() => {
    if (page !== 'track' || !supabase) return;
    const activeCode = (remoteTrackedOrder?.orderId || trackInput.trim().replace(/^#/, '') || orders[0]?.orderId || '').trim();
    if (!activeCode) return;

    const channel = supabase
      .channel(`order-track-${activeCode}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders' },
        (payload) => {
          const updatedCode = String((payload.new as Record<string, unknown>)?.order_code || '');
          if (updatedCode.toLowerCase() === activeCode.toLowerCase()) {
            void runOrderLookup(activeCode);
          }
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [page, remoteTrackedOrder?.orderId, trackInput, orders]);

  const filteredRemedies = useMemo(() => {
    const base =
      remedyFilter === 'All'
        ? catalog
        : catalog.filter((p) => p.category === remedyFilter);
    if (remedySort === 'asc') return [...base].sort((a, b) => a.price - b.price);
    if (remedySort === 'desc') return [...base].sort((a, b) => b.price - a.price);
    return base;
  }, [catalog, remedyFilter, remedySort]);

  const toggleBasketPick = (name: string) => {
    if (pickedItems.includes(name)) {
      setPickedItems(pickedItems.filter((n) => n !== name));
    } else if (pickedItems.length < 3) {
      setPickedItems([...pickedItems, name]);
    } else {
      setPickedItems([...pickedItems.slice(1), name]);
    }
  };

  const customSumOriginal = pickedItems.reduce((acc, name) => {
    const opt = BASKET_PICK_OPTIONS.find((o) => o.name === name);
    return acc + (opt ? opt.price : 1499);
  }, 0);
  const customDiscounted = Math.round(customSumOriginal * 0.7);

  /* ----------------------------- 1. REMEDIES PAGE ---------------------------- */
  if (page === 'remedies') {
    return (
      <main className="flex-1 bg-[#f7f9f7] dark:bg-[#0b1610]">
        <PageBreadcrumb title="All Herbal Remedies" onBackHome={onBackHome} />
        <section className="relative overflow-hidden bg-gradient-to-r from-[#043c22] via-[#074d1b] to-[#043c22] text-white py-6">
          <AmbientBotanicalBackdrop variant="hero" />
          <div className="max-w-[980px] mx-auto px-4 flex flex-wrap items-center justify-between gap-4 relative z-10">
            <div>
              <span className="inline-block bg-[#e61610] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full mb-1.5">
                HOT FORMULATIONS
              </span>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
                <MaskedTextReveal>Complete Unani Herbal Remedies Catalog</MaskedTextReveal>
              </h1>
              <p className="text-xs sm:text-sm text-green-100 mt-1">
                Browse every pure herbal resin, powder, capsule, syrup, and oil prepared at Karar Matab.
              </p>
            </div>
            <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-2 text-xs">
              <SlidersHorizontal className="w-4 h-4 text-[#facc15]" />
              <select
                value={remedySort}
                onChange={(e) => setRemedySort(e.target.value as 'featured' | 'asc' | 'desc')}
                className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer"
              >
                <option value="featured" className="text-gray-900">Sort: Featured</option>
                <option value="asc" className="text-gray-900">Price: Low to High</option>
                <option value="desc" className="text-gray-900">Price: High to Low</option>
              </select>
            </div>
          </div>
        </section>

        <section className="bg-[#fef4d0] dark:bg-[#142318] border-b border-amber-200/70 dark:border-emerald-900 py-3">
          <div className="max-w-[980px] mx-auto px-4 flex flex-wrap items-center gap-2">
            {['All', ...categories.map((c) => c.name)].map((cat) => (
              <motion.button
                key={cat}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setRemedyFilter(cat)}
                className={`text-xs font-bold px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                  remedyFilter === cat
                    ? 'bg-[#074d1b] text-white'
                    : 'bg-white dark:bg-[#13241b] text-gray-800 dark:text-gray-100 border border-amber-200 dark:border-emerald-800 hover:border-[#074d1b]'
                }`}
              >
                {cat}
              </motion.button>
            ))}
          </div>
        </section>

        <ScrollRevealSection className="py-7">
          <StaggerGrid
            key={`rem-${remedyFilter}-${remedySort}`}
            className="max-w-[980px] mx-auto px-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
            stagger={0.04}
          >
            {filteredRemedies.map((product) => (
              <StaggerItem key={`rem-${product.id}`}>
                <StoreProductCard
                  product={product}
                  currency={currency}
                  onOpenProduct={onOpenProduct}
                  onAddToCart={(p) => onAddToCart(p)}
                />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </ScrollRevealSection>
      </main>
    );
  }

  /* ------------------------------ 1B. VIDEOS & IMAGES PAGE ------------------- */
  if (page === 'videos') {
    const visibleMedia = (dealMediaItems || []).filter(
      (item) => item.isVisible !== false && Boolean(item.mediaUrl?.trim())
    );
    return (
      <main className="flex-1 bg-[#f7faf6] dark:bg-[#0b1710]">
        <PageBreadcrumb title="Videos & Images" onBackHome={onBackHome} />
        <section className="relative overflow-hidden bg-gradient-to-r from-[#043c22] via-[#074d1b] to-[#043c22] text-white py-6">
          <AmbientBotanicalBackdrop variant="hero" />
          <div className="max-w-[980px] mx-auto px-4 flex flex-wrap items-center justify-between gap-4 relative z-10">
            <div>
              <span className="inline-flex items-center gap-1.5 bg-[#facc15] text-[#142611] text-[10px] font-extrabold px-2.5 py-0.5 rounded-full mb-1.5">
                <Film className="w-3 h-3" />
                <span>VIDEOS &amp; IMAGES</span>
              </span>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
                <MaskedTextReveal>Karar Matab Videos &amp; Photo Gallery</MaskedTextReveal>
              </h1>
              <p className="text-xs sm:text-sm text-green-100 mt-1">
                Watch Unani herbal showcase videos and browse dispensary images.
              </p>
            </div>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={onBackHome}
              className="btn-sheen bg-[#dcb555] hover:bg-[#e5bf60] text-[#1c2312] font-bold text-xs px-4 py-2.5 rounded-md cursor-pointer"
            >
              Back to Home →
            </motion.button>
          </div>
        </section>

        {visibleMedia.length > 0 ? (
          <DealMediaShowcase items={visibleMedia} isStandalonePage />
        ) : (
          <div className="max-w-[980px] mx-auto px-4 py-12 text-center space-y-3">
            <Film className="w-10 h-10 text-[#074d1b] mx-auto opacity-60" />
            <h2 className="font-display font-bold text-lg text-gray-900 dark:text-white">
              No videos or images added yet
            </h2>
            <p className="text-xs text-gray-600 dark:text-emerald-200/75 max-w-md mx-auto">
              Admin can upload videos and images anytime from the Videos &amp; Images tab in the Admin Panel.
            </p>
            <button
              type="button"
              onClick={onBackHome}
              className="px-4 py-2 rounded-lg bg-[#074d1b] text-white text-xs font-bold cursor-pointer"
            >
              Return Home
            </button>
          </div>
        )}
      </main>
    );
  }

  /* ------------------------------ 2. DEALS PAGE ------------------------------ */
  if (page === 'deals') {
    return (
      <main className="flex-1 bg-[#fdf4d1]">
        <PageBreadcrumb title="Combo & Super Deals (Save Up to 50%)" onBackHome={onBackHome} />
        <section className="relative overflow-hidden bg-gradient-to-r from-[#043c22] via-[#074d1b] to-[#043c22] text-white py-6">
          <AmbientBotanicalBackdrop variant="hero" />
          <div className="max-w-[980px] mx-auto px-4 flex flex-wrap items-center justify-between gap-4 relative z-10">
            <div>
              <span className="inline-block bg-[#facc15] text-[#142611] text-[10px] font-extrabold px-2.5 py-0.5 rounded-full mb-1.5">
                SAVE 30% TO 50%
              </span>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
                <MaskedTextReveal>Karar Matab Combo Deals &amp; Flash Offers</MaskedTextReveal>
              </h1>
              <p className="text-xs sm:text-sm text-green-100 mt-1">
                Bundle packs, super savings, and limited-time flash offers with Free Delivery over Rs. 2,000.
              </p>
            </div>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onNavigatePage('baskets')}
              className="btn-sheen bg-[#dcb555] hover:bg-[#e5bf60] text-[#1c2312] font-bold text-xs px-4 py-2.5 rounded-md cursor-pointer"
            >
              Build Your Custom 3-Piece Basket →
            </motion.button>
          </div>
        </section>

        <ScrollRevealSection className="py-6">
          <div className="max-w-[980px] mx-auto px-4 space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display font-extrabold text-lg text-gray-900">
                  <MaskedTextReveal>Bundle Deals (Save Rs. 1,000+)</MaskedTextReveal>
                </h2>
              </div>
              <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-4" stagger={0.06}>
                {(catalog.filter((p) => p.section === 'bundle').length > 0
                  ? catalog.filter((p) => p.section === 'bundle')
                  : BUNDLE_DEALS
                ).map((bundle) => (
                  <StaggerItem key={bundle.id}>
                    <div className="herbal-card-hover bg-white rounded-xl border border-amber-200 hover:border-[#074d1b]/60 p-4 flex flex-col justify-between shadow-xs h-full">
                      <button onClick={() => onOpenProduct(bundle)} className="text-left cursor-pointer group">
                        <div className="h-32 bg-[#fafafa] rounded-lg border border-gray-100 flex items-center justify-center p-2 mb-3 overflow-hidden">
                          <AnimatedImageReveal
                            src={bundle.image}
                            alt={bundle.name}
                            className="max-h-28 object-contain group-hover:scale-108 transition-transform duration-300"
                          />
                        </div>
                        <div className="flex items-center gap-1 text-xs mb-1">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-[#f59e0b] text-[#f59e0b]" />
                          ))}
                          <span className="text-gray-600 ml-1 tabular-nums">({bundle.rating?.toFixed(1)})</span>
                        </div>
                        <h3 className="font-bold text-sm text-gray-900 group-hover:text-[#074d1b] transition-colors">
                          {bundle.name}
                        </h3>
                        <p className="text-xs text-gray-600 mt-1">{bundle.description}</p>
                      </button>
                      <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
                        <div className="tabular-nums">
                          {bundle.originalPrice && (
                            <span className="text-xs text-gray-400 line-through mr-1.5">
                              Rs. {bundle.originalPrice.toLocaleString()}
                            </span>
                          )}
                          <span className="font-extrabold text-base text-[#054223]">
                            PKR {bundle.price.toLocaleString()}
                          </span>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={(e) => {
                            const r = e.currentTarget.getBoundingClientRect();
                            onAddToCart(bundle, { left: r.left, top: r.top, width: r.width, height: r.height });
                          }}
                          className="btn-sheen bg-[#074d1b] hover:bg-[#053b14] text-white text-xs font-bold px-3.5 py-2 rounded-md cursor-pointer"
                        >
                          Add Bundle
                        </motion.button>
                      </div>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerGrid>
            </div>

            <div>
              <h2 className="font-display font-extrabold text-lg text-gray-900 mb-3">
                <MaskedTextReveal>Super Deals &amp; Flash Offers</MaskedTextReveal>
              </h2>
              <StaggerGrid className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3" stagger={0.04}>
                {(catalog.some((p) => p.section === 'super' || p.section === 'flash-grid')
                  ? catalog.filter((p) => p.section === 'super' || p.section === 'flash-grid')
                  : [...SUPER_DEALS, ...FLASH_OFFER_PRODUCTS]
                ).map((deal) => (
                  <StaggerItem key={`deal-${deal.id}`}>
                    <StoreProductCard
                      product={deal}
                      currency={currency}
                      compact
                      onOpenProduct={onOpenProduct}
                      onAddToCart={(p, rect) => onAddToCart(p, rect)}
                    />
                  </StaggerItem>
                ))}
              </StaggerGrid>
            </div>
          </div>
        </ScrollRevealSection>
      </main>
    );
  }

  /* --------------------------- 3. CUSTOM BASKETS PAGE ------------------------ */
  if (page === 'baskets') {
    return (
      <main className="flex-1 bg-[#e5f5df]">
        <PageBreadcrumb title="Custom Herbal Baskets (Pick Any 3 & Save 30%)" onBackHome={onBackHome} />
        <section className="relative overflow-hidden bg-gradient-to-r from-[#043c22] via-[#074d1b] to-[#043c22] text-white py-6">
          <AmbientBotanicalBackdrop variant="hero" />
          <div className="max-w-[980px] mx-auto px-4 relative z-10">
            <span className="inline-block bg-[#dcb555] text-[#1c2312] text-[10px] font-extrabold px-2.5 py-0.5 rounded-full mb-1.5">
              BUILD YOURS · SAVE 30%
            </span>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
              <MaskedTextReveal>Build Your Custom 3-Piece Herbal Basket</MaskedTextReveal>
            </h1>
            <p className="text-xs sm:text-sm text-green-100 mt-1">
              Select any 3 pure Unani products below to unlock an instant 30% discount, or add a ready-made care basket.
            </p>
          </div>
        </section>

        <ScrollRevealSection className="py-6">
          <div className="max-w-[980px] mx-auto px-4 space-y-6">
            {/* Interactive 3-Item Picker */}
            <div className="bg-white rounded-2xl border border-[#b5dcb0] p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="font-display font-extrabold text-base text-[#054223]">
                    Step 1: Pick Any 3 Herbal Items ({pickedItems.length}/3 Selected)
                  </h2>
                  <p className="text-xs text-gray-600">
                    Currently selected: <strong>{pickedItems.join(' + ') || 'None'}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right tabular-nums">
                    <p className="text-[11px] text-gray-400 line-through">
                      Rs. {customSumOriginal.toLocaleString()}
                    </p>
                    <p className="text-base font-extrabold text-[#054223]">
                      PKR {customDiscounted.toLocaleString()}{' '}
                      <span className="text-xs text-[#e61610]">(30% OFF)</span>
                    </p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    disabled={pickedItems.length !== 3}
                    onClick={() =>
                      onAddCustomBasket(
                        CUSTOM_BASKETS[0],
                        pickedItems,
                        customDiscounted
                      )
                    }
                    className="btn-sheen bg-[#074d1b] hover:bg-[#053b14] disabled:opacity-40 text-white text-xs font-bold px-4 py-2.5 rounded-md cursor-pointer"
                  >
                    Add Custom Basket to Cart
                  </motion.button>
                </div>
              </div>

              <StaggerGrid className="grid grid-cols-2 sm:grid-cols-5 gap-3" stagger={0.04}>
                {BASKET_PICK_OPTIONS.map((opt) => {
                  const active = pickedItems.includes(opt.name);
                  return (
                    <StaggerItem key={opt.id}>
                      <motion.button
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => toggleBasketPick(opt.name)}
                        className={`w-full h-full p-3 rounded-xl border text-center flex flex-col items-center transition-all cursor-pointer ${
                          active
                            ? 'bg-[#e9f8e6] border-[#074d1b] ring-2 ring-[#074d1b]/30'
                            : 'bg-white border-gray-200 hover:border-[#074d1b]'
                        }`}
                      >
                        <img src={opt.image} alt={opt.name} className="h-14 object-contain mb-2" />
                        <span className="text-xs font-bold text-gray-900">{opt.name}</span>
                        <span className="text-[11px] text-gray-500 tabular-nums">
                          PKR {opt.price.toLocaleString()}
                        </span>
                        <span
                          className={`mt-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            active ? 'bg-[#074d1b] text-white' : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {active ? 'Selected ✓' : 'Select'}
                        </span>
                      </motion.button>
                    </StaggerItem>
                  );
                })}
              </StaggerGrid>
            </div>

            {/* Ready-made Preset Baskets */}
            <div>
              <h2 className="font-display font-extrabold text-base text-[#054223] mb-3">
                <MaskedTextReveal>Or Choose a Pre-Curated 3-Piece Basket</MaskedTextReveal>
              </h2>
              <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-4" stagger={0.06}>
                {CUSTOM_BASKETS.map((basket) => (
                  <StaggerItem key={basket.id}>
                    <div className="herbal-card-hover bg-[#fbf5e0] rounded-xl border border-[#b5dcb0] p-4 flex flex-col items-center text-center h-full justify-between">
                      <AnimatedImageReveal src={basket.image} alt={basket.name} className="h-20 object-contain mb-2" />
                      <h3 className="font-bold text-sm text-gray-900">{basket.name}</h3>
                      <p className="text-xs text-gray-600 mt-1">{basket.description}</p>
                      <p className="text-base font-extrabold text-[#054223] my-2 tabular-nums">
                        Rs. {basket.price.toLocaleString()}
                      </p>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() =>
                          onAddCustomBasket(basket, basket.defaultItems, basket.price)
                        }
                        className="btn-sheen w-full bg-[#074d1b] hover:bg-[#053b14] text-white text-xs font-bold py-2 rounded-md cursor-pointer"
                      >
                        Add This Basket to Cart
                      </motion.button>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerGrid>
            </div>
          </div>
        </ScrollRevealSection>
      </main>
    );
  }

  /* --------------------------- 4. HAKEEM CONSULT PAGE ------------------------ */
  if (page === 'consult') {
    const resolvedPhoto = (hakeemProfile?.photoUrl || '').trim();
    const resolvedName = (hakeemProfile?.name || '').trim() || '[Practitioner Name Placeholder]';
    const resolvedQual = (hakeemProfile?.qualifications || '').trim() || '[Qualification Placeholder]';
    const resolvedReg = (hakeemProfile?.registrationNumber || '').trim() || '[Placeholder]';
    const resolvedExp = (hakeemProfile?.experience || '').trim() || '[Placeholder]';
    const resolvedSpec = (hakeemProfile?.specialization || '').trim() || '[Placeholder]';
    const resolvedAddress = (hakeemProfile?.clinicAddress || '').trim() || '[Clinic Address — City, Pakistan]';
    const resolvedTimings = (hakeemProfile?.clinicTimings || '').trim() || '[Clinic Timings Placeholder]';
    const resolvedPhone = (hakeemProfile?.contactPhone || whatsappNumber || '+92 309 7668510').trim();
    const consultWaMsg =
      'Assalam-o-Alaikum Hakeem Sahib! I would like to book an online Unani consultation via Karar Matab.';
    const consultWaUrl = buildWhatsAppOrderUrl(consultWaMsg, resolvedPhone);

    return (
      <main className="flex-1 bg-[#FAF8F2] dark:bg-[#0b1610]">
        <PageBreadcrumb title="Hakeem Consultation & Booking" onBackHome={onBackHome} />
        <section className="relative overflow-hidden bg-gradient-to-r from-[#043c22] via-[#054223] to-[#022a16] text-white py-8">
          <AmbientBotanicalBackdrop variant="hero" />
          <div className="max-w-[980px] mx-auto px-4 relative z-10 space-y-2">
            <span className="inline-flex items-center gap-1.5 bg-[#dcb555]/20 border border-[#dcb555]/50 text-[#f2df9e] text-[10.5px] font-bold tracking-wide px-3 py-1 rounded-full">
              <Leaf className="w-3.5 h-3.5 text-[#dcb555]" />
              <span>ONLINE &amp; IN-CLINIC CONSULTATION</span>
            </span>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
              <MaskedTextReveal>Consult With Our Unani Hakeem</MaskedTextReveal>
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-2xl leading-relaxed">
              Book an appointment below or message us directly on WhatsApp for personalized guidance based on your wellness concern and current routine.
            </p>
          </div>
        </section>

        <ScrollRevealSection className="py-8 sm:py-10">
          <div className="max-w-[980px] mx-auto px-4 grid md:grid-cols-12 gap-6 items-start">
            {/* Booking Form */}
            <div className="md:col-span-7 bg-white dark:bg-[#13241b] rounded-3xl border border-[#e3dac4] dark:border-emerald-900 p-6 sm:p-7 shadow-sm">
              {consultDone ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.35, ease: EASE_PREMIUM }}
                  className="text-center py-6 space-y-3"
                >
                  <CheckCircle2 className="w-12 h-12 text-[#19b34a] mx-auto" />
                  <h2 className="font-display font-bold text-xl text-[#054223] dark:text-white">
                    Appointment Request Saved!
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-300 max-w-md mx-auto">
                    Thank you, <strong>{consultName}</strong>. Your <strong>{consultType}</strong> request for{' '}
                    <strong>{consultConcern}</strong> has been saved. Our matab desk will contact{' '}
                    <strong>{consultPhone}</strong> to confirm your time slot.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                    <a
                      href={consultWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-sheen px-5 py-2.5 rounded-xl bg-[#dcb555] hover:bg-[#c59b38] text-[#142611] text-xs font-extrabold inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Message on WhatsApp</span>
                    </a>
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        setConsultDone(false);
                        setConsultName('');
                        setConsultPhone('');
                        setConsultPreferredSlot('');
                        setConsultNotes('');
                      }}
                      className="px-5 py-2.5 rounded-xl border border-[#054223] text-[#054223] dark:text-white dark:border-emerald-700 text-xs font-bold cursor-pointer"
                    >
                      Book Another Appointment
                    </motion.button>
                  </div>
                </motion.div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!consultName.trim() || !consultPhone.trim()) return;
                    setConsultSubmitting(true);
                    setConsultError(null);
                    const formattedNotes = [
                      `Type: ${consultType}`,
                      consultPreferredSlot.trim() ? `Preferred Time: ${consultPreferredSlot.trim()}` : '',
                      consultNotes.trim() || `Consultation request regarding ${consultConcern}`,
                    ]
                      .filter(Boolean)
                      .join(' | ');
                    try {
                      const res = await submitContactMessage({
                        name: consultName.trim(),
                        email: `${consultPhone.replace(/[^0-9a-zA-Z]/g, '') || 'guest'}@consultation.kararmatab.com`,
                        phone: consultPhone.trim(),
                        subject: `Hakeem Appointment (${consultType}): ${consultConcern}`,
                        message: formattedNotes,
                      });
                      const apiSaved = await fetch('/api/consultations', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          name: consultName.trim(),
                          phone: consultPhone.trim(),
                          concern: consultConcern,
                          notes: formattedNotes,
                        }),
                      })
                        .then((r) => r.ok)
                        .catch(() => false);
                      if (!res.ok && !apiSaved) {
                        setConsultError(
                          res.error || 'Unable to save consultation request right now. Please try WhatsApp.'
                        );
                        return;
                      }
                      setConsultDone(true);
                    } finally {
                      setConsultSubmitting(false);
                    }
                  }}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-2 text-[#054223] dark:text-white">
                    <Calendar className="w-5 h-5 text-[#c59b38]" />
                    <h2 className="font-display font-extrabold text-lg sm:text-xl">
                      Book Your Consultation Appointment
                    </h2>
                  </div>
                  <PractitionerDisclaimer compact />
                  {consultError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                      {consultError}
                    </div>
                  )}
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">Full Name *</label>
                      <input
                        required
                        value={consultName}
                        onChange={(e) => setConsultName(e.target.value)}
                        placeholder="Enter your name"
                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:border-[#054223]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                        WhatsApp / Mobile Number *
                      </label>
                      <input
                        required
                        value={consultPhone}
                        onChange={(e) => setConsultPhone(e.target.value)}
                        placeholder="03XX-XXXXXXX"
                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:border-[#054223]"
                      />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                        Consultation Mode
                      </label>
                      <select
                        value={consultType}
                        onChange={(e) =>
                          setConsultType(e.target.value as 'WhatsApp Online' | 'In-Clinic Matab')
                        }
                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:border-[#054223]"
                      >
                        <option value="WhatsApp Online">WhatsApp Online Consultation</option>
                        <option value="In-Clinic Matab">In-Clinic Matab Visit</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                        Preferred Day / Time
                      </label>
                      <input
                        value={consultPreferredSlot}
                        onChange={(e) => setConsultPreferredSlot(e.target.value)}
                        placeholder="e.g. Tomorrow evening"
                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:border-[#054223]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">Health Concern</label>
                    <select
                      value={consultConcern}
                      onChange={(e) => setConsultConcern(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:border-[#054223]"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                      <option value="Women Care">Women Care</option>
                      <option value="General Wellness">General Wellness</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 mb-1">
                      Symptoms, Duration &amp; Current Medicines
                    </label>
                    <textarea
                      rows={3}
                      value={consultNotes}
                      onChange={(e) => setConsultNotes(e.target.value)}
                      placeholder="Briefly describe your concern, age group, and any current medications..."
                      className="w-full px-3.5 py-2.5 text-sm border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#0e1b14] text-gray-900 dark:text-white focus:outline-none focus:border-[#054223]"
                    />
                  </div>
                  <SendAnimatedButton
                    type="submit"
                    fullWidth
                    variant="emerald"
                    size="md"
                    label="Book Consultation Appointment"
                    sentLabel="Saved!"
                    isSending={consultSubmitting}
                    hasError={Boolean(consultError)}
                    disabled={consultSubmitting}
                    className="btn-sheen"
                  />
                </form>
              )}
            </div>

            {/* Live Practitioner Summary Card */}
            <div className="md:col-span-5 space-y-4">
              <div className="rounded-3xl bg-white dark:bg-[#13241b] border border-[#e3dac4] dark:border-emerald-900 overflow-hidden shadow-sm">
                <div className="h-1.5 w-full bg-gradient-to-r from-[#054223] via-[#dcb555] to-[#054223]" />
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="w-20 shrink-0 rounded-2xl p-1 bg-[#f5efe0] dark:bg-[#0e1b14] border border-[#dcb555]/75">
                      <div className="aspect-[4/5] w-full rounded-xl bg-[#054223] overflow-hidden flex items-center justify-center">
                        {resolvedPhoto ? (
                          <img
                            src={resolvedPhoto}
                            alt={resolvedName}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <span className="text-[9.5px] text-center font-bold text-[#f2df9e] px-1 leading-tight">
                            Add Photo
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[#8f6d19] dark:text-[#dcb555]">
                        <Leaf className="w-3 h-3" />
                        <span>Matab Practitioner</span>
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="font-display font-extrabold text-base text-[#054223] dark:text-white leading-snug">
                          {resolvedName}
                        </h3>
                        {hakeemProfile?.showVerifiedBadge && (
                          <BadgeCheck className="w-4 h-4 text-[#b58c27] dark:text-[#dcb555]" />
                        )}
                      </div>
                      <p className="text-[11.5px] text-gray-600 dark:text-emerald-100/80">{resolvedQual}</p>
                      <p className="text-[11px] text-gray-500 dark:text-emerald-200/75">
                        Reg. No: <strong className="text-[#054223] dark:text-[#f2df9e]">{resolvedReg}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-[#FAF8F2] dark:bg-[#0e1b14] border border-[#e6dec9] dark:border-emerald-900 p-2.5">
                      <p className="text-[10px] font-bold uppercase text-[#8f6d19] dark:text-[#dcb555]">Experience</p>
                      <p className="font-semibold text-[#054223] dark:text-white mt-0.5 truncate">{resolvedExp}</p>
                    </div>
                    <div className="rounded-xl bg-[#FAF8F2] dark:bg-[#0e1b14] border border-[#e6dec9] dark:border-emerald-900 p-2.5">
                      <p className="text-[10px] font-bold uppercase text-[#8f6d19] dark:text-[#dcb555]">Focus</p>
                      <p className="font-semibold text-[#054223] dark:text-white mt-0.5 truncate">{resolvedSpec}</p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[#ece3cd] dark:border-emerald-900 text-xs text-gray-700 dark:text-emerald-100/85">
                    <p className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#b58c27] dark:text-[#dcb555] shrink-0 mt-0.5" />
                      <span>{resolvedAddress}</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <Clock className="w-4 h-4 text-[#b58c27] dark:text-[#dcb555] shrink-0 mt-0.5" />
                      <span>{resolvedTimings}</span>
                    </p>
                    <p className="flex items-center gap-2 font-semibold text-[#054223] dark:text-[#f2df9e] tabular-nums">
                      <Phone className="w-4 h-4 text-[#b58c27] dark:text-[#dcb555] shrink-0" />
                      <span>{resolvedPhone}</span>
                    </p>
                  </div>

                  <a
                    href={consultWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-sheen w-full px-4 py-2.5 rounded-xl bg-[#dcb555] hover:bg-[#c59b38] text-[#142611] text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp Consultation</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </ScrollRevealSection>
      </main>
    );
  }

  /* -------------------------------- 5. BLOG PAGE ----------------------------- */
  if (page === 'blog') {
    return (
      <main className="flex-1 bg-[#f7f9f7]">
        <PageBreadcrumb title="Unani Hikmat Wellness Blog" onBackHome={onBackHome} />
        <section className="relative overflow-hidden bg-gradient-to-r from-[#043c22] via-[#074d1b] to-[#043c22] text-white py-6">
          <AmbientBotanicalBackdrop variant="hero" />
          <div className="max-w-[980px] mx-auto px-4 relative z-10">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
              <MaskedTextReveal>Karar Matab Hikmat &amp; Herbal Journal</MaskedTextReveal>
            </h1>
            <p className="text-xs sm:text-sm text-green-100 mt-1">
              Practical guides on Unani herbs, daily nutrition, joint comfort, and natural family immunity.
            </p>
          </div>
        </section>

        <ScrollRevealSection className="py-7">
          <StaggerGrid className="max-w-[980px] mx-auto px-4 grid md:grid-cols-2 gap-5" stagger={0.07}>
            {(blogs || INITIAL_BLOG_ARTICLES).map((post) => {
              const related = catalog.find((p) => p.id === post.relatedProductId) || ALL_PRODUCTS.find((p) => p.id === post.relatedProductId);
              const isExpanded = expandedBlogId === post.id;
              return (
                <StaggerItem key={post.id}>
                  <article className="herbal-card-hover bg-white rounded-2xl border border-gray-200 hover:border-[#074d1b]/50 p-5 flex flex-col justify-between shadow-xs h-full">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                        <button
                          onClick={() => onOpenCategory(post.category)}
                          className="font-bold text-[#074d1b] hover:underline cursor-pointer"
                        >
                          {post.category}
                        </button>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {post.readTime}
                        </span>
                      </div>
                      <h2 className="font-display font-extrabold text-base text-gray-900 leading-snug">
                        {post.title}
                      </h2>
                      <p className="text-xs text-gray-600 mt-2 leading-relaxed">{post.summary}</p>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.28, ease: EASE_PREMIUM }}
                            className="overflow-hidden"
                          >
                            <div className="mt-3 pt-3 border-t border-gray-100 space-y-2 text-xs text-gray-700 leading-relaxed">
                              {post.content.map((para, idx) => (
                                <p key={idx}>{para}</p>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                      <button
                        onClick={() => setExpandedBlogId(isExpanded ? null : post.id)}
                        className="text-xs font-bold text-[#074d1b] hover:underline cursor-pointer"
                      >
                        {isExpanded ? 'Show Less' : 'Read Full Article →'}
                      </button>
                      {related && (
                        <motion.button
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onOpenProduct(related)}
                          className="text-xs font-semibold bg-[#eef8eb] text-[#054223] px-3 py-1 rounded-md hover:bg-[#d8f1d2] cursor-pointer"
                        >
                          Shop {related.name}
                        </motion.button>
                      )}
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </ScrollRevealSection>
      </main>
    );
  }

  /* ------------------------------ 6. TRACK ORDER PAGE ------------------------ */
  if (page === 'track') {
    const normalizedInput = trackInput.trim().replace(/^#/, '').toLowerCase();
    const localMatched = normalizedInput
      ? orders.find((o) => o.orderId.replace(/^#/, '').toLowerCase() === normalizedInput) || null
      : orders.length > 0
      ? orders[0]
      : null;
    const matched =
      remoteTrackedOrder &&
      (!normalizedInput ||
        remoteTrackedOrder.orderId.replace(/^#/, '').toLowerCase() === normalizedInput)
        ? remoteTrackedOrder
        : remoteTrackedOrder || localMatched;

    const trackingSteps = [
      {
        key: 'Confirmed',
        label: 'Order Confirmed',
        icon: CheckCircle2,
        detail:
          'Your order has been logged at Karar Matab Dispensary and queued for Unani quality verification.',
      },
      {
        key: 'Preparing Herbal Pack',
        label: 'Preparing Pack',
        icon: Package,
        detail:
          'Our Hakeem & packing desk is freshly measuring, sealing, and tamper-checking your herbal remedies.',
      },
      {
        key: 'Dispatched',
        label: 'Dispatched',
        icon: Truck,
        detail:
          'Your parcel has been handed over to our courier partner for nationwide Cash on Delivery transit.',
      },
      {
        key: 'Delivered',
        label: 'Delivered',
        icon: PackageCheck,
        detail:
          'Parcel delivered to the customer address. Thank you for trusting Karar Matab Pure Unani Care.',
      },
    ] as const;

    const statusLower = (matched?.status || 'Confirmed').toLowerCase();
    const isCancelled = statusLower.includes('cancel');
    const isAwaitingAdmin = Boolean(
      !isCancelled &&
        (matched?.awaitingConfirmation ||
          (matched?.notes?.includes('Awaiting Admin Confirmation') &&
            statusLower === 'confirmed'))
    );
    const activeStepIndex =
      isCancelled || isAwaitingAdmin
        ? -1
        : statusLower.includes('deliver')
        ? 3
        : statusLower.includes('dispatch') || statusLower.includes('ship')
        ? 2
        : statusLower.includes('prepar') || statusLower.includes('pack')
        ? 1
        : 0;
    const focusedStepIdx = selectedStepIdx ?? (activeStepIndex >= 0 ? activeStepIndex : 0);
    const focusedStep = trackingSteps[focusedStepIdx] || trackingSteps[0];
    const progressPct =
      activeStepIndex < 0
        ? 0
        : activeStepIndex === 0
        ? 16
        : activeStepIndex === 1
        ? 45
        : activeStepIndex === 2
        ? 75
        : 100;

    return (
      <main className="flex-1 bg-[#f7f9f7] dark:bg-[#0b1610]">
        <PageBreadcrumb title="Track Your Order" onBackHome={onBackHome} />
        <ScrollRevealSection className="py-8">
          <div className="max-w-[760px] mx-auto px-4 space-y-5">
            <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-900 p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <h1 className="font-display font-extrabold text-xl text-[#054223] dark:text-white">
                  <MaskedTextReveal>Track Your Karar Matab Order</MaskedTextReveal>
                </h1>
                <button
                  type="button"
                  onClick={() => onNavigatePage('remedies')}
                  className="text-xs font-bold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                >
                  Continue Shopping →
                </button>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-300 mb-4">
                Enter your Order ID (e.g. KM-3497) to check live packing and Cash on Delivery dispatch status.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSelectedStepIdx(null);
                  void runOrderLookup(trackInput);
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={trackInput}
                    onChange={(e) => setTrackInput(e.target.value)}
                    placeholder="Enter your Order ID (e.g. KM-3497)..."
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-gray-300 dark:border-emerald-800 rounded-lg bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white focus:outline-none focus:border-[#074d1b]"
                  />
                </div>
                <motion.button
                  type="submit"
                  disabled={trackingLookupBusy || !trackInput.trim()}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  className="btn-sheen bg-[#074d1b] hover:bg-[#053b14] disabled:opacity-50 text-white text-xs font-bold px-5 py-2.5 rounded-lg inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {trackingLookupBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <PackageCheck className="w-4 h-4" />
                  )}
                  <span>{trackingLookupBusy ? 'Checking...' : 'Track Order'}</span>
                </motion.button>
              </form>

              {orders.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                    Your recent orders:
                  </span>
                  {orders.slice(0, 4).map((recent) => (
                    <button
                      key={`chip-${recent.orderId}`}
                      type="button"
                      onClick={() => {
                        setSelectedStepIdx(null);
                        setTrackInput(recent.orderId);
                        void runOrderLookup(recent.orderId);
                      }}
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border transition-colors cursor-pointer ${
                        matched?.orderId === recent.orderId
                          ? 'bg-[#074d1b] text-[#facc15] border-[#074d1b]'
                          : 'bg-[#f3fbf1] dark:bg-[#0e1e15] text-[#054223] dark:text-emerald-200 border-[#c7e8bd] dark:border-emerald-800 hover:bg-[#074d1b] hover:text-white'
                      }`}
                    >
                      #{recent.orderId}
                    </button>
                  ))}
                </div>
              )}

              {trackingLookupBusy && (
                <p className="text-xs text-[#074d1b] dark:text-[#facc15] mt-3 font-semibold flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Fetching live order status from Karar Matab...</span>
                </p>
              )}

              {matched ? (
                <div className="mt-5 p-4 sm:p-5 rounded-xl bg-[#f3fbf1] dark:bg-[#0e1e15] border border-[#c7e8bd] dark:border-emerald-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#c7e8bd]/80 dark:border-emerald-800/80">
                    <div>
                      <span className="font-extrabold text-base text-[#054223] dark:text-[#facc15] flex items-center gap-1.5">
                        <PackageCheck className="w-4 h-4" />
                        Order #{matched.orderId}
                      </span>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        Placed on{' '}
                        {matched.createdAt
                          ? new Date(matched.createdAt).toLocaleString()
                          : 'Recently'}{' '}
                        · {matched.paymentMethod || 'Cash on Delivery'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void runOrderLookup(matched.orderId)}
                        disabled={trackingLookupBusy}
                        className="px-2.5 py-1 rounded-full bg-white dark:bg-[#13241b] border border-[#c7e8bd] dark:border-emerald-800 text-[11px] font-bold text-[#054223] dark:text-emerald-200 hover:bg-[#e3f7df] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className={`w-3 h-3 ${trackingLookupBusy ? 'animate-spin' : ''}`} />
                        <span>Refresh</span>
                      </button>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          isCancelled
                            ? 'bg-red-600 text-white'
                            : isAwaitingAdmin
                            ? 'bg-amber-400 text-[#142611]'
                            : 'bg-[#074d1b] text-[#facc15]'
                        }`}
                      >
                        {isAwaitingAdmin ? 'Pending Confirmation' : matched.status}
                      </span>
                    </div>
                  </div>

                  {/* Animated Live Package Tracker + Admin-Gated Thermal Receipt Printer */}
                  {isAwaitingAdmin && !isCancelled && (
                    <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-800 flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                      <Clock className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span>
                        Waiting for Admin confirmation. Once Admin confirms your order, live delivery tracking advances and your thermal receipt prints automatically.
                      </span>
                    </div>
                  )}

                  <div className="py-2 grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                    <LivePackageTrackerCard
                      orderId={matched.orderId}
                      brandLabel="Karar Matab"
                      productTitle={
                        matched.items?.[0]?.name
                          ? `${matched.items[0].name}${matched.items.length > 1 ? ` + ${matched.items.length - 1} more` : ''}`
                          : `Herbal Order #${matched.orderId}`
                      }
                      productImage={matched.items?.[0]?.image || catalog[0]?.image || '/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png'}
                      updatedLabel={
                        matched.updatedAt
                          ? `Updated ${new Date(matched.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                          : 'Updated just now'
                      }
                      liveStage={Math.max(0, activeStepIndex)}
                      isAwaitingAdmin={isAwaitingAdmin}
                      isCancelled={isCancelled}
                      courierName={matched.courierPartner || 'TCS / Leopards Courier'}
                      trackingNumber={matched.trackingNumber}
                      city={matched.city}
                      recipientName={matched.customerName}
                      busy={trackingLookupBusy}
                      onRefresh={() => void runOrderLookup(matched.orderId)}
                      onSelectStage={(idx) => setSelectedStepIdx(idx)}
                    />

                    <ThermalReceiptPrinter
                      order={matched}
                      locked={isAwaitingAdmin || isCancelled}
                      autoPrint={!isAwaitingAdmin && !isCancelled}
                      autoPrintOnUnlock={true}
                    />
                  </div>

                  {/* Selected Stage Live Details */}
                  {!isCancelled && (
                    <div className="p-3 rounded-lg bg-white dark:bg-[#13241b] border border-[#c7e8bd] dark:border-emerald-800/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <p className="font-bold text-[#054223] dark:text-[#facc15]">
                          Stage {focusedStepIdx + 1}: {focusedStep.label} —{' '}
                          {focusedStepIdx < activeStepIndex
                            ? 'Completed'
                            : focusedStepIdx === activeStepIndex
                            ? 'In Progress'
                            : 'Upcoming'}
                        </p>
                        <p className="text-[11.5px] text-gray-600 dark:text-gray-300 leading-relaxed">
                          {focusedStep.detail}
                        </p>
                      </div>
                      <div className="shrink-0 text-[11px] text-gray-600 dark:text-gray-300 sm:text-right">
                        <p className="font-bold text-[#054223] dark:text-emerald-300">
                          {matched.courierPartner || 'TCS / Leopards Courier'}
                        </p>
                        <p>
                          {matched.trackingNumber
                            ? `AWB: ${matched.trackingNumber}`
                            : `Est. Delivery: 2–4 Working Days`}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-3 text-xs text-gray-700 dark:text-gray-300">
                    <div className="p-3 rounded-lg bg-white/80 dark:bg-[#13241b] border border-gray-200/80 dark:border-emerald-900/70 space-y-1">
                      <p className="font-bold text-[#054223] dark:text-[#facc15]">Delivery Details</p>
                      <p>
                        <strong>Customer:</strong> {matched.customerName}
                      </p>
                      <p>
                        <strong>Phone:</strong> {matched.phone}
                      </p>
                      <p>
                        <strong>Address:</strong> {matched.address}, {matched.city}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-white/80 dark:bg-[#13241b] border border-gray-200/80 dark:border-emerald-900/70 space-y-1">
                      <p className="font-bold text-[#054223] dark:text-[#facc15]">Order Summary</p>
                      <p>
                        <strong>Shipping:</strong> {matched.shippingMethod || 'Standard Courier'}
                      </p>
                      <p>
                        <strong>Items:</strong> {matched.items?.length || 0} item(s)
                      </p>
                      <p className="text-sm font-extrabold text-[#054223] dark:text-emerald-300 tabular-nums pt-0.5">
                        Total Payable: {formatStorePrice(matched.total, currency)}
                      </p>
                    </div>
                  </div>

                  {matched.items && matched.items.length > 0 && (
                    <div className="pt-2 border-t border-[#c7e8bd]/70 dark:border-emerald-800/70 space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Packed Herbal Items
                      </p>
                      <div className="divide-y divide-gray-200/70 dark:divide-emerald-900/60 bg-white/80 dark:bg-[#13241b] rounded-lg border border-gray-200/80 dark:border-emerald-900/70 px-3">
                        {matched.items.map((item, idx) => (
                          <div
                            key={`${item.id}-${idx}`}
                            className="py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="font-semibold text-gray-800 dark:text-gray-100">
                              {item.name} × {item.quantity}
                            </span>
                            <span className="font-bold text-[#054223] dark:text-emerald-300 tabular-nums">
                              {formatStorePrice(item.price * item.quantity, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-5 space-y-5">
                  <div className="p-3.5 rounded-xl bg-[#fef4d0]/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-gray-700 dark:text-amber-100">
                    {trackingSearched && trackInput.trim()
                      ? `No order found matching "${trackInput.trim()}". Please check your Order ID (e.g. KM-3497) and try again.`
                      : 'Enter your Order ID above to view your order, or preview how live Cash on Delivery tracking works below:'}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                    <LivePackageTrackerCard
                      orderId="KM-3497"
                      brandLabel="Karar Matab"
                      productTitle={catalog[0]?.name || 'Pure Shilajit Resin, 30g'}
                      productImage={catalog[0]?.image || '/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png'}
                      updatedLabel="Live tracking preview · Click steps or Track package"
                      liveStage={0}
                      courierName="TCS Courier"
                      trackingNumber="KM 4482 9917"
                      city="Lahore"
                      recipientName="Customer"
                      autoDemo={true}
                    />
                    <ThermalReceiptPrinter
                      order={{
                        orderId: 'KM-3497',
                        customerName: 'Muhammad Bilal',
                        phone: '0300-1234567',
                        address: 'Johar Town',
                        city: 'Lahore',
                        paymentMethod: 'Cash on Delivery',
                        items: [
                          {
                            id: catalog[0]?.id || 'shilajit',
                            name: catalog[0]?.name || 'Pure Shilajit Resin',
                            price: catalog[0]?.price || 1850,
                            image: catalog[0]?.image || '/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png',
                            quantity: 1,
                          },
                          {
                            id: catalog[1]?.id || 'capsule',
                            name: catalog[1]?.name || 'Herbal Vitality Pack',
                            price: catalog[1]?.price || 950,
                            image: catalog[1]?.image || '/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png',
                            quantity: 1,
                          },
                        ],
                        total: (catalog[0]?.price || 1850) + (catalog[1]?.price || 950),
                        createdAt: new Date().toISOString(),
                        status: 'Confirmed',
                      }}
                      locked={false}
                      autoPrint={false}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </ScrollRevealSection>
      </main>
    );
  }

  /* ---------------------------- 7. ABOUT / CONTACT PAGE ---------------------- */
  if (page === 'about' || page === 'contact') {
    return (
      <main className="flex-1 bg-[#f7f9f7]">
        <PageBreadcrumb
          title={page === 'about' ? 'About Karar Matab' : 'Contact Karar Matab'}
          onBackHome={onBackHome}
        />
        <section className="relative overflow-hidden bg-gradient-to-r from-[#043c22] via-[#074d1b] to-[#043c22] text-white py-7">
          <AmbientBotanicalBackdrop variant="hero" />
          <div className="max-w-[980px] mx-auto px-4 relative z-10">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
              <MaskedTextReveal>
                {page === 'about'
                  ? '100% Pure Unani Herbal Care — The Karar Matab Heritage'
                  : 'Contact Karar Matab Customer Support'}
              </MaskedTextReveal>
            </h1>
            <p className="text-xs sm:text-sm text-green-100 mt-1">
              Authentic Unani formulations prepared in clean small batches with nationwide Cash on Delivery.
            </p>
          </div>
        </section>

        <ScrollRevealSection className="py-7">
          <div className="max-w-[980px] mx-auto px-4 grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2.5">
                <Leaf className="w-6 h-6 text-[#074d1b]" />
                <h2 className="font-display font-extrabold text-lg text-gray-900">
                  Our Purity &amp; Quality Promise
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                Karar Matab brings together classical Unani Hikmat manuscripts and hygienic preparation standards. Every jar of Majoon, Shilajit, raw herbal powder, and cold-pressed oil is sourced directly from trusted botanical growers across Pakistan and the Himalayas.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-[#eef8eb] text-center">
                  <p className="text-lg font-extrabold text-[#054223]">100%</p>
                  <p className="text-[11px] text-gray-700">Pure Herbal Care</p>
                </div>
                <div className="p-3 rounded-xl bg-[#fef4d0] text-center">
                  <p className="text-lg font-extrabold text-[#054223]">250+</p>
                  <p className="text-[11px] text-gray-700">Happy Families</p>
                </div>
              </div>
              <div className="space-y-2 text-xs text-gray-700 pt-2 border-t border-gray-100">
                <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-[#074d1b]" /> WhatsApp Desk: +92 309 7668510 (24/7)</p>
                <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-[#074d1b]" /> Email: care@kararmatab.pk</p>
                <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-[#074d1b]" /> Dispensary: Lahore, Pakistan — Nationwide Delivery</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs">
              {contactSent ? (
                <div className="text-center py-8 space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-[#19b34a] mx-auto" />
                  <h3 className="font-bold text-base text-gray-900">Message Received!</h3>
                  <p className="text-xs text-gray-600">
                    Our Karar Matab support team will reply to {contactEmail} shortly.
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      setContactSent(false);
                      setContactName('');
                      setContactEmail('');
                      setContactMsg('');
                    }}
                    className="btn-sheen px-4 py-2 bg-[#074d1b] text-white text-xs font-bold rounded-md cursor-pointer"
                  >
                    Send Another Message
                  </motion.button>
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!contactName.trim() || !contactEmail.trim() || !contactMsg.trim()) return;
                    setContactSubmitting(true);
                    setContactError(null);
                    try {
                      const res = await submitContactMessage({
                        name: contactName.trim(),
                        email: contactEmail.trim(),
                        message: contactMsg.trim(),
                      });
                      if (!res.ok) {
                        setContactError(res.error || 'Could not send message. Please try again.');
                        return;
                      }
                      await new Promise((resolve) => window.setTimeout(resolve, 860));
                      setContactSent(true);
                    } finally {
                      setContactSubmitting(false);
                    }
                  }}
                  className="space-y-3.5"
                >
                  <h2 className="font-display font-extrabold text-lg text-[#054223]">
                    Send Us a Message
                  </h2>
                  {contactError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                      {contactError}
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Your Name</label>
                    <input
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#074d1b]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Email or Phone</label>
                    <input
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@example.com or 03XX-XXXXXXX"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#074d1b]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Message</label>
                    <textarea
                      required
                      rows={3}
                      value={contactMsg}
                      onChange={(e) => setContactMsg(e.target.value)}
                      placeholder="How can Karar Matab assist you?"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#074d1b]"
                    />
                  </div>
                  <SendAnimatedButton
                    type="submit"
                    fullWidth
                    variant="emerald"
                    size="md"
                    label="Send Message"
                    sentLabel="Sent!"
                    isSending={contactSubmitting}
                    hasError={Boolean(contactError)}
                    disabled={contactSubmitting}
                    className="btn-sheen"
                  />
                </form>
              )}
            </div>
          </div>

          {/* Upcoming Formulations Preview */}
          <div className="max-w-[980px] mx-auto px-4 mt-6">
            <div className="bg-[#fef4d0] border border-amber-200 rounded-2xl p-5">
              <h3 className="font-display font-bold text-sm text-[#054223] mb-3">
                Upcoming Karar Matab Formulations
              </h3>
              <StaggerGrid className="grid sm:grid-cols-3 gap-3" stagger={0.06}>
                {UPCOMING_FORMULATIONS.map((u) => (
                  <StaggerItem key={u.id}>
                    <div className="herbal-card-hover bg-white rounded-xl p-3 flex items-center gap-3 border border-amber-200/70 h-full">
                      <img src={u.image} alt={u.name} className="w-12 h-12 object-contain shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-gray-900">{u.name}</p>
                        <p className="text-[11px] text-gray-600 mt-0.5">{u.releaseNote}</p>
                      </div>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerGrid>
            </div>
          </div>
        </ScrollRevealSection>
      </main>
    );
  }

  /* ------------------------- 7B. LOGIN / SIGN UP PAGE ---------------------- */
  if (page === 'login' || page === 'signup') {
    const handleAuthSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setAuthError(null);
      setAuthNotice(null);
      const emailNormalized = authEmail.trim().toLowerCase();
      if (!emailNormalized || !authPassword) {
        setAuthError('Please enter your email address and password.');
        return;
      }

      setAuthLoading(true);
      try {
        // 1. Registering new customer account
        if (authMode === 'register') {
          const displayName = authFullName.trim();
          if (displayName.length < 2) {
            setAuthError('Please enter your full name.');
            return;
          }
          if (authPassword.length < 6) {
            setAuthError('Password must be at least 6 characters long.');
            return;
          }
          if (authPassword !== authConfirmPassword) {
            setAuthError('Passwords do not match. Please re-enter carefully.');
            return;
          }

          const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: displayName,
              email: emailNormalized,
              phone: authPhone.trim(),
              password: authPassword,
            }),
          });
          const data = (await res.json().catch(() => ({}))) as {
            token?: string;
            user?: { name: string; email: string };
            error?: string;
          };

          if (!res.ok || !data.token || !data.user) {
            setAuthError(data.error || 'Could not create your account. Please try again.');
            return;
          }

          setAuthPassword('');
          setAuthConfirmPassword('');
          onLogin(data.user, data.token);
          setAuthNotice('Welcome to Karar Matab! Your account has been created and signed in.');
          return;
        }

        // 2. Customer / Member sign-in via server API first
        const loginRes = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: emailNormalized,
            password: authPassword,
          }),
        });
        const loginData = (await loginRes.json().catch(() => ({}))) as {
          token?: string;
          user?: { name: string; email: string };
          error?: string;
        };

        if (loginRes.ok && loginData.token && loginData.user) {
          setAuthPassword('');
          onLogin(loginData.user, loginData.token);
          return;
        }

        // 3. Fallback to Supabase Auth if account exists there (e.g. Store Admin or existing Supabase customer)
        if (supabase) {
          const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
            email: emailNormalized,
            password: authPassword,
          });

          if (!signInErr && signInData.user && signInData.session) {
            const meta = signInData.user.user_metadata || {};
            const loggedUser = {
              name:
                meta.full_name ||
                (emailNormalized === 'mushahidrafiqe744@gmail.com'
                  ? 'Mushahid Rafiqe'
                  : emailNormalized.split('@')[0]),
              email: emailNormalized,
            };
            setAuthPassword('');
            onLogin(loggedUser, signInData.session.access_token);
            return;
          }
        }

        setAuthError(
          loginData.error || 'Invalid email or password. Please check your credentials or create an account.'
        );
      } catch {
        setAuthError('Unable to reach authentication server. Please try again.');
      } finally {
        setAuthLoading(false);
      }
    };

    const isAdminUser = user && user.email.toLowerCase() === 'mushahidrafiqe744@gmail.com';

    return (
      <main className="flex-1 bg-[#f7f9f7] dark:bg-[#0b1610] transition-colors">
        <PageBreadcrumb
          title={user ? 'My Account' : authMode === 'register' ? 'Sign Up' : 'Login'}
          onBackHome={onBackHome}
        />
        <section className="relative overflow-hidden bg-gradient-to-r from-[#043c22] via-[#074d1b] to-[#043c22] text-white py-6">
          <AmbientBotanicalBackdrop variant="hero" />
          <div className="max-w-[980px] mx-auto px-4 relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#facc15] mb-1">
                Karar Matab Member Access
              </p>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
                <MaskedTextReveal>
                  {user
                    ? `Welcome, ${user.name}`
                    : authMode === 'register'
                    ? 'Create Your Account'
                    : 'Login to Karar Matab'}
                </MaskedTextReveal>
              </h1>
              <p className="text-xs sm:text-sm text-green-100 mt-1 max-w-xl">
                {user
                  ? 'Manage your herbal orders, Cash on Delivery tracking, and Customer Hub.'
                  : authMode === 'register'
                  ? 'Sign up for faster checkout, saved delivery addresses, and live order tracking.'
                  : 'Sign in with your email and password to view orders and saved remedies.'}
              </p>
            </div>
            <img
              src="/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png"
              alt="Karar Matab"
              className="hidden sm:block w-14 h-14 object-contain bg-white rounded-full p-2 shadow-md"
            />
          </div>
        </section>

        <ScrollRevealSection className="py-8">
          <div className="max-w-[980px] mx-auto px-4 grid md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-7 bg-white dark:bg-[#13241b] rounded-2xl border border-gray-200 dark:border-emerald-800/80 p-6 shadow-xs">
              {user ? (
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-emerald-900">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-full bg-[#e3f7df] dark:bg-emerald-900/60 text-[#074d1b] dark:text-[#facc15] flex items-center justify-center shrink-0">
                        <UserCheck className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="font-display font-extrabold text-lg text-gray-900 dark:text-white truncate">
                            {user.name}
                          </h2>
                          {isAdminUser && (
                            <span className="text-[11px] font-extrabold text-amber-700 dark:text-[#facc15]">
                              · Store Admin
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 dark:text-emerald-300/75 truncate">{user.email}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 dark:border-red-800/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-bold cursor-pointer shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>

                  {authNotice && (
                    <div className="p-3 rounded-lg bg-[#eef8eb] dark:bg-emerald-950/60 border border-[#b5dcb0] dark:border-emerald-700 text-xs text-[#054223] dark:text-emerald-100 font-medium">
                      {authNotice}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={onBackHome}
                      className="px-4 py-2 rounded-lg bg-[#074d1b] hover:bg-[#053b14] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Continue Shopping</span>
                    </button>
                    <a
                      href="#page/customer"
                      className="px-4 py-2 rounded-lg border border-[#074d1b]/30 dark:border-emerald-700 text-[#074d1b] dark:text-emerald-200 hover:bg-[#eef8eb] dark:hover:bg-emerald-900/40 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <span>Open My Hub</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onNavigatePage('track')}
                      className="px-4 py-2 rounded-lg border border-gray-200 dark:border-emerald-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-emerald-900/30 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PackageCheck className="w-4 h-4" />
                      <span>Track Orders</span>
                    </button>
                    {isAdminUser && (
                      <a
                        href="#admin"
                        className="px-4 py-2 rounded-lg bg-[#dcb555] text-[#142611] text-xs font-extrabold inline-flex items-center gap-1.5"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Open Admin Dashboard →</span>
                      </a>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15] mb-2.5">
                      Recent Cash on Delivery Orders ({orders.length})
                    </h3>
                    {orders.length === 0 ? (
                      <div className="p-4 rounded-xl bg-[#f7f9f7] dark:bg-[#0b1610] border border-gray-200 dark:border-emerald-900 text-xs text-gray-600 dark:text-emerald-200/80 flex items-center justify-between gap-3">
                        <span>You have not placed an order yet.</span>
                        <button
                          type="button"
                          onClick={() => onNavigatePage('remedies')}
                          className="bg-[#074d1b] text-white font-bold px-3.5 py-1.5 rounded-md cursor-pointer"
                        >
                          Shop Remedies
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {orders.slice(0, 4).map((ord) => (
                          <div
                            key={ord.orderId}
                            className="p-3.5 rounded-xl bg-[#f3fbf1] dark:bg-emerald-950/40 border border-[#c7e8bd] dark:border-emerald-800 flex items-center justify-between text-xs"
                          >
                            <div>
                              <p className="font-bold text-[#054223] dark:text-white">#{ord.orderId}</p>
                              <p className="text-gray-600 dark:text-emerald-200/75">
                                {ord.city} · {ord.items.length} item(s)
                              </p>
                            </div>
                            <div className="text-right tabular-nums">
                              <p className="font-extrabold text-gray-900 dark:text-white">
                                PKR {ord.total.toLocaleString()}
                              </p>
                              <span className="inline-block text-[10px] font-bold text-[#074d1b] dark:text-[#facc15]">
                                {ord.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1.5 mb-5 p-1 bg-gray-100 dark:bg-[#0b1610] rounded-xl border border-gray-200/70 dark:border-emerald-900">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('login');
                        setAuthError(null);
                        setAuthNotice(null);
                      }}
                      className={`flex-1 py-2.5 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                        authMode === 'login'
                          ? 'bg-white dark:bg-[#193326] text-[#074d1b] dark:text-[#facc15] shadow-xs'
                          : 'text-gray-600 dark:text-emerald-200/70 hover:text-gray-900 dark:hover:text-white'
                      }`}
                    >
                      Login (Sign In)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        setAuthError(null);
                        setAuthNotice(null);
                      }}
                      className={`flex-1 py-2.5 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                        authMode === 'register'
                          ? 'bg-white dark:bg-[#193326] text-[#074d1b] dark:text-[#facc15] shadow-xs'
                          : 'text-gray-600 dark:text-emerald-200/70 hover:text-gray-900 dark:hover:text-white'
                      }`}
                    >
                      Sign Up (Create Account)
                    </button>
                  </div>

                  {authError && (
                    <div
                      role="alert"
                      className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-xs text-red-700 dark:text-red-300 font-medium"
                    >
                      {authError}
                    </div>
                  )}

                  {authNotice && (
                    <div className="mb-4 p-3 rounded-lg bg-[#eef8eb] dark:bg-emerald-950/60 border border-[#b5dcb0] dark:border-emerald-700 text-xs text-[#054223] dark:text-emerald-100 font-medium">
                      {authNotice}
                    </div>
                  )}

                  <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                    {authMode === 'register' && (
                      <div>
                        <label
                          htmlFor="auth-full-name"
                          className="block text-xs font-semibold text-gray-700 dark:text-emerald-100 mb-1"
                        >
                          Full Name *
                        </label>
                        <input
                          id="auth-full-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={authFullName}
                          onChange={(e) => setAuthFullName(e.target.value)}
                          placeholder="e.g. Muhammad Ali"
                          className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white border border-gray-300 dark:border-emerald-800 rounded-lg focus:outline-none focus:border-[#074d1b] dark:focus:border-[#facc15]"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="auth-email"
                        className="block text-xs font-semibold text-gray-700 dark:text-emerald-100 mb-1"
                      >
                        Email Address *
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white border border-gray-300 dark:border-emerald-800 rounded-lg focus:outline-none focus:border-[#074d1b] dark:focus:border-[#facc15]"
                      />
                    </div>

                    {authMode === 'register' && (
                      <div>
                        <label
                          htmlFor="auth-phone"
                          className="block text-xs font-semibold text-gray-700 dark:text-emerald-100 mb-1"
                        >
                          WhatsApp / Phone Number
                        </label>
                        <input
                          id="auth-phone"
                          type="tel"
                          autoComplete="tel"
                          value={authPhone}
                          onChange={(e) => setAuthPhone(e.target.value)}
                          placeholder="03001234567"
                          className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white border border-gray-300 dark:border-emerald-800 rounded-lg focus:outline-none focus:border-[#074d1b] dark:focus:border-[#facc15]"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-semibold text-gray-700 dark:text-emerald-100 mb-1"
                      >
                        Password *
                      </label>
                      <div className="relative">
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                          value={authPassword}
                          onChange={(e) => setAuthPassword(e.target.value)}
                          placeholder="At least 6 characters"
                          className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white border border-gray-300 dark:border-emerald-800 rounded-lg focus:outline-none focus:border-[#074d1b] dark:focus:border-[#facc15]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-white cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {authMode === 'register' && (
                      <div>
                        <label
                          htmlFor="auth-confirm-password"
                          className="block text-xs font-semibold text-gray-700 dark:text-emerald-100 mb-1"
                        >
                          Confirm Password *
                        </label>
                        <input
                          id="auth-confirm-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={authConfirmPassword}
                          onChange={(e) => setAuthConfirmPassword(e.target.value)}
                          placeholder="Re-enter your password"
                          className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0b1610] text-gray-900 dark:text-white border border-gray-300 dark:border-emerald-800 rounded-lg focus:outline-none focus:border-[#074d1b] dark:focus:border-[#facc15]"
                        />
                      </div>
                    )}

                    <motion.button
                      whileHover={{ scale: 1.012 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={authLoading}
                      className="btn-sheen w-full py-2.5 rounded-lg bg-[#074d1b] hover:bg-[#053b14] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>
                        {authLoading
                          ? 'Please wait...'
                          : authMode === 'register'
                          ? 'Create Account'
                          : 'Sign In'}
                      </span>
                    </motion.button>

                    <div className="pt-2 text-center text-xs text-gray-600 dark:text-emerald-200/80">
                      {authMode === 'login' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('register');
                            setAuthError(null);
                            setAuthNotice(null);
                          }}
                          className="font-semibold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                        >
                          New to Karar Matab? Create an account
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('login');
                            setAuthError(null);
                            setAuthNotice(null);
                          }}
                          className="font-semibold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                        >
                          Already have an account? Login here
                        </button>
                      )}
                    </div>
                  </form>
                </>
              )}
            </div>

            <div className="md:col-span-5 space-y-4">
              <div className="bg-[#fef4d0] dark:bg-[#18291f] border border-amber-200 dark:border-emerald-800 rounded-2xl p-5 space-y-3">
                <h3 className="font-display font-bold text-sm text-[#054223] dark:text-[#facc15] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#074d1b] dark:text-[#facc15]" />
                  <span>Member Benefits</span>
                </h3>
                <ul className="space-y-2.5 text-xs text-gray-800 dark:text-emerald-100/90">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#19b34a] shrink-0 mt-0.5" />
                    <span>Quick reorder from your previous Unani remedy purchases.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#19b34a] shrink-0 mt-0.5" />
                    <span>Track all Cash on Delivery parcels from one dashboard.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#19b34a] shrink-0 mt-0.5" />
                    <span>Free Hakeem consultation follow-ups and seasonal combo offers.</span>
                  </li>
                </ul>
              </div>
              <div className="bg-[#043c22] text-white rounded-2xl p-5 space-y-2.5">
                <p className="font-bold text-sm">Need help signing in?</p>
                <p className="text-xs text-green-200">
                  Message our 24/7 WhatsApp support desk anytime for order or account assistance.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const defaultMsg =
                      'Assalam-o-Alaikum Karar Matab! I need help with my account.';
                    if (onOpenOnlineSend) {
                      onOpenOnlineSend({
                        title: 'Karar Matab WhatsApp Support',
                        defaultMessage: defaultMsg,
                      });
                    } else {
                      launchWhatsAppLink(buildWhatsAppOrderUrl(defaultMsg));
                    }
                  }}
                  className="inline-flex items-center gap-1.5 bg-[#1db344] hover:bg-[#189b39] text-white text-xs font-bold px-3.5 py-2 rounded-md mt-1 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Support</span>
                </button>
              </div>
            </div>
          </div>
        </ScrollRevealSection>
      </main>
    );
  }

  /* ------------------------ 8. SUPPORT / FAQ / POLICIES ---------------------- */
  const policyTitle =
    page === 'faq'
      ? 'Frequently Asked Questions'
      : page === 'privacy'
      ? 'Privacy Policy'
      : page === 'delivery'
      ? 'Delivery Policy'
      : page === 'returns'
      ? 'Return & Refund Policy'
      : 'Terms & Conditions';

  return (
    <main className="flex-1 bg-[#FAF8F2] dark:bg-[#0b1610]">
      <PageBreadcrumb title={policyTitle} onBackHome={onBackHome} />
      <ScrollRevealSection className="py-7">
        <div className="max-w-[820px] mx-auto px-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'faq' as const, label: 'FAQs' },
              { id: 'delivery' as const, label: 'Delivery Policy' },
              { id: 'returns' as const, label: 'Return & Refund' },
              { id: 'privacy' as const, label: 'Privacy Policy' },
              { id: 'terms' as const, label: 'Terms & Conditions' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => onNavigatePage(tab.id)}
                className={`text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-colors ${
                  page === tab.id
                    ? 'bg-[#054223] text-white'
                    : 'bg-white dark:bg-[#13241b] text-gray-800 dark:text-gray-200 border border-[#e3dccb] dark:border-emerald-900 hover:border-[#054223]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-[#13241b] rounded-2xl border border-[#e3dccb] dark:border-emerald-900 p-6 shadow-xs space-y-4 text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
            {page === 'faq' && (
              <>
                <h1 className="font-display font-extrabold text-xl text-[#054223] dark:text-[#dcb555] flex items-center gap-2">
                  <HelpCircle className="w-5 h-5" />
                  <span>Frequently Asked Questions</span>
                </h1>
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="p-3.5 rounded-xl bg-[#FAF8F2] dark:bg-[#0e1b14] border border-[#e7e0d0] dark:border-emerald-900/60">
                    <p className="font-bold text-gray-900 dark:text-white">1. How does Free Delivery work?</p>
                    <p className="text-gray-600 dark:text-gray-300 mt-1">All orders of PKR 2,000 or more qualify automatically for Free Delivery across Pakistan. Orders below Rs. 2,000 carry a flat Rs. 200 standard delivery fee shown clearly before you place your order.</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FAF8F2] dark:bg-[#0e1b14] border border-[#e7e0d0] dark:border-emerald-900/60">
                    <p className="font-bold text-gray-900 dark:text-white">2. How do Cash on Delivery, JazzCash &amp; Easypaisa work?</p>
                    <p className="text-gray-600 dark:text-gray-300 mt-1">Cash on Delivery (COD) is available nationwide. JazzCash, Easypaisa, and Bank Transfer are handled as manual payments verified by our team before dispatch.</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FAF8F2] dark:bg-[#0e1b14] border border-[#e7e0d0] dark:border-emerald-900/60">
                    <p className="font-bold text-gray-900 dark:text-white">3. Should I consult a practitioner before use?</p>
                    <p className="text-gray-600 dark:text-gray-300 mt-1">Yes. Karar Matab formulations are traditional Unani wellness products and do not claim guaranteed cures. Consult a qualified Hakeem or physician if you are pregnant, nursing, or taking prescription medication.</p>
                  </div>
                </div>
              </>
            )}

            {page === 'delivery' && (
              <>
                <h1 className="font-display font-extrabold text-xl text-[#054223] dark:text-[#dcb555] flex items-center gap-2">
                  <Truck className="w-5 h-5" />
                  <span>Delivery Policy (Pakistan)</span>
                </h1>
                <div className="space-y-3 text-xs sm:text-sm">
                  <p>Orders are dispatched from our dispensary at <strong>[Clinic / Matab Street Address — Placeholder, City, Pakistan]</strong> via nationwide courier partners.</p>
                  <ul className="list-disc ps-5 space-y-1.5">
                    <li><strong>Standard Delivery:</strong> 2–4 working days across major Pakistani cities (Free over Rs. 2,000; Rs. 200 below Rs. 2,000).</li>
                    <li><strong>Express Delivery:</strong> Where available, displayed explicitly at checkout before placing your order.</li>
                    <li><strong>Delivery Charges Shown Upfront:</strong> You always see exact subtotal, shipping fee, and total payable before confirming your order.</li>
                    <li><strong>Verification:</strong> For manual JazzCash/Easypaisa orders, dispatch begins after our team verifies your transfer.</li>
                  </ul>
                </div>
              </>
            )}

            {page === 'returns' && (
              <>
                <h1 className="font-display font-extrabold text-xl text-[#054223] dark:text-[#dcb555] flex items-center gap-2">
                  <RotateCcw className="w-5 h-5" />
                  <span>Return &amp; Refund Policy</span>
                </h1>
                <div className="space-y-3 text-xs sm:text-sm">
                  <p>Because herbal remedies are consumable wellness items, opened or used jars cannot be restocked for hygiene reasons. However, you are protected in the following cases:</p>
                  <ul className="list-disc ps-5 space-y-1.5">
                    <li><strong>Damaged, Leaked, or Wrong Item:</strong> Share clear photos on WhatsApp (<strong>+92 309 7668510</strong>) within <strong>7 days</strong> of delivery for a replacement or full refund.</li>
                    <li><strong>Unopened Returns:</strong> Sealed, unused packs in original condition may be reviewed for return within 7 days (confirm return shipping terms with our support desk).</li>
                    <li><strong>Refund Processing:</strong> Approved refunds are issued via manual bank transfer / wallet within [Placeholder — e.g. 5–7 business days] after inspecting the returned parcel.</li>
                  </ul>
                </div>
              </>
            )}

            {page === 'privacy' && (
              <>
                <h1 className="font-display font-extrabold text-xl text-[#054223] dark:text-[#dcb555] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5" />
                  <span>Karar Matab Privacy Policy</span>
                </h1>
                <p className="text-xs sm:text-sm">
                  We collect only the details required to process your orders and consultation requests (name, mobile number, city, and delivery address). Your contact information is never sold, rented, or shared with unrelated third-party marketers. To request deletion or correction of your saved data, message our WhatsApp support desk (+92 309 7668510).
                </p>
              </>
            )}

            {page === 'terms' && (
              <>
                <h1 className="font-display font-extrabold text-xl text-[#054223] dark:text-[#dcb555] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5" />
                  <span>Terms &amp; Conditions</span>
                </h1>
                <p className="text-xs sm:text-sm">
                  All Karar Matab products are traditional Unani herbal care remedies prepared for general wellness support and are not intended to diagnose, treat, cure, or prevent any disease. Always read pack instructions and consult a qualified practitioner before use.
                </p>
              </>
            )}

            <PractitionerDisclaimer compact />
          </div>
        </div>
      </ScrollRevealSection>
    </main>
  );
}
