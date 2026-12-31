export type ProductType = 'simple' | 'variable' | 'digital' | 'physical';

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  subtitle?: string;
  slug?: string;
  sku?: string;
  barcode?: string;
  productType?: ProductType;
  category: string;
  subcategory?: string;
  brand?: string;
  price: number;
  originalPrice?: number;
  rating?: number;
  reviewCount?: number;
  latestReview?: { authorName: string; comment: string };
  badge?: string;
  image: string;
  gallery?: string[];
  videoUrl?: string;
  shortDescription?: string;
  description: string;
  specifications?: ProductSpecification[];
  sizes?: string[];
  colors?: string[];
  benefits: string[];
  stock?: number;
  lowStockThreshold?: number;
  section: 'bundle' | 'super' | 'bestselling-top' | 'buy-again' | 'flash-grid';
  relatedIds?: string[];
  upsellIds?: string[];
  crossSellIds?: string[];
  isFeatured?: boolean;
  isNewArrival?: boolean;
  isTrending?: boolean;
  createdAt?: string;
  wcProductId?: number;
  wcInStock?: boolean;
  wcStockStatus?: string;
  wcIsPurchasable?: boolean;
  wcLowStockRemaining?: number | null;
  categories?: string[];
  wcAttributes?: Array<{
    name: string;
    taxonomy?: string;
    hasVariations?: boolean;
    options: string[];
  }>;
  wcAddToCartLimit?: {
    min: number;
    max: number;
    multipleOf: number;
  };
  wcCurrencyCode?: string;
}

export interface BasketDeal {
  id: string;
  name: string;
  price: number;
  originalPrice: number;
  image: string;
  defaultItems: string[];
  description: string;
}

export interface UpcomingProduct {
  id: string;
  name: string;
  image: string;
  releaseNote: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  verified: boolean;
  createdAt: string;
}

export type HomepageSectionKey =
  | 'announcementBar'
  | 'hero'
  | 'categories'
  | 'todaysDeals'
  | 'videoDeals'
  | 'flashCountdown'
  | 'customBaskets'
  | 'trustBar'
  | 'featuredProducts'
  | 'bestsellingAndRecent'
  | 'newArrivals'
  | 'trendingProducts'
  | 'flashGrid'
  | 'recommendedProducts'
  | 'affiliateProducts'
  | 'aiRecommended'
  | 'topBrands'
  | 'customerReviews'
  | 'upcomingFormulations'
  | 'socialShowcase';

export interface HomepageSectionsConfig {
  announcementBar: boolean;
  hero: boolean;
  categories: boolean;
  todaysDeals: boolean;
  videoDeals: boolean;
  flashCountdown: boolean;
  customBaskets: boolean;
  trustBar: boolean;
  featuredProducts: boolean;
  bestsellingAndRecent: boolean;
  newArrivals: boolean;
  trendingProducts: boolean;
  flashGrid: boolean;
  recommendedProducts: boolean;
  affiliateProducts?: boolean;
  aiRecommended: boolean;
  topBrands: boolean;
  customerReviews: boolean;
  upcomingFormulations: boolean;
  socialShowcase: boolean;
}

export interface AffiliateProduct {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  supplierName: string;
  trackingUrl: string;
  category: string;
  shortDescription?: string;
  isFeaturedOnHome?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface DealMediaItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  mediaType: 'video' | 'image';
  mediaUrl: string;
  posterUrl?: string;
  productId?: string;
  ctaLabel?: string;
  isVisible: boolean;
  createdAt: string;
}

export interface CustomHomepageSection {
  id: string;
  title: string;
  badgeText?: string;
  subtitle?: string;
  layoutType: 'products' | 'banner';
  categoryFilter?: string;
  productIds?: string[];
  bgStyle: 'white' | 'mint' | 'amber' | 'emerald';
  placement: 'top' | 'middle' | 'bottom';
  ctaLabel?: string;
  ctaPage?: 'deals' | 'remedies' | 'baskets' | 'consult' | 'blog';
  isVisible: boolean;
  showInNavbar?: boolean;
  showInFooter?: boolean;
}

export interface StoreConfig {
  storeName: string;
  announcementText: string;
  topMarqueeText?: string;
  topMarqueeEnabled?: boolean;
  currency: 'PKR' | 'USD' | 'AED';
  taxRatePercent: number;
  freeDeliveryThreshold: number;
  standardShippingFee: number;
  expressShippingFee: number;
  flashSaleEndsAt: string;
  whatsappNumber?: string;
  supportEmail?: string;
  sections: HomepageSectionsConfig;
  customSections?: CustomHomepageSection[];
  dealMediaItems?: DealMediaItem[];
  affiliateProducts?: AffiliateProduct[];
  updatedAt?: string;
}

export const DEFAULT_HOMEPAGE_SECTIONS: HomepageSectionsConfig = {
  announcementBar: true,
  hero: true,
  categories: true,
  todaysDeals: true,
  videoDeals: true,
  flashCountdown: true,
  customBaskets: true,
  trustBar: true,
  featuredProducts: true,
  bestsellingAndRecent: true,
  newArrivals: true,
  trendingProducts: true,
  flashGrid: true,
  recommendedProducts: true,
  affiliateProducts: true,
  aiRecommended: true,
  topBrands: true,
  customerReviews: true,
  upcomingFormulations: true,
  socialShowcase: true,
};

export const DEFAULT_DEAL_MEDIA_ITEMS: DealMediaItem[] = [
  {
    id: 'deal-media-1',
    title: 'Pure Botanical Preparation',
    subtitle: 'Authentic slow-infused Unani herbs and natural extracts.',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/hero_herbs_clean_1798270209169.jpg',
    isVisible: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'deal-media-2',
    title: 'Karar Matab Herbal Dispensary',
    subtitle: 'Handcrafted natural formulations prepared with classical care.',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/bundle_family_wellness_1798115695324.jpg',
    isVisible: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'deal-media-3',
    title: 'Raw Herbs & Cold-Pressed Extracts',
    subtitle: 'Fresh harvest roots, botanical oils, and traditional blends.',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/bundle_joint_immunity_1798115696698.jpg',
    isVisible: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  storeName: 'Karar Matab',
  announcementText: 'Free Delivery on orders over Rs. 2,000 across Pakistan | 100% Pure Unani Herbal Care',
  topMarqueeText: 'Free Delivery on orders over Rs. 2,000 across Pakistan | 100% Pure Unani Herbal Care',
  topMarqueeEnabled: true,
  currency: 'PKR',
  taxRatePercent: 0,
  freeDeliveryThreshold: 2000,
  standardShippingFee: 200,
  expressShippingFee: 350,
  flashSaleEndsAt: new Date(Date.now() + 1000 * 60 * 60 * 36).toISOString(),
  sections: DEFAULT_HOMEPAGE_SECTIONS,
  customSections: [],
  dealMediaItems: DEFAULT_DEAL_MEDIA_ITEMS,
  affiliateProducts: [],
};

export const DEFAULT_AFFILIATE_PRODUCTS: AffiliateProduct[] = [
  {
    id: 'aff-partner-1',
    name: 'Cold-Pressed Black Seed (Kalonji) Oil 250ml',
    price: 1350,
    originalPrice: 1650,
    image: '/src/assets/images/flash_argan_oil_1798115820414.jpg',
    supplierName: 'ChiltanPure Official',
    trackingUrl: 'https://chiltanpure.com/products/kalonji-oil?ref=kararmatab',
    category: 'Herbal Oils',
    shortDescription: 'Cold-pressed Ethiopian black seed oil from verified partner store.',
    isFeaturedOnHome: true,
    isActive: true,
    createdAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'aff-partner-2',
    name: 'Organic Gilgit Sidr Berry Honey 500g',
    price: 2450,
    originalPrice: 2800,
    image: '/src/assets/images/buy_moringa_powder_1798115780826.jpg',
    supplierName: 'Himalayan Harvest Co.',
    trackingUrl: 'https://www.daraz.pk/catalog/?q=sidr+honey&aff_sub=kararmatab',
    category: 'Immunity & Stamina',
    shortDescription: 'Raw unfiltered mountain Sidr honey shipped directly by supplier.',
    isFeaturedOnHome: true,
    isActive: true,
    createdAt: '2026-01-11T09:00:00.000Z',
  },
  {
    id: 'aff-partner-3',
    name: 'Saeed Ghani Pure Amla & Reetha Hair Elixir',
    price: 890,
    originalPrice: 1050,
    image: '/src/assets/images/flash_juniper_hair_1798115781547.jpg',
    supplierName: 'Saeed Ghani Store',
    trackingUrl: 'https://saeedghani.pk/collections/hair-care?ref=kararmatab',
    category: 'Herbal Oils',
    shortDescription: 'Traditional botanical scalp nourishment blend via partner store.',
    isFeaturedOnHome: true,
    isActive: true,
    createdAt: '2026-01-12T09:00:00.000Z',
  },
  {
    id: 'aff-partner-4',
    name: 'Hamdard Roghan Badam Shirin Sweet Almond Oil',
    price: 1120,
    originalPrice: 1290,
    image: '/src/assets/images/super_khamira_saffron_1798115698866.jpg',
    supplierName: 'Hamdard Partner Mall',
    trackingUrl: 'https://hamdard.com.pk/?aff=kararmatab',
    category: 'Pure Raw Herbs',
    shortDescription: 'Classic sweet almond oil for daily vitality, memory, and digestive care.',
    isFeaturedOnHome: true,
    isActive: true,
    createdAt: '2026-01-13T09:00:00.000Z',
  },
  {
    id: 'aff-partner-5',
    name: 'Organic Ashwagandha Root Extract Capsules',
    price: 1750,
    originalPrice: 2100,
    image: '/src/assets/images/buy_ashwagandha_1798115779170.jpg',
    supplierName: 'Pansari Botanics',
    trackingUrl: 'https://pansari.pk/collections/herbal-supplements?utm_source=kararmatab',
    category: "Men's Vitality",
    shortDescription: 'Standardized adaptogen root capsules from partner wellness house.',
    isFeaturedOnHome: true,
    isActive: true,
    createdAt: '2026-01-14T09:00:00.000Z',
  },
];

export interface WcCurrencyConfig {
  code: string;
  symbol: string;
  minorUnit: number;
  decimalSeparator: string;
  thousandSeparator: string;
  prefix: string;
  suffix: string;
}

let activeWcCurrency: WcCurrencyConfig = {
  code: 'PKR',
  symbol: 'Rs.',
  minorUnit: 0,
  decimalSeparator: '.',
  thousandSeparator: ',',
  prefix: 'Rs. ',
  suffix: '',
};

export function setWcCurrencyConfig(cfg: Partial<WcCurrencyConfig>): void {
  if (!cfg || typeof cfg !== 'object') return;
  activeWcCurrency = {
    code: String(cfg.code || activeWcCurrency.code || 'PKR').toUpperCase(),
    symbol: String(cfg.symbol || activeWcCurrency.symbol || 'Rs.'),
    minorUnit:
      typeof cfg.minorUnit === 'number' && Number.isFinite(cfg.minorUnit)
        ? Math.max(0, Math.min(4, Math.floor(cfg.minorUnit)))
        : activeWcCurrency.minorUnit,
    decimalSeparator: String(cfg.decimalSeparator || '.'),
    thousandSeparator: String(cfg.thousandSeparator ?? ','),
    prefix: cfg.prefix !== undefined ? String(cfg.prefix) : `${cfg.symbol || activeWcCurrency.symbol} `,
    suffix: cfg.suffix !== undefined ? String(cfg.suffix) : '',
  };
}

export function getWcCurrencyConfig(): WcCurrencyConfig {
  return activeWcCurrency;
}

export const CURRENCY_RATES: Record<'PKR' | 'USD' | 'AED', { symbol: string; multiplier: number }> = {
  PKR: { symbol: 'Rs.', multiplier: 1 },
  USD: { symbol: '$', multiplier: 0.0036 },
  AED: { symbol: 'AED', multiplier: 0.0132 },
};

function formatWithSeparators(value: number, decimals: number, decSep: string, thouSep: string): string {
  const fixed = value.toFixed(decimals);
  const [intPart, fracPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thouSep);
  return fracPart ? `${formattedInt}${decSep}${fracPart}` : formattedInt;
}

export function formatStorePrice(amountPkr: number, currency: 'PKR' | 'USD' | 'AED' = 'PKR'): string {
  const safe = Number.isFinite(amountPkr) ? amountPkr : 0;
  const cfg = CURRENCY_RATES[currency] || CURRENCY_RATES.PKR;
  if (currency === 'PKR') {
    const wc = activeWcCurrency;
    const isWhole = Math.abs(safe - Math.round(safe)) < 0.005;
    const decimals = wc.code === 'PKR' ? (isWhole ? 0 : Math.min(2, wc.minorUnit)) : wc.minorUnit;
    const numStr = formatWithSeparators(
      decimals === 0 ? Math.round(safe) : safe,
      decimals,
      wc.decimalSeparator,
      wc.thousandSeparator
    );
    const prefix = wc.code === 'PKR' ? (wc.prefix || 'Rs. ') : (wc.prefix || `${wc.symbol} `);
    const suffix = wc.suffix || '';
    return `${prefix}${numStr}${suffix}`.trim();
  }
  const converted = safe * cfg.multiplier;
  return `${cfg.symbol} ${converted.toFixed(2)}`;
}

export const HERO_SLIDES = [
  {
    id: 'slide-1',
    titleTop: 'Pure Hikmat,',
    titleHighlight: 'Proven Relief',
    badgeTop: 'FLAT',
    badgeMain: '25%',
    badgeBottom: 'OFF',
    primaryCta: 'Shop Herbal Deals',
    secondaryCta: 'Book Your Remedy Today!',
    image: '/src/assets/images/hero_herbs_clean_1798270209169.jpg',
  },
  {
    id: 'slide-2',
    titleTop: '100% Pure Unani,',
    titleHighlight: 'Daily Vitality',
    badgeTop: 'SAVE',
    badgeMain: '30%',
    badgeBottom: 'NOW',
    primaryCta: 'Shop Herbal Deals',
    secondaryCta: 'Book Your Remedy Today!',
    image: '/src/assets/images/hero_slide_unani_oils_1795867640787.jpg',
  },
  {
    id: 'slide-3',
    titleTop: 'Traditional Herbs,',
    titleHighlight: 'Modern Care',
    badgeTop: 'FREE',
    badgeMain: 'COD',
    badgeBottom: '2000+',
    primaryCta: 'Shop Herbal Deals',
    secondaryCta: 'Book Your Remedy Today!',
    image: '/src/assets/images/hero_slide_immunity_jars_1795867639411.jpg',
  },
];

export const HEALTH_CATEGORIES = [
  { id: 'pain-gut', name: 'Piles & Gut Care', iconType: 'gut' as const },
  { id: 'joint-pain', name: 'Joint & Pain Relief', iconType: 'joint' as const },
  { id: 'mens-vitality', name: "Men's Vitality", iconType: 'vitality' as const },
  { id: 'immunity', name: 'Immunity & Stamina', iconType: 'immunity' as const },
  {
    id: 'pure-herbs',
    name: 'Pure Raw Herbs',
    iconType: 'herbs-img' as const,
    image: '/src/assets/images/cat_pure_raw_herbs_1795874986147.jpg',
  },
  { id: 'herbal-oils', name: 'Herbal Oils', iconType: 'oil' as const },
];

export const BUNDLE_DEALS: Product[] = [
  {
    id: 'bundle-1',
    name: 'Immunity & Digestion Trio Pack',
    slug: 'immunity-digestion-trio-pack',
    sku: 'KM-BND-001',
    barcode: '896400100101',
    productType: 'variable',
    category: 'Immunity & Stamina',
    subcategory: 'Wellness Bundles',
    brand: 'Karar Matab Classical',
    price: 1999,
    originalPrice: 2800,
    rating: 4.8,
    reviewCount: 42,
    image: '/src/assets/images/bundle_unani_trio_1798115695489.jpg',
    gallery: ['/src/assets/images/bundle_unani_trio_1798115695489.jpg', '/src/assets/images/best_herbal_capsules_1798115741295.jpg', '/src/assets/images/best_amla_powder_1798115740472.jpg'],
    section: 'bundle',
    shortDescription: '3-jar botanical regimen for daily stamina & gut balance.',
    description:
      'Traditional 3-jar herbal formulation pack prepared with slow-infused botanicals for daily wellness and digestive balance.',
    specifications: [
      { label: 'Form', value: '3-Jar Herbal Combo' },
      { label: 'Net Weight', value: '450g Total (150g x 3)' },
      { label: 'Shelf Life', value: '24 Months' },
      { label: 'Origin', value: 'Lahore, Pakistan' },
    ],
    sizes: ['Standard Pack (3 Jars)', 'Family Pack (6 Jars)'],
    colors: ['Classic Amber Jar', 'Matte Herbal Pack'],
    benefits: ['100% pure Unani herbs', 'Supports daily stamina & gut comfort', 'No artificial preservatives'],
    stock: 28,
    lowStockThreshold: 6,
    relatedIds: ['bundle-2', 'best-2', 'buy-2'],
    upsellIds: ['bundle-3', 'best-1'],
    crossSellIds: ['super-1', 'buy-1'],
    isFeatured: true,
    isTrending: true,
  },
  {
    id: 'bundle-2',
    name: 'Daily Vitality Herbal Combo',
    slug: 'daily-vitality-herbal-combo',
    sku: 'KM-BND-002',
    barcode: '896400100102',
    productType: 'variable',
    category: 'Piles & Gut Care',
    subcategory: 'Digestive Packs',
    brand: 'Karar Matab Classical',
    price: 1999,
    originalPrice: 2750,
    rating: 4.7,
    reviewCount: 36,
    image: '/src/assets/images/bundle_family_wellness_1798115695324.jpg',
    gallery: ['/src/assets/images/bundle_family_wellness_1798115695324.jpg', '/src/assets/images/super_sharbat_faulad_1798115699041.jpg', '/src/assets/images/flash_majoon_ajeeb_1798115781034.jpg'],
    section: 'bundle',
    shortDescription: 'Herbal syrups + 3 restorative capsules for family immunity.',
    description:
      'Comprehensive Unani family pack combining herbal syrups and natural capsules for immunity and throat comfort.',
    specifications: [
      { label: 'Includes', value: '1 Herbal Syrup + 3 Jar Packs' },
      { label: 'Suitability', value: 'Adults & Seniors' },
      { label: 'Formulation', value: 'Sugar-Balanced Unani Base' },
    ],
    sizes: ['Regular Family Bundle', 'Large Value Bundle'],
    colors: ['Natural Botanical'],
    benefits: ['Includes herbal syrup & 3 jars', 'Ideal for seasonal immunity', 'Authentic Karar Matab recipe'],
    stock: 22,
    lowStockThreshold: 5,
    relatedIds: ['bundle-1', 'flash-2', 'buy-4'],
    upsellIds: ['bundle-3'],
    crossSellIds: ['super-2'],
    isFeatured: true,
  },
  {
    id: 'bundle-3',
    name: 'Family Care Herbal Set',
    slug: 'family-care-herbal-set',
    sku: 'KM-BND-003',
    barcode: '896400100103',
    productType: 'variable',
    category: 'Joint & Pain Relief',
    subcategory: 'Joint Care Packs',
    brand: 'Dar-ul-Shifa Extracts',
    price: 1999,
    originalPrice: 2650,
    rating: 4.8,
    reviewCount: 51,
    image: '/src/assets/images/bundle_joint_immunity_1798115696698.jpg',
    gallery: ['/src/assets/images/bundle_joint_immunity_1798115696698.jpg', '/src/assets/images/flash_argan_oil_1798115820414.jpg', '/src/assets/images/super_haldi_mortar_1798115698635.jpg'],
    section: 'bundle',
    shortDescription: 'Warming herbal balm, capsules, and raw extracts for knee comfort.',
    description:
      'Targeted Unani blend pairing warming herbal balm, strengthening capsules, and raw botanical extracts.',
    specifications: [
      { label: 'Application', value: 'Oral Capsules + Topical Balm' },
      { label: 'Course Duration', value: '30 Days' },
      { label: 'Steroid Free', value: 'Yes — 100% Herbal' },
    ],
    sizes: ['30-Day Kit', '60-Day Intensive Kit'],
    colors: ['Warming Herbal'],
    benefits: ['Relieves stiffness & joint fatigue', 'Boosts natural recovery', 'Lab-tested purity'],
    stock: 19,
    lowStockThreshold: 5,
    relatedIds: ['flash-4', 'flash-1', 'super-2'],
    upsellIds: ['best-1'],
    crossSellIds: ['flash-4'],
    isFeatured: true,
    isTrending: true,
  },
  {
    id: 'bundle-4',
    name: 'Herbal Hair & Scalp Trio',
    slug: 'herbal-hair-scalp-trio',
    sku: 'KM-BND-004',
    barcode: '896400100104',
    productType: 'physical',
    category: 'Herbal Oils',
    subcategory: 'Hair Care Bundles',
    brand: 'Tibbi Cold-Press',
    price: 1699,
    originalPrice: 2300,
    rating: 4.8,
    reviewCount: 38,
    badge: 'BUNDLE',
    image: '/src/assets/images/flash_juniper_hair_1798115781547.jpg',
    gallery: ['/src/assets/images/flash_juniper_hair_1798115781547.jpg', '/src/assets/images/flash_argan_oil_1798115820414.jpg'],
    section: 'bundle',
    shortDescription: 'Cold-pressed herbal oils and scalp tonic for stronger hair roots.',
    description:
      'Complete 3-bottle cold-pressed botanical oil regimen crafted with Amla, Kalonji, and Rosemary extracts to nourish roots and reduce hair fall.',
    specifications: [
      { label: 'Includes', value: '3 Botanical Hair Oil Bottles' },
      { label: 'Extraction', value: '100% Wood Cold-Pressed' },
    ],
    sizes: ['3-Bottle Bundle'],
    colors: ['Pure Botanical Oil'],
    benefits: ['Nourishes scalp deeply', 'Reduces seasonal hair fall', 'Chemical-free traditional oils'],
    stock: 26,
    lowStockThreshold: 5,
    relatedIds: ['super-4', 'best-5'],
    isFeatured: true,
  },
  {
    id: 'bundle-5',
    name: 'Men Stamina & Joint Care Pack',
    slug: 'men-stamina-joint-care-pack',
    sku: 'KM-BND-005',
    barcode: '896400100105',
    productType: 'physical',
    category: "Men's Vitality",
    categories: ["Men's Vitality", 'Joint & Pain Relief'],
    subcategory: 'Vitality Combos',
    brand: 'Himalayan Pure',
    price: 2299,
    originalPrice: 2999,
    rating: 4.9,
    reviewCount: 44,
    badge: 'BUNDLE',
    image: '/src/assets/images/basket_mens_vitality_1798115738677.jpg',
    gallery: ['/src/assets/images/basket_mens_vitality_1798115738677.jpg', '/src/assets/images/best_pure_shilajit_1798115738409.jpg'],
    section: 'bundle',
    shortDescription: 'Dual Unani combo for natural stamina, energy, and joint comfort.',
    description:
      'Balanced dual-action pack combining pure Shilajit resin, strengthening roots, and warming joint support extracts.',
    specifications: [
      { label: 'Course', value: '30-Day Full Supply' },
      { label: 'Form', value: 'Resin + Herbal Capsules' },
    ],
    sizes: ['30-Day Pack'],
    colors: ['Dark Amber'],
    benefits: ['Supports stamina & energy', 'Eases lower-back stiffness', 'Pure Unani herbs'],
    stock: 20,
    lowStockThreshold: 5,
    relatedIds: ['best-1', 'super-3', 'flash-3'],
    isFeatured: true,
  },
];

export const SUPER_DEALS: Product[] = [
  {
    id: 'super-1',
    name: 'Joshanda Herbal Syrup',
    slug: 'joshanda-herbal-syrup',
    sku: 'KM-SUP-001',
    barcode: '896400100201',
    productType: 'physical',
    category: 'Immunity & Stamina',
    subcategory: 'Herbal Syrups',
    brand: 'Karar Matab Classical',
    price: 749,
    originalPrice: 1499,
    rating: 4.9,
    reviewCount: 64,
    badge: 'OFFER',
    image: '/src/assets/images/super_sharbat_faulad_1798115699041.jpg',
    gallery: ['/src/assets/images/super_sharbat_faulad_1798115699041.jpg', '/src/assets/images/bundle_family_wellness_1798115695324.jpg'],
    section: 'super',
    shortDescription: 'Iron-rich traditional Unani tonic for blood vitality & energy.',
    description:
      'Iron-rich traditional Unani herbal syrup formulated to restore energy, vitality, and healthy appetite.',
    specifications: [
      { label: 'Volume', value: '250 ml Glass Bottle' },
      { label: 'Dosage', value: '2 Teaspoons twice daily' },
      { label: 'Category', value: 'Blood & Stamina Syrup' },
    ],
    sizes: ['250ml Bottle', '500ml Family Bottle'],
    colors: ['Deep Herbal Amber'],
    benefits: ['Supports blood strength & energy', 'Gentle on digestion', 'Traditional slow-brewed syrup'],
    stock: 44,
    lowStockThreshold: 8,
    relatedIds: ['best-1', 'buy-1', 'bundle-2'],
    isNewArrival: false,
    isTrending: true,
  },
  {
    id: 'super-2',
    name: 'Pure Sidr & Herbal Majoon',
    slug: 'pure-sidr-herbal-majoon',
    sku: 'KM-SUP-002',
    barcode: '896400100202',
    productType: 'physical',
    category: 'Pure Raw Herbs',
    subcategory: 'Raw Powders',
    brand: 'Hamdani Organics',
    price: 549,
    originalPrice: 1000,
    rating: 4.7,
    reviewCount: 29,
    badge: 'OFFER',
    image: '/src/assets/images/super_haldi_mortar_1798115698635.jpg',
    gallery: ['/src/assets/images/super_haldi_mortar_1798115698635.jpg', '/src/assets/images/best_amla_powder_1798115740472.jpg', '/src/assets/images/buy_moringa_powder_1798115780826.jpg'],
    section: 'super',
    shortDescription: 'Stone-ground turmeric & healing roots blend for natural immunity.',
    description:
      'Stone-ground turmeric and healing roots blend crafted to calm inflammation and fortify natural immunity.',
    specifications: [
      { label: 'Net Weight', value: '200g Resealable Pouch' },
      { label: 'Grind', value: 'Cold Stone-Milled' },
      { label: 'Additives', value: 'None (100% Pure Root)' },
    ],
    sizes: ['200g Pack', '400g Pack'],
    colors: ['Golden Curcumin'],
    benefits: ['High-curcumin pure herbs', 'Stone-ground freshness', 'Zero fillers or dyes'],
    stock: 35,
    lowStockThreshold: 8,
    relatedIds: ['best-3', 'best-4', 'buy-1'],
    isNewArrival: true,
  },
  {
    id: 'super-3',
    name: 'Haldi & Saffron Balm Jar',
    slug: 'haldi-saffron-balm-jar',
    sku: 'KM-SUP-003',
    barcode: '896400100203',
    productType: 'variable',
    category: "Men's Vitality",
    subcategory: 'Khamira & Majoon',
    brand: 'Karar Matab Classical',
    price: 1199,
    originalPrice: 1999,
    rating: 4.9,
    reviewCount: 53,
    badge: 'OFFER',
    image: '/src/assets/images/super_khamira_saffron_1798115698866.jpg',
    gallery: ['/src/assets/images/super_khamira_saffron_1798115698866.jpg', '/src/assets/images/best_pure_shilajit_1798115738409.jpg', '/src/assets/images/flash_majoon_ajeeb_1798115781034.jpg'],
    section: 'super',
    shortDescription: 'Heart & nerve tonic infused with pure Kashmiri saffron and honey.',
    description:
      'Rich Unani golden herbal preserve crafted with pure honey, saffron, and rejuvenating tonics.',
    specifications: [
      { label: 'Net Weight', value: '150g Sealed Glass Jar' },
      { label: 'Key Ingredient', value: 'Kashmiri Saffron & Wild Honey' },
      { label: 'Dosage', value: '5g Morning on Empty Stomach' },
    ],
    sizes: ['150g Gold Jar', '300g Reserve Jar'],
    colors: ['Royal Saffron Gold'],
    benefits: ['Restores vigor & mental clarity', 'Heart and nerve tonic', 'Pure raw herbal base'],
    stock: 14,
    lowStockThreshold: 5,
    relatedIds: ['best-1', 'buy-3', 'flash-2'],
    isFeatured: true,
    isTrending: true,
  },
  {
    id: 'super-4',
    name: 'Cold-Pressed Black Seed Hair Oil',
    slug: 'cold-pressed-black-seed-hair-oil',
    sku: 'KM-SUP-004',
    barcode: '896400100204',
    productType: 'physical',
    category: 'Herbal Oils',
    subcategory: 'Cold-Pressed Oils',
    brand: 'Tibbi Cold-Press',
    price: 699,
    originalPrice: 1050,
    rating: 4.8,
    reviewCount: 37,
    badge: 'OFFER',
    image: '/src/assets/images/flash_argan_oil_1798115820414.jpg',
    gallery: ['/src/assets/images/flash_argan_oil_1798115820414.jpg', '/src/assets/images/flash_juniper_hair_1798115781547.jpg'],
    section: 'super',
    shortDescription: 'Pure first-press Kalonji & herbal root oil for thick, lustrous hair.',
    description:
      'Pure first-press Kalonji, Amla, and Argan botanical oil infusion crafted to strengthen follicles and calm dry scalp.',
    specifications: [
      { label: 'Volume', value: '150 ml Glass Dropper' },
      { label: 'Method', value: 'Unrefined Cold-Press' },
    ],
    sizes: ['150ml Bottle', '300ml Twin Pack'],
    colors: ['Golden Herbal Oil'],
    benefits: ['Thickens weak hair strands', 'Zero mineral oil or silicones', 'Rich natural aroma'],
    stock: 31,
    lowStockThreshold: 6,
    relatedIds: ['bundle-4', 'best-5'],
    isNewArrival: true,
  },
  {
    id: 'super-5',
    name: 'Mulethi & Tulsi Throat Elixir',
    slug: 'mulethi-tulsi-throat-elixir',
    sku: 'KM-SUP-005',
    barcode: '896400100205',
    productType: 'physical',
    category: 'Pure Raw Herbs',
    subcategory: 'Herbal Powders',
    brand: 'Dar-ul-Shifa Extracts',
    price: 649,
    originalPrice: 999,
    rating: 4.7,
    reviewCount: 31,
    badge: 'OFFER',
    image: '/src/assets/images/buy_tulsi_capsules_1798115780035.jpg',
    gallery: ['/src/assets/images/buy_tulsi_capsules_1798115780035.jpg', '/src/assets/images/super_sharbat_faulad_1798115699041.jpg'],
    section: 'super',
    shortDescription: 'Pure Mulethi & sacred Tulsi blend for clear chest & immunity.',
    description:
      'Soothing Unani licorice root and sacred basil extract prepared for seasonal throat ease and daily respiratory wellness.',
    specifications: [
      { label: 'Net Weight', value: '180g Jar' },
      { label: 'Key Herbs', value: 'Mulethi, Tulsi & Ginger' },
    ],
    sizes: ['180g Jar'],
    colors: ['Earthy Herb'],
    benefits: ['Soothes seasonal throat tickle', '100% pure root extract', 'Caffeine-free comfort'],
    stock: 28,
    lowStockThreshold: 5,
    relatedIds: ['super-1', 'flash-1'],
    isTrending: true,
  },
];

export const CUSTOM_BASKETS: BasketDeal[] = [
  {
    id: 'basket-1',
    name: 'Coughs & Piles Care Basket (3 Items)',
    price: 2999,
    originalPrice: 3999,
    image: '/src/assets/images/basket_capsule_pills_1798115739437.jpg',
    defaultItems: ['Khamira Gaozaban', 'Pure Sidr Honey Jar', 'Anüt-Care Herbal Cream'],
    description: 'Pick any 3 daily herbal capsule jars or tablets and save 30% instantly.',
  },
  {
    id: 'basket-2',
    name: 'Family Care Immunity Basket (3 Items)',
    price: 3199,
    originalPrice: 4200,
    image: '/src/assets/images/basket_family_immunity_1798115739813.jpg',
    defaultItems: ['Jawarish Kamooni', 'Majoon-e-Shabab Pack', 'Digestive Plus Herbal Powder'],
    description: 'Build a 3-piece household Unani care kit tailored for seasonal protection and vitality.',
  },
  {
    id: 'basket-3',
    name: "Men's Vitality & Stamina Basket (3 Items)",
    price: 2999,
    originalPrice: 3999,
    image: '/src/assets/images/basket_mens_vitality_1798115738677.jpg',
    defaultItems: ['Majoon-e-Shabab Pack', 'Digestive Churan Refill', 'Digestive Plus Herbal Powder'],
    description: 'Choose 3 energizing Unani tonics and roots to support strength, endurance, and focus.',
  },
];

export const BEST_SELLING_TOP: Product[] = [
  {
    id: 'best-1',
    name: 'Majoon-e-Shabab Pack',
    slug: 'majoon-e-shabab-pack',
    sku: 'KM-BST-001',
    barcode: '896400100301',
    productType: 'variable',
    category: "Men's Vitality",
    subcategory: 'Resins & Minerals',
    brand: 'Himalayan Pure',
    price: 1000,
    originalPrice: 1400,
    rating: 4.9,
    reviewCount: 118,
    badge: 'BEST SELLER',
    image: '/src/assets/images/best_pure_shilajit_1798115738409.jpg',
    gallery: ['/src/assets/images/best_pure_shilajit_1798115738409.jpg', '/src/assets/images/super_khamira_saffron_1798115698866.jpg', '/src/assets/images/buy_ashwagandha_1798115779170.jpg'],
    section: 'bestselling-top',
    shortDescription: 'Sun-purified Himalayan Shilajit resin with 84+ trace minerals.',
    description:
      'Purified Himalayan Shilajit resin packed with fulvic minerals for lasting energy and stamina.',
    specifications: [
      { label: 'Source', value: 'Skardu & Gilgit Mountains (14,000 ft)' },
      { label: 'Form', value: 'Soft Purified Resin' },
      { label: 'Net Weight', value: '20g / 30g Amber Jar' },
      { label: 'Fulvic Acid', value: '> 72% Natural Assay' },
    ],
    sizes: ['20g Jar', '30g Jar', '50g Twin Pack'],
    colors: ['Pure Black Resin'],
    benefits: ['100% purified resin', 'Rich in 84+ trace minerals', 'Boosts stamina & vitality'],
    stock: 32,
    lowStockThreshold: 6,
    relatedIds: ['super-3', 'buy-3', 'bundle-1'],
    upsellIds: ['super-3', 'bundle-3'],
    crossSellIds: ['buy-3', 'best-2'],
    isFeatured: true,
    isTrending: true,
  },
  {
    id: 'best-2',
    name: 'Khamira Gaozaban',
    slug: 'khamira-gaozaban',
    sku: 'KM-BST-002',
    barcode: '896400100302',
    productType: 'physical',
    category: 'Immunity & Stamina',
    subcategory: 'Capsules',
    brand: 'Karar Matab Classical',
    price: 1000,
    originalPrice: 1400,
    rating: 4.8,
    reviewCount: 74,
    badge: 'BEST SELLER',
    image: '/src/assets/images/best_herbal_capsules_1798115741295.jpg',
    gallery: ['/src/assets/images/best_herbal_capsules_1798115741295.jpg', '/src/assets/images/buy_tulsi_capsules_1798115780035.jpg'],
    section: 'bestselling-top',
    shortDescription: '60 vegetarian herbal capsules for daily gut & immunity balance.',
    description:
      'Convenient daily herbal capsules supporting digestive balance and everyday natural immunity.',
    specifications: [
      { label: 'Count', value: '60 Vegetarian Capsules' },
      { label: 'Dosage', value: '1 Capsule morning & evening' },
      { label: 'Shell', value: '100% Plant Cellulose' },
    ],
    sizes: ['60 Capsules', '120 Capsules'],
    colors: ['Natural Olive'],
    benefits: ['Vegetarian capsule shells', 'Gentle daily formula', 'Standardized pure extracts'],
    stock: 41,
    lowStockThreshold: 8,
    relatedIds: ['buy-2', 'flash-5', 'bundle-2'],
    isFeatured: true,
  },
  {
    id: 'best-3',
    name: 'Jawarish Kamooni',
    slug: 'jawarish-kamooni',
    sku: 'KM-BST-003',
    barcode: '896400100303',
    productType: 'physical',
    category: 'Pure Raw Herbs',
    subcategory: 'Raw Powders',
    brand: 'Hamdani Organics',
    price: 1000,
    originalPrice: 1400,
    rating: 4.8,
    reviewCount: 62,
    badge: 'BEST SELLER',
    image: '/src/assets/images/best_amla_powder_1798115740472.jpg',
    gallery: ['/src/assets/images/best_amla_powder_1798115740472.jpg', '/src/assets/images/buy_moringa_powder_1798115780826.jpg', '/src/assets/images/super_haldi_mortar_1798115698635.jpg'],
    section: 'bestselling-top',
    shortDescription: 'Wild sun-dried Amla powder rich in natural Vitamin C.',
    description:
      'Sun-dried wild Indian gooseberry powder rich in natural Vitamin C for hair, skin, and gut health.',
    specifications: [
      { label: 'Net Weight', value: '250g Airtight Jar' },
      { label: 'Processing', value: 'Shade-Dried Seedless Pulp' },
      { label: 'Use', value: 'Internal Drink or Hair Mask' },
    ],
    sizes: ['250g Jar', '500g Value Pack'],
    colors: ['Earthy Amla'],
    benefits: ['Supports hair & digestion', 'Natural antioxidant boost', 'Finely milled & sifted'],
    stock: 25,
    lowStockThreshold: 6,
    relatedIds: ['best-4', 'buy-1', 'flash-3'],
    isTrending: true,
  },
  {
    id: 'best-4',
    name: 'Halwa-e-Gheekwar',
    slug: 'halwa-e-gheekwar',
    sku: 'KM-BST-004',
    barcode: '896400100304',
    productType: 'physical',
    category: 'Piles & Gut Care',
    subcategory: 'Blood Purifiers',
    brand: 'Hamdani Organics',
    price: 1000,
    originalPrice: 1400,
    rating: 4.7,
    reviewCount: 45,
    badge: 'BEST SELLER',
    image: '/src/assets/images/best_neem_powder_1798115741224.jpg',
    gallery: ['/src/assets/images/best_neem_powder_1798115741224.jpg', '/src/assets/images/buy_triphala_churna_1798115780736.jpg'],
    section: 'bestselling-top',
    shortDescription: 'Shade-dried pure Neem leaf powder for blood & skin purity.',
    description:
      'Pure shade-dried Neem leaf powder for natural blood purification, skin clarity, and gut wellness.',
    specifications: [
      { label: 'Net Weight', value: '200g Jar' },
      { label: 'Part Used', value: '100% Young Neem Leaves' },
      { label: 'Origin', value: 'Multan, Pakistan' },
    ],
    sizes: ['200g Jar', '400g Pack'],
    colors: ['Leaf Green'],
    benefits: ['Supports clear skin', 'Traditional blood purifier', '100% pure neem leaves'],
    stock: 14,
    lowStockThreshold: 5,
    relatedIds: ['buy-4', 'flash-2', 'best-3'],
    isNewArrival: true,
  },
  {
    id: 'best-5',
    name: 'Juniper & Amla Hair Tonic',
    slug: 'juniper-amla-hair-tonic',
    sku: 'KM-BST-005',
    barcode: '896400100305',
    productType: 'physical',
    category: 'Herbal Oils',
    subcategory: 'Botanical Hair Oils',
    brand: 'Tibbi Cold-Press',
    price: 899,
    originalPrice: 1250,
    rating: 4.9,
    reviewCount: 59,
    badge: 'BEST SELLER',
    image: '/src/assets/images/flash_juniper_hair_1798115781547.jpg',
    gallery: ['/src/assets/images/flash_juniper_hair_1798115781547.jpg', '/src/assets/images/flash_argan_oil_1798115820414.jpg'],
    section: 'bestselling-top',
    shortDescription: 'Traditional Amla, Shikakai & Juniper botanical scalp oil.',
    description:
      'Slow-infused Unani botanical hair oil crafted with Amla, Shikakai, and Juniper berry to revitalize hair shine and scalp health.',
    specifications: [
      { label: 'Volume', value: '200 ml Amber Bottle' },
      { label: 'Base', value: 'Cold-Pressed Sesame & Almond' },
    ],
    sizes: ['200ml Bottle'],
    colors: ['Deep Herbal Oil'],
    benefits: ['Strengthens roots naturally', 'Soothes dry itchy scalp', 'Pure herbal infusion'],
    stock: 24,
    lowStockThreshold: 5,
    relatedIds: ['bundle-4', 'super-4'],
    isFeatured: true,
    isTrending: true,
  },
];

export const BUY_AGAIN_PRODUCTS: Product[] = [
  {
    id: 'buy-1',
    name: 'Aloe & Honey Elixir Duo',
    slug: 'aloe-honey-elixir-duo',
    sku: 'KM-BUY-001',
    barcode: '896400100401',
    productType: 'variable',
    category: 'Pure Raw Herbs',
    subcategory: 'Superfood Greens',
    brand: 'Hamdani Organics',
    price: 1000,
    originalPrice: 1350,
    rating: 4.9,
    reviewCount: 83,
    badge: 'FLASH DEAL',
    image: '/src/assets/images/buy_moringa_powder_1798115780826.jpg',
    gallery: ['/src/assets/images/buy_moringa_powder_1798115780826.jpg', '/src/assets/images/best_amla_powder_1798115740472.jpg', '/src/assets/images/super_haldi_mortar_1798115698635.jpg'],
    section: 'buy-again',
    shortDescription: 'Shade-dried organic Moringa leaf powder rich in plant protein.',
    description:
      'Nutrient-dense organic Moringa oleifera leaf powder packed with plant protein and greens.',
    specifications: [
      { label: 'Net Weight', value: '250g / 500g Pouch' },
      { label: 'Harvest', value: 'Fresh 2026 Shade-Dried' },
      { label: 'Nutrition', value: '92 Nutrients & 46 Antioxidants' },
    ],
    sizes: ['250g Pack', '500g Bulk Pouch'],
    colors: ['Vibrant Chlorophyll Green'],
    benefits: ['Daily natural multivitamin', 'Sustained clean energy', 'Fresh vibrant green harvest'],
    stock: 38,
    lowStockThreshold: 7,
    relatedIds: ['best-3', 'super-2', 'buy-2'],
    isNewArrival: true,
    isTrending: true,
  },
  {
    id: 'buy-2',
    name: 'Pure Sidr Honey Jar',
    slug: 'pure-sidr-honey-jar',
    sku: 'KM-BUY-002',
    barcode: '896400100402',
    productType: 'physical',
    category: 'Immunity & Stamina',
    subcategory: 'Capsules',
    brand: 'Dar-ul-Shifa Extracts',
    price: 1000,
    originalPrice: 1350,
    rating: 4.8,
    reviewCount: 39,
    badge: 'FLASH DEAL',
    image: '/src/assets/images/buy_tulsi_capsules_1798115780035.jpg',
    gallery: ['/src/assets/images/buy_tulsi_capsules_1798115780035.jpg', '/src/assets/images/best_herbal_capsules_1798115741295.jpg'],
    section: 'buy-again',
    shortDescription: 'Sacred Basil extract capsules for respiratory & stress support.',
    description:
      'Sacred Basil (Tulsi) extract capsules to soothe respiratory wellness and calm daily stress.',
    specifications: [
      { label: 'Count', value: '60 Extract Capsules' },
      { label: 'Potency', value: '500mg Whole-Leaf Extract' },
    ],
    sizes: ['60 Capsules', '120 Capsules'],
    colors: ['Botanical Olive'],
    benefits: ['Supports clear breathing', 'Adaptogenic stress relief', 'Pure whole-leaf extract'],
    stock: 27,
    lowStockThreshold: 6,
    relatedIds: ['best-2', 'super-1', 'bundle-1'],
    isNewArrival: true,
  },
  {
    id: 'buy-3',
    name: 'Digestive Churan Refill',
    slug: 'digestive-churan-refill',
    sku: 'KM-BUY-003',
    barcode: '896400100403',
    productType: 'physical',
    category: "Men's Vitality",
    subcategory: 'Adaptogenic Roots',
    brand: 'Himalayan Pure',
    price: 1000,
    originalPrice: 1350,
    rating: 4.9,
    reviewCount: 68,
    badge: 'FLASH DEAL',
    image: '/src/assets/images/buy_ashwagandha_1798115779170.jpg',
    gallery: ['/src/assets/images/buy_ashwagandha_1798115779170.jpg', '/src/assets/images/best_pure_shilajit_1798115738409.jpg'],
    section: 'buy-again',
    shortDescription: 'Traditional Unani digestive root & herbal powder blend for gut comfort.',
    description:
      'Authentic root-based Digestive Churan Refill formulated with Asgand Nagori and soothing botanicals for digestion, calmness, and daily vitality.',
    specifications: [
      { label: 'Unani Name', value: 'Asgand Nagori (Withania somnifera)' },
      { label: 'Net Weight', value: '200g Amber Jar' },
    ],
    sizes: ['200g Jar', '400g Jar'],
    colors: ['Natural Root Cream'],
    benefits: ['Pure root formulation', 'Promotes restful sleep', 'Supports strength & focus'],
    stock: 30,
    lowStockThreshold: 6,
    relatedIds: ['best-1', 'super-3', 'bundle-3'],
    isTrending: true,
  },
  {
    id: 'buy-4',
    name: 'Herbal Detox Paste',
    slug: 'herbal-detox-paste',
    sku: 'KM-BUY-004',
    barcode: '896400100404',
    productType: 'physical',
    category: 'Piles & Gut Care',
    subcategory: 'Digestive Churna',
    brand: 'Karar Matab Classical',
    price: 1000,
    originalPrice: 1350,
    rating: 4.8,
    reviewCount: 54,
    badge: 'FLASH DEAL',
    image: '/src/assets/images/buy_triphala_churna_1798115780736.jpg',
    gallery: ['/src/assets/images/buy_triphala_churna_1798115780736.jpg', '/src/assets/images/flash_majoon_ajeeb_1798115781034.jpg', '/src/assets/images/flash_capsule_anjeerbal_1798115822134.jpg'],
    section: 'buy-again',
    shortDescription: 'Classical Amla, Haritaki & Bibhitaki detox blend for gut comfort.',
    description:
      'Classic three-fruit Unani & Ayurvedic blend of Amla, Haritaki, and Bibhitaki for gentle detox.',
    specifications: [
      { label: 'Ratio', value: 'Classical 1:2:4 Balanced Blend' },
      { label: 'Net Weight', value: '250g Jar' },
    ],
    sizes: ['250g Jar', '500g Pack'],
    colors: ['Warm Amber Herb'],
    benefits: ['Overnight gut comfort', 'Non-habit forming', 'Balances digestion naturally'],
    stock: 21,
    lowStockThreshold: 5,
    relatedIds: ['flash-2', 'flash-5', 'best-4'],
    isNewArrival: true,
  },
  {
    id: 'buy-5',
    name: 'Safed Musli & Saffron Gold Pack',
    slug: 'safed-musli-saffron-gold-pack',
    sku: 'KM-BUY-005',
    barcode: '896400100405',
    productType: 'physical',
    category: "Men's Vitality",
    categories: ["Men's Vitality", 'Pure Raw Herbs'],
    subcategory: 'Vitality Roots',
    brand: 'Himalayan Pure',
    price: 1299,
    originalPrice: 1750,
    rating: 4.9,
    reviewCount: 61,
    badge: 'FLASH DEAL',
    image: '/src/assets/images/super_khamira_saffron_1798115698866.jpg',
    gallery: ['/src/assets/images/super_khamira_saffron_1798115698866.jpg', '/src/assets/images/buy_ashwagandha_1798115779170.jpg'],
    section: 'buy-again',
    shortDescription: 'Restorative Safed Musli & Kashmiri saffron herbal powder pack.',
    description:
      'Authentic Unani vitality tonic milled from select Safed Musli roots and pure saffron threads for endurance and daily strength.',
    specifications: [
      { label: 'Net Weight', value: '150g Sealed Jar' },
      { label: 'Purity', value: '100% Natural Root Extract' },
    ],
    sizes: ['150g Jar', '300g Pack'],
    colors: ['Saffron Cream'],
    benefits: ['Restores natural stamina', 'Supports calm focus & vigor', 'Zero synthetic fillers'],
    stock: 25,
    lowStockThreshold: 5,
    relatedIds: ['best-1', 'buy-3', 'super-3'],
    isNewArrival: true,
    isTrending: true,
  },
];

export const FLASH_OFFER_PRODUCTS: Product[] = [
  {
    id: 'flash-1',
    name: 'Cough & Throat Care Herbs',
    subtitle: '(3 Pieces)',
    slug: 'cough-throat-care-herbs',
    sku: 'KM-FLS-001',
    barcode: '896400100501',
    productType: 'physical',
    category: 'Joint & Pain Relief',
    subcategory: 'Skin & Foot Relief',
    brand: 'Dar-ul-Shifa Extracts',
    price: 899,
    originalPrice: 1000,
    rating: 4.7,
    reviewCount: 22,
    badge: 'OFFER',
    image: '/src/assets/images/flash_corn_resistance_1798115782326.jpg',
    gallery: ['/src/assets/images/flash_corn_resistance_1798115782326.jpg', '/src/assets/images/bundle_joint_immunity_1798115696698.jpg'],
    section: 'flash-grid',
    shortDescription: '3-piece soothing herbal regimen for throat comfort and seasonal care.',
    description:
      'Targeted Unani 3-piece herbal formulation crafted with warming botanicals to soothe throat irritation and seasonal discomfort.',
    specifications: [
      { label: 'Pack Size', value: '3 Botanical Tubes/Bottles' },
      { label: 'Use', value: 'Topical Application' },
    ],
    sizes: ['3-Piece Kit'],
    colors: ['Natural Cream'],
    benefits: ['3-piece complete care kit', 'Soothing botanical extracts', 'Visible comfort in days'],
    stock: 16,
    lowStockThreshold: 5,
    relatedIds: ['bundle-3', 'flash-4'],
  },
  {
    id: 'flash-2',
    name: 'Digestive Plus Herbal Powder',
    subtitle: '(Strong Care)',
    slug: 'digestive-plus-herbal-powder',
    sku: 'KM-FLS-002',
    barcode: '896400100502',
    productType: 'variable',
    category: 'Piles & Gut Care',
    subcategory: 'Khamira & Majoon',
    brand: 'Karar Matab Classical',
    price: 1349,
    originalPrice: 1500,
    rating: 4.9,
    reviewCount: 91,
    badge: 'OFFER',
    image: '/src/assets/images/flash_majoon_ajeeb_1798115781034.jpg',
    gallery: ['/src/assets/images/flash_majoon_ajeeb_1798115781034.jpg', '/src/assets/images/buy_triphala_churna_1798115780736.jpg'],
    section: 'flash-grid',
    shortDescription: 'Classical herbal electuary for rapid digestive & seasonal relief.',
    description:
      'Renowned classical Unani herbal paste for rapid digestive comfort, seasonal relief, and strength.',
    specifications: [
      { label: 'Form', value: 'Classical Herbal Paste (Majoon)' },
      { label: 'Pack Size', value: '3 Jars Course Pack' },
    ],
    sizes: ['Single Jar', '3-Jar Strong Care'],
    colors: ['Rich Herbal Dark'],
    benefits: ['Authentic classical Majoon', 'Fast-acting gut & chest relief', 'Prepared in small batches'],
    stock: 18,
    lowStockThreshold: 5,
    relatedIds: ['buy-4', 'flash-5', 'bundle-2'],
    isFeatured: true,
    isTrending: true,
  },
  {
    id: 'flash-3',
    name: 'Joint Care Herbal Capsule',
    subtitle: '(3 Pieces)',
    slug: 'joint-care-herbal-capsule',
    sku: 'KM-FLS-003',
    barcode: '896400100503',
    productType: 'physical',
    category: 'Joint & Pain Relief',
    subcategory: 'Joint Capsules',
    brand: 'Dar-ul-Shifa Extracts',
    price: 799,
    originalPrice: 1000,
    rating: 4.8,
    reviewCount: 47,
    badge: 'OFFER',
    image: '/src/assets/images/best_herbal_capsules_1798115741295.jpg',
    gallery: ['/src/assets/images/best_herbal_capsules_1798115741295.jpg', '/src/assets/images/flash_capsule_anjeerbal_1798115822134.jpg'],
    section: 'flash-grid',
    shortDescription: 'Standardized botanical capsules supporting knee mobility and morning joint flexibility.',
    description:
      'Standardized botanical capsules supporting knee mobility and morning joint flexibility with Suranjan, Shallaki, Guggul, and Ashwagandha.',
    specifications: [
      { label: 'Key Herbs', value: 'Suranjan, Shallaki, Guggul, Ashwagandha' },
      { label: 'Count', value: '60 Herbal Capsules' },
    ],
    sizes: ['60 Capsules', '3-Bottle Course'],
    colors: ['Botanical Olive'],
    benefits: ['Supports knee mobility', 'Morning joint flexibility', 'Standardized botanical extract'],
    stock: 24,
    lowStockThreshold: 6,
    relatedIds: ['flash-4', 'best-3'],
    isNewArrival: true,
  },
  {
    id: 'flash-4',
    name: 'Joint-Care Herbal Cream',
    subtitle: '(3 Pieces)',
    slug: 'joint-care-herbal-cream',
    sku: 'KM-FLS-004',
    barcode: '896400100504',
    productType: 'physical',
    category: 'Joint & Pain Relief',
    categories: ['Joint & Pain Relief', 'Herbal Oils'],
    subcategory: 'Topical Care',
    brand: 'Tibbi Cold-Press',
    price: 799,
    originalPrice: 1100,
    rating: 4.8,
    reviewCount: 58,
    badge: 'OFFER',
    image: '/src/assets/images/flash_argan_oil_1798115820414.jpg',
    gallery: ['/src/assets/images/flash_argan_oil_1798115820414.jpg', '/src/assets/images/bundle_joint_immunity_1798115696698.jpg'],
    section: 'flash-grid',
    shortDescription: 'Deep-penetrating warming herbal topical oil & cream for muscle and joint relief.',
    description:
      'Deep-penetrating warming herbal topical cream and massage oil enriched with Wintergreen Oil, Eucalyptus, Clove, and Camphor for targeted muscle and joint relief.',
    specifications: [
      { label: 'Key Herbs', value: 'Wintergreen Oil, Eucalyptus, Clove, Camphor' },
      { label: 'Pack', value: '3 Tubes Course Pack' },
    ],
    sizes: ['Single Tube', '3-Piece Pack'],
    colors: ['Warm Herbal Cream'],
    benefits: ['Targeted muscle & joint relief', 'Deep-penetrating warmth', 'Fast-absorbing herbal formula'],
    stock: 20,
    lowStockThreshold: 5,
    relatedIds: ['bundle-3', 'flash-3'],
    isNewArrival: true,
    isTrending: true,
  },
  {
    id: 'flash-5',
    name: 'Anüt-Care Herbal Cream',
    subtitle: '(3 Pieces)',
    slug: 'anut-care-herbal-cream',
    sku: 'KM-FLS-005',
    barcode: '896400100505',
    productType: 'physical',
    category: 'Piles & Gut Care',
    subcategory: 'Digestive Capsules',
    brand: 'Dar-ul-Shifa Extracts',
    price: 949,
    originalPrice: 1100,
    rating: 4.8,
    reviewCount: 34,
    badge: 'OFFER',
    image: '/src/assets/images/flash_capsule_anjeerbal_1798115822134.jpg',
    gallery: ['/src/assets/images/flash_capsule_anjeerbal_1798115822134.jpg', '/src/assets/images/best_herbal_capsules_1798115741295.jpg'],
    section: 'flash-grid',
    shortDescription: 'Fig & honey botanical capsules for smooth gut comfort.',
    description:
      'Fig and honey-infused herbal capsule pack supporting digestion, vitality, and natural fiber balance.',
    specifications: [
      { label: 'Key Herb', value: 'Anjeer (Wild Fig) & Senna Leaf' },
      { label: 'Pack', value: '3 Bottles (180 Capsules Total)' },
    ],
    sizes: ['3-Bottle Course'],
    colors: ['Fig Amber'],
    benefits: ['Infused with pure fig extract', 'Gentle digestive relief', '3-pack value bundle'],
    stock: 29,
    lowStockThreshold: 6,
    relatedIds: ['flash-2', 'buy-4', 'best-2'],
    isNewArrival: true,
  },
  {
    id: 'flash-6',
    name: 'Immunity Booster Herbal Drink',
    subtitle: '(3 Pieces)',
    slug: 'immunity-booster-herbal-drink',
    sku: 'KM-FLS-006',
    barcode: '896400100506',
    productType: 'physical',
    category: 'Immunity & Stamina',
    subcategory: 'Metabolic Wellness',
    brand: 'Karar Matab Classical',
    price: 1199,
    originalPrice: 1500,
    rating: 4.8,
    reviewCount: 41,
    badge: 'OFFER',
    image: '/src/assets/images/flash_jow_jamun_1798115821883.jpg',
    gallery: ['/src/assets/images/flash_jow_jamun_1798115821883.jpg', '/src/assets/images/buy_moringa_powder_1798115780826.jpg'],
    section: 'flash-grid',
    shortDescription: 'Roasted barley & Jamun seed formula for metabolic balance.',
    description:
      'Barley and Jamun seed traditional Unani blend formulated to support balanced metabolism and wellness.',
    specifications: [
      { label: 'Ingredients', value: 'Jow (Barley), Maghz-e-Jamun, Gurmar' },
      { label: 'Pack', value: '3 Course Jars' },
    ],
    sizes: ['3-Piece Pack'],
    colors: ['Roasted Earth'],
    benefits: ['Pure Jamun seed & barley', 'Supports metabolic balance', '3-piece course pack'],
    stock: 3,
    lowStockThreshold: 5,
    relatedIds: ['buy-1', 'best-2'],
  },
];

export const UPCOMING_FORMULATIONS: UpcomingProduct[] = [
  {
    id: 'upcoming-1',
    name: 'Advanced Immunity Herb',
    image: '/src/assets/images/upcoming_silver_memory_1798115822111.jpg',
    releaseNote: 'Traditional brain & memory tonic launching next month.',
  },
  {
    id: 'upcoming-2',
    name: 'Herbal Super Comfort Capsule',
    image: '/src/assets/images/upcoming_sugar_control_1798115820898.jpg',
    releaseNote: 'Bitter gourd, Jamun & Gurmar botanical complex coming soon.',
  },
  {
    id: 'upcoming-3',
    name: 'Pure Herbal Gold Blend',
    image: '/src/assets/images/upcoming_ghee_fiber_1798115823668.jpg',
    releaseNote: 'Desi ghee & psyllium restorative herbal blend in final batch testing.',
  },
];

export const ALL_PRODUCTS: Product[] = [
  ...BUNDLE_DEALS,
  ...SUPER_DEALS,
  ...BEST_SELLING_TOP,
  ...BUY_AGAIN_PRODUCTS,
  ...FLASH_OFFER_PRODUCTS,
];

export const BASKET_PICK_OPTIONS = [
  { id: 'opt-1', name: 'Majoon-e-Shabab Pack', price: 1499, image: '/src/assets/images/best_pure_shilajit_1798115738409.jpg' },
  { id: 'opt-2', name: 'Khamira Gaozaban', price: 1499, image: '/src/assets/images/best_herbal_capsules_1798115741295.jpg' },
  { id: 'opt-3', name: 'Jawarish Kamooni', price: 1999, image: '/src/assets/images/best_amla_powder_1798115740472.jpg' },
  { id: 'opt-4', name: 'Halwa-e-Gheekwar', price: 1499, image: '/src/assets/images/best_neem_powder_1798115741224.jpg' },
  { id: 'opt-5', name: 'Aloe & Honey Elixir Duo', price: 999, image: '/src/assets/images/buy_moringa_powder_1798115780826.jpg' },
  { id: 'opt-6', name: 'Pure Sidr Honey Jar', price: 1499, image: '/src/assets/images/buy_tulsi_capsules_1798115780035.jpg' },
  { id: 'opt-7', name: 'Digestive Churan Refill', price: 1499, image: '/src/assets/images/buy_ashwagandha_1798115779170.jpg' },
  { id: 'opt-8', name: 'Herbal Detox Paste', price: 1499, image: '/src/assets/images/buy_triphala_churna_1798115780736.jpg' },
  { id: 'opt-9', name: 'Digestive Plus Herbal Powder', price: 1499, image: '/src/assets/images/flash_majoon_ajeeb_1798115781034.jpg' },
  { id: 'opt-10', name: 'Anüt-Care Herbal Cream', price: 1499, image: '/src/assets/images/flash_capsule_anjeerbal_1798115822134.jpg' },
];

export const TOP_BRANDS = [
  { id: 'brand-1', name: 'Karar Matab Classical', specialty: 'Authentic Unani Syrups & Majoon', origin: 'Lahore' },
  { id: 'brand-2', name: 'Himalayan Pure', specialty: 'Skardu Shilajit & Mountain Roots', origin: 'Gilgit-Baltistan' },
  { id: 'brand-3', name: 'Dar-ul-Shifa Extracts', specialty: 'Standardized Khamira Gaozaban', origin: 'Karachi' },
  { id: 'brand-4', name: 'Hamdani Organics', specialty: 'Shade-Dried Raw Powders', origin: 'Multan' },
  { id: 'brand-5', name: 'Tibbi Cold-Press', specialty: 'Pure Cold-Pressed Botanical Oils', origin: 'Islamabad' },
];

export const CUSTOMER_REVIEWS_SEED: ProductReview[] = [
  {
    id: 'rev-1',
    productId: 'best-1',
    authorName: 'Tariq Mahmood (Islamabad)',
    rating: 5,
    comment: 'Majoon-e-Shabab Pack dissolved completely in warm milk — genuine Himalayan quality and noticeable energy within 5 days.',
    verified: true,
    createdAt: '2026-10-18T10:00:00.000Z',
  },
  {
    id: 'rev-2',
    productId: 'flash-2',
    authorName: 'Sadia Kamran (Lahore)',
    rating: 5,
    comment: 'Digestive Plus Herbal Powder helped our whole family with digestion. Neatly sealed glass jars and fast COD delivery.',
    verified: true,
    createdAt: '2026-10-24T14:30:00.000Z',
  },
  {
    id: 'rev-3',
    productId: 'bundle-3',
    authorName: 'Haji Abdul Razaq (Faisalabad)',
    rating: 5,
    comment: 'Ordered the Family Care Herbal Set for my father. Knee stiffness reduced significantly after two weeks.',
    verified: true,
    createdAt: '2026-11-02T09:15:00.000Z',
  },
  {
    id: 'rev-4',
    productId: 'buy-1',
    authorName: 'Ayesha Siddiqa (Karachi)',
    rating: 5,
    comment: 'Very fresh bright green Moringa powder — no stem grit at all. Already on my second pouch.',
    verified: true,
    createdAt: '2026-11-12T16:45:00.000Z',
  },
];
