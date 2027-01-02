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

export type AffiliateCurrency = 'PKR' | 'USD' | 'GBP' | 'AED' | 'EUR' | 'SAR' | 'CAD';

export const AFFILIATE_CURRENCIES: Array<{
  code: AffiliateCurrency;
  label: string;
  symbol: string;
  decimals: number;
}> = [
  { code: 'PKR', label: 'PKR (Rs.) — Pakistan Rupee', symbol: 'Rs.', decimals: 0 },
  { code: 'USD', label: 'USD ($) — US Dollar', symbol: '$', decimals: 2 },
  { code: 'GBP', label: 'GBP (£) — British Pound', symbol: '£', decimals: 2 },
  { code: 'AED', label: 'AED — UAE Dirham', symbol: 'AED', decimals: 2 },
  { code: 'EUR', label: 'EUR (€) — Euro', symbol: '€', decimals: 2 },
  { code: 'SAR', label: 'SAR — Saudi Riyal', symbol: 'SAR', decimals: 2 },
  { code: 'CAD', label: 'CAD (CA$) — Canadian Dollar', symbol: 'CA$', decimals: 2 },
];

export const AFFILIATE_MARKETS: string[] = [
  'Pakistan',
  'USA',
  'UK',
  'UAE',
  'Saudi Arabia',
  'Canada',
  'Europe',
  'International',
];

export const AFFILIATE_CATEGORIES: string[] = [
  'Beauty & Skincare',
  'Fashion',
  'Electronics',
  'Home & Kitchen',
  'Sports & Fitness',
  'Baby & Kids',
  'Health & Wellness',
  'Automotive',
];

export interface AffiliateProduct {
  id: string;
  name: string;
  description?: string;
  shortDescription?: string;
  price: number;
  originalPrice?: number;
  currency: AffiliateCurrency | string;
  country: string;
  supplierName: string;
  trackingUrl: string;
  category: string;
  image: string;
  isDemo?: boolean;
  isFeaturedOnHome?: boolean;
  isActive?: boolean;
  clickCount?: number;
  lastClickedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AffiliateClickLog {
  id: string;
  productId: string;
  productName: string;
  supplierName: string;
  country: string;
  currency: string;
  category: string;
  sourcePage: string;
  clickedAt: string;
}

export interface AffiliateClickReport {
  totalClicks: number;
  clicksToday: number;
  clicksLast7Days: number;
  trackedProductsCount: number;
  byProduct: Array<{
    productId: string;
    productName: string;
    supplierName: string;
    country: string;
    currency: string;
    category: string;
    price: number;
    clicks: number;
    lastClickedAt?: string;
  }>;
  byCountry: Array<{ country: string; clicks: number }>;
  byCategory: Array<{ category: string; clicks: number }>;
  bySupplier: Array<{ supplierName: string; clicks: number }>;
  recentClicks: AffiliateClickLog[];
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

export interface HakeemProfileConfig {
  name?: string;
  qualifications?: string;
  registrationNumber?: string;
  experience?: string;
  specialization?: string;
  languages?: string;
  bio?: string;
  photoUrl?: string;
  clinicAddress?: string;
  clinicTimings?: string;
  contactPhone?: string;
  showVerifiedBadge?: boolean;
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
  hakeemProfile?: HakeemProfileConfig;
  sections: HomepageSectionsConfig;
  customSections?: CustomHomepageSection[];
  dealMediaItems?: DealMediaItem[];
  affiliateProducts?: AffiliateProduct[];
  deletedAffiliateIds?: string[];
  deletedReviewIds?: string[];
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

export const DEFAULT_AFFILIATE_PRODUCTS: AffiliateProduct[] = [
  // 1. Beauty & Skincare (4 items)
  {
    id: 'demo-aff-beauty-1',
    name: 'Brightening Vitamin C 15% Face Serum (30ml)',
    shortDescription: 'Antioxidant botanical Vitamin C drops for even skin tone and daily radiance.',
    description: 'Antioxidant botanical Vitamin C drops formulated to support even skin tone and daily radiance.',
    price: 2450,
    originalPrice: 3100,
    currency: 'PKR',
    country: 'Pakistan',
    supplierName: 'Daraz Beauty Hub',
    trackingUrl: 'https://www.daraz.pk/catalog/?q=vitamin+c+face+serum',
    category: 'Beauty & Skincare',
    image: '/images/affiliate-demo/beauty-serum.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'demo-aff-beauty-2',
    name: 'Ceramide Barrier Hydrating Face Cream (50ml)',
    shortDescription: 'Lightweight ceramide and hyaluronic gel-cream for 48-hour moisture lock.',
    description: 'Lightweight ceramide and hyaluronic gel-cream designed for soothing 48-hour barrier hydration.',
    price: 34,
    originalPrice: 42,
    currency: 'USD',
    country: 'USA',
    supplierName: 'Sephora Partner Outlet',
    trackingUrl: 'https://www.sephora.com/search?keyword=ceramide+barrier+cream',
    category: 'Beauty & Skincare',
    image: '/images/affiliate-demo/beauty-cream.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:01:00.000Z',
  },
  {
    id: 'demo-aff-beauty-3',
    name: 'Daily Mineral Sunscreen SPF 50+ (100ml)',
    shortDescription: 'No-white-cast zinc mineral UV shield safe for sensitive skin.',
    description: 'Sheer non-greasy broad-spectrum SPF 50+ zinc mineral lotion suitable for sensitive skin.',
    price: 18.5,
    originalPrice: 24,
    currency: 'GBP',
    country: 'UK',
    supplierName: 'Boots UK Marketplace',
    trackingUrl: 'https://www.boots.com/sitesearch?searchTerm=mineral+sunscreen+spf+50',
    category: 'Beauty & Skincare',
    image: '/images/affiliate-demo/beauty-sunscreen.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:02:00.000Z',
  },
  {
    id: 'demo-aff-beauty-4',
    name: 'Damask Rosewater Soothing Facial Mist (120ml)',
    shortDescription: 'Steam-distilled organic damask rose mist to refresh and tone.',
    description: 'Alcohol-free steam-distilled organic damask rose hydrosol mist for instant skin hydration.',
    price: 69,
    originalPrice: 89,
    currency: 'AED',
    country: 'UAE',
    supplierName: 'Noon Glow UAE',
    trackingUrl: 'https://www.noon.com/uae-en/search/?q=rosewater+facial+mist',
    category: 'Beauty & Skincare',
    image: '/images/affiliate-demo/beauty-mist.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:03:00.000Z',
  },

  // 2. Fashion (4 items)
  {
    id: 'demo-aff-fashion-1',
    name: 'Classic Tortoiseshell Polarized Sunglasses',
    shortDescription: 'Hand-finished acetate frames with UV400 anti-glare polarized lenses.',
    description: 'Hand-finished tortoiseshell acetate eyewear with UV400 anti-glare polarized lenses.',
    price: 48,
    originalPrice: 65,
    currency: 'GBP',
    country: 'UK',
    supplierName: 'John Lewis Partner',
    trackingUrl: 'https://www.johnlewis.com/search?search-term=tortoiseshell+polarized+sunglasses',
    category: 'Fashion',
    image: '/images/affiliate-demo/fashion-sunglasses.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:04:00.000Z',
  },
  {
    id: 'demo-aff-fashion-2',
    name: 'Structured Pebbled Leather Crossbody Bag',
    shortDescription: 'Full-grain caramel leather everyday satchel with adjustable shoulder strap.',
    description: 'Full-grain pebbled leather crossbody satchel with organized dual-zip compartments.',
    price: 89,
    originalPrice: 119,
    currency: 'USD',
    country: 'USA',
    supplierName: 'Nordstrom Select',
    trackingUrl: 'https://www.nordstrom.com/sr?keyword=leather+crossbody+bag',
    category: 'Fashion',
    image: '/images/affiliate-demo/fashion-handbag.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:05:00.000Z',
  },
  {
    id: 'demo-aff-fashion-3',
    name: 'Minimalist Stainless Steel Dress Watch',
    shortDescription: 'Sapphire-coated crystal timepiece with brushed link bracelet and date window.',
    description: 'Classic 40mm stainless steel dress wristwatch featuring sapphire glass and 50m water resistance.',
    price: 295,
    originalPrice: 360,
    currency: 'AED',
    country: 'UAE',
    supplierName: 'Namshi Luxury UAE',
    trackingUrl: 'https://www.namshi.com/uae-en/search/?q=stainless+steel+dress+watch',
    category: 'Fashion',
    image: '/images/affiliate-demo/fashion-watch.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:06:00.000Z',
  },
  {
    id: 'demo-aff-fashion-4',
    name: 'Soft Merino Ribbed Winter Scarf',
    shortDescription: 'Warm breathable fine-ribbed wool scarf for formal and casual layering.',
    description: 'Soft breathable fine-ribbed wool winter wrap tailored for crisp cold evenings.',
    price: 3850,
    originalPrice: 4900,
    currency: 'PKR',
    country: 'Pakistan',
    supplierName: 'Khaadi Artisans Partner',
    trackingUrl: 'https://pk.khaadi.com/search?q=wool+scarf',
    category: 'Fashion',
    image: '/images/affiliate-demo/fashion-scarf.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:07:00.000Z',
  },

  // 3. Electronics (4 items)
  {
    id: 'demo-aff-electronics-1',
    name: 'Studio ANC Wireless Over-Ear Headphones',
    shortDescription: 'Hybrid active noise cancellation, 40-hour battery, and multipoint Bluetooth.',
    description: 'Studio-tuned wireless over-ear headphones featuring hybrid ANC and 40-hour playback.',
    price: 129.99,
    originalPrice: 169.99,
    currency: 'USD',
    country: 'USA',
    supplierName: 'Best Buy Partner',
    trackingUrl: 'https://www.bestbuy.com/site/searchpage.jsp?st=wireless+noise+cancelling+headphones',
    category: 'Electronics',
    image: '/images/affiliate-demo/electronics-headphones.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:08:00.000Z',
  },
  {
    id: 'demo-aff-electronics-2',
    name: 'Compact 65W GaN USB-C Fast Wall Charger',
    shortDescription: 'Pocket-sized gallium nitride fast adapter for laptops, tablets, and phones.',
    description: 'High-efficiency 65W GaN PD wall charger supporting fast charging across laptops and phones.',
    price: 115,
    originalPrice: 149,
    currency: 'AED',
    country: 'UAE',
    supplierName: 'Amazon UAE Electronics',
    trackingUrl: 'https://www.amazon.ae/s?k=65w+gan+usb+c+charger',
    category: 'Electronics',
    image: '/images/affiliate-demo/electronics-charger.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:09:00.000Z',
  },
  {
    id: 'demo-aff-electronics-3',
    name: 'Ultra-Slim 1TB USB-C Portable SSD Drive',
    shortDescription: 'Brushed aluminum NVMe external solid-state drive up to 1,050 MB/s.',
    description: 'Shock-resistant brushed aluminum 1TB NVMe portable SSD with USB 3.2 Gen 2 cable.',
    price: 79,
    originalPrice: 99,
    currency: 'GBP',
    country: 'UK',
    supplierName: 'Currys UK Tech',
    trackingUrl: 'https://www.currys.co.uk/search?q=1tb+portable+ssd',
    category: 'Electronics',
    image: '/images/affiliate-demo/electronics-ssd.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:10:00.000Z',
  },
  {
    id: 'demo-aff-electronics-4',
    name: 'AMOLED GPS Fitness & Health Smartwatch',
    shortDescription: 'Always-on AMOLED display with heart-rate tracking and 14-day battery.',
    description: 'Crisp AMOLED circular smartwatch with built-in GPS, sleep tracking, and 5ATM waterproofing.',
    price: 14999,
    originalPrice: 18500,
    currency: 'PKR',
    country: 'Pakistan',
    supplierName: 'PriceOye Partner',
    trackingUrl: 'https://priceoye.pk/search?q=amoled+smartwatch',
    category: 'Electronics',
    image: '/images/affiliate-demo/electronics-smartwatch.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:11:00.000Z',
  },

  // 4. Home & Kitchen (4 items)
  {
    id: 'demo-aff-kitchen-1',
    name: 'Precision Electric Gooseneck Pour-Over Kettle',
    shortDescription: 'Variable temperature kettle with walnut handle and precision pour spout.',
    description: 'Matte stainless gooseneck electric kettle crafted for pour-over coffee and herbal teas.',
    price: 54.99,
    originalPrice: 72,
    currency: 'GBP',
    country: 'UK',
    supplierName: 'Amazon UK Home',
    trackingUrl: 'https://www.amazon.co.uk/s?k=electric+gooseneck+kettle',
    category: 'Home & Kitchen',
    image: '/images/affiliate-demo/kitchen-kettle.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:12:00.000Z',
  },
  {
    id: 'demo-aff-kitchen-2',
    name: 'Borosilicate Glass Pantry Jar with Bamboo Lid',
    shortDescription: 'Airtight silicone-sealed clear glass canister for dry herbs, tea, and grains.',
    description: 'Heavy-duty borosilicate pantry canister with eco bamboo silicone-sealed lid.',
    price: 1850,
    originalPrice: 2400,
    currency: 'PKR',
    country: 'Pakistan',
    supplierName: 'Habitt Home Partner',
    trackingUrl: 'https://habitt.com/search?q=glass+storage+jar',
    category: 'Home & Kitchen',
    image: '/images/affiliate-demo/kitchen-storage.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:13:00.000Z',
  },
  {
    id: 'demo-aff-kitchen-3',
    name: 'Stainless Steel Coffee & Whole-Spice Grinder',
    shortDescription: 'High-torque stainless blade mill for fresh spices, seeds, and coffee beans.',
    description: 'Compact stainless steel electric grinder engineered for freshly roasted beans and dry spices.',
    price: 39.95,
    originalPrice: 49.95,
    currency: 'USD',
    country: 'USA',
    supplierName: 'Williams Sonoma Partner',
    trackingUrl: 'https://www.williams-sonoma.com/search/results.html?words=electric+spice+grinder',
    category: 'Home & Kitchen',
    image: '/images/affiliate-demo/kitchen-grinder.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:14:00.000Z',
  },
  {
    id: 'demo-aff-kitchen-4',
    name: 'Double-Wall Ceramic Insulated Coffee Tumbler',
    shortDescription: 'True-taste ceramic interior travel tumbler that keeps drinks hot for 6 hours.',
    description: 'Sage matte insulated travel mug lined with non-reactive ceramic for pure beverage flavor.',
    price: 84,
    originalPrice: 110,
    currency: 'AED',
    country: 'UAE',
    supplierName: 'Pottery Barn UAE',
    trackingUrl: 'https://www.potterybarn.ae/en/search?q=insulated+coffee+tumbler',
    category: 'Home & Kitchen',
    image: '/images/affiliate-demo/kitchen-tumbler.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:15:00.000Z',
  },

  // 5. Sports & Fitness (4 items)
  {
    id: 'demo-aff-sports-1',
    name: 'Non-Slip 6mm Eco Alignment Yoga Mat',
    shortDescription: 'High-density cushioned TPE studio mat complete with woven carry strap.',
    description: 'Cushioned 6mm non-slip exercise and yoga mat crafted from eco-friendly TPE with carry strap.',
    price: 125,
    originalPrice: 159,
    currency: 'AED',
    country: 'UAE',
    supplierName: 'Decathlon UAE Partner',
    trackingUrl: 'https://www.decathlon.ae/en/search?q=yoga+mat+6mm',
    category: 'Sports & Fitness',
    image: '/images/affiliate-demo/sports-yogamat.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:16:00.000Z',
  },
  {
    id: 'demo-aff-sports-2',
    name: '5kg Rubber-Coated Hex Dumbbell Pair',
    shortDescription: 'Knurled chrome handles with anti-roll hexagonal rubber weights for home gyms.',
    description: 'Durable cast-iron hex dumbbells coated in protective low-odor rubber with ergonomic grip.',
    price: 36,
    originalPrice: 45,
    currency: 'GBP',
    country: 'UK',
    supplierName: 'Sports Direct UK',
    trackingUrl: 'https://www.sportsdirect.com/searchresults?descriptionfilter=hex+dumbbells',
    category: 'Sports & Fitness',
    image: '/images/affiliate-demo/sports-dumbbells.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:17:00.000Z',
  },
  {
    id: 'demo-aff-sports-3',
    name: 'Insulated Stainless Steel 750ml Gym Flask',
    shortDescription: 'Triple-wall vacuum flask keeping water icy cold for 24 hours on the move.',
    description: 'Sweat-free powder-coated 18/8 stainless steel sport bottle with leakproof loop cap.',
    price: 26.5,
    originalPrice: 34,
    currency: 'USD',
    country: 'USA',
    supplierName: 'REI Outdoor Partner',
    trackingUrl: 'https://www.rei.com/search?q=insulated+stainless+water+bottle',
    category: 'Sports & Fitness',
    image: '/images/affiliate-demo/sports-bottle.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:18:00.000Z',
  },
  {
    id: 'demo-aff-sports-4',
    name: 'Digital Counter Speed Jump Rope',
    shortDescription: 'Ball-bearing tangle-free cable with built-in LCD jump and calorie tracker.',
    description: 'Adjustable steel-core cardio jump rope featuring digital LCD counter and cushioned grips.',
    price: 2200,
    originalPrice: 2850,
    currency: 'PKR',
    country: 'Pakistan',
    supplierName: 'Fitness Depot PK',
    trackingUrl: 'https://www.daraz.pk/catalog/?q=digital+jump+rope',
    category: 'Sports & Fitness',
    image: '/images/affiliate-demo/sports-jumprope.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:19:00.000Z',
  },

  // 6. Baby & Kids (4 items)
  {
    id: 'demo-aff-baby-1',
    name: 'HD Night-Vision Baby Video Monitor Kit',
    shortDescription: 'Two-way audio parent screen with infrared night vision and room temperature sensor.',
    description: 'Secure encrypted 2.4GHz baby video monitor featuring pan-tilt camera and temperature alerts.',
    price: 320,
    originalPrice: 399,
    currency: 'AED',
    country: 'UAE',
    supplierName: 'Mothercare UAE',
    trackingUrl: 'https://www.mothercare.ae/en/search?q=baby+video+monitor',
    category: 'Baby & Kids',
    image: '/images/affiliate-demo/baby-monitor.svg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:20:00.000Z',
  },
  {
    id: 'demo-aff-baby-2',
    name: 'Organic Cotton Muslin Swaddle Wraps (3-Pack)',
    shortDescription: 'Ultra-soft breathable organic cotton newborn blankets in calm botanical prints.',
    description: 'Pre-washed GOTS-certified organic muslin swaddle wraps gentle on delicate newborn skin.',
    price: 28,
    originalPrice: 36,
    currency: 'USD',
    country: 'USA',
    supplierName: 'Target Baby US',
    trackingUrl: 'https://www.target.com/s?searchTerm=organic+muslin+swaddle',
    category: 'Baby & Kids',
    image: '/images/affiliate-demo/baby-swaddle.svg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:21:00.000Z',
  },
  {
    id: 'demo-aff-baby-3',
    name: 'BPA-Free Silicone Suction Feeding & Cup Set',
    shortDescription: 'Dishwasher-safe divided suction plate, training cup, and soft-tip beech spoon.',
    description: 'Food-grade platinum silicone weaning set designed to stay put on toddler highchair trays.',
    price: 22.5,
    originalPrice: 29,
    currency: 'GBP',
    country: 'UK',
    supplierName: 'Mamas & Papas UK',
    trackingUrl: 'https://www.mamasandpapas.com/search?q=silicone+feeding+set',
    category: 'Baby & Kids',
    image: '/images/affiliate-demo/baby-feeding.svg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:22:00.000Z',
  },
  {
    id: 'demo-aff-baby-4',
    name: 'Natural Beechwood Montessori Rainbow Stacker',
    shortDescription: 'Water-based non-toxic painted wooden arches encouraging early motor creativity.',
    description: 'Smoothly sanded solid beechwood nesting rainbow toy finished in child-safe matte dyes.',
    price: 2950,
    originalPrice: 3600,
    currency: 'PKR',
    country: 'Pakistan',
    supplierName: 'BabyShop Pakistan',
    trackingUrl: 'https://www.daraz.pk/catalog/?q=wooden+rainbow+stacker',
    category: 'Baby & Kids',
    image: '/images/affiliate-demo/baby-stacker.svg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:23:00.000Z',
  },

  // 7. Health & Wellness (4 items)
  {
    id: 'demo-aff-health-1',
    name: 'Daily Standardized Herbal Immunity Capsules (60ct)',
    shortDescription: 'Plant-cellulose daily herbal capsules supporting natural seasonal defense.',
    description: 'Vegetarian 60-capsule daily botanical defense blend prepared with standardized herbs.',
    price: 1450,
    originalPrice: 1850,
    currency: 'PKR',
    country: 'Pakistan',
    supplierName: 'Karar Partner Dispensary',
    trackingUrl: 'https://www.daraz.pk/catalog/?q=herbal+immunity+capsules',
    category: 'Health & Wellness',
    image: '/src/assets/images/best_herbal_capsules_1798115741295.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:24:00.000Z',
  },
  {
    id: 'demo-aff-health-2',
    name: 'Organic Cold-Milled Moringa Supergreens Powder',
    shortDescription: 'Shade-dried whole Moringa leaf powder rich in natural plant nutrients.',
    description: 'Single-origin organic Moringa oleifera leaf powder packed with clean plant vitamins.',
    price: 24.9,
    originalPrice: 31,
    currency: 'USD',
    country: 'USA',
    supplierName: 'iHerb Global Partner',
    trackingUrl: 'https://www.iherb.com/search?kw=organic+moringa+powder',
    category: 'Health & Wellness',
    image: '/src/assets/images/buy_moringa_powder_1798115780826.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:25:00.000Z',
  },
  {
    id: 'demo-aff-health-3',
    name: 'Saffron & Wild Honey Botanical Vitality Preserve',
    shortDescription: 'Traditional slow-infused saffron and honey paste for everyday energy.',
    description: 'Artisanal Unani wellness preserve combining pure Kashmiri saffron with raw blossom honey.',
    price: 29,
    originalPrice: 36,
    currency: 'GBP',
    country: 'UK',
    supplierName: 'Holland & Barrett Partner',
    trackingUrl: 'https://www.hollandandbarrett.com/search/?query=saffron+honey',
    category: 'Health & Wellness',
    image: '/src/assets/images/super_khamira_saffron_1798115698866.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:26:00.000Z',
  },
  {
    id: 'demo-aff-health-4',
    name: 'Botanical Iron & Herbal Vitality Elixir (250ml)',
    shortDescription: 'Gentle plant-based iron syrup supporting stamina and balanced daily recovery.',
    description: 'Traditional slow-brewed botanical iron tonic formulated for gentle daily energy support.',
    price: 58,
    originalPrice: 74,
    currency: 'AED',
    country: 'UAE',
    supplierName: 'Life Pharmacy UAE',
    trackingUrl: 'https://www.lifepharmacy.com/search?q=herbal+iron+tonic',
    category: 'Health & Wellness',
    image: '/src/assets/images/super_sharbat_faulad_1798115699041.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:27:00.000Z',
  },

  // 8. Automotive (4 items)
  {
    id: 'demo-aff-auto-1',
    name: '150 PSI Cordless Digital Tire Inflator Pump',
    shortDescription: 'USB-C rechargeable compact air compressor with auto-shutoff gauge and LED light.',
    description: 'Portable cordless 150 PSI air compressor for car tires, bikes, and sports gear.',
    price: 44.95,
    originalPrice: 59,
    currency: 'USD',
    country: 'USA',
    supplierName: 'AutoZone US Partner',
    trackingUrl: 'https://www.autozone.com/searchresult?searchText=cordless+tire+inflator',
    category: 'Automotive',
    image: '/images/affiliate-demo/auto-inflator.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:28:00.000Z',
  },
  {
    id: 'demo-aff-auto-2',
    name: '4K Night-Vision Windshield Car Dash Camera',
    shortDescription: 'Wide-angle 140° 4K loop recording with G-sensor parking monitor and GPS.',
    description: 'Low-light HDR 4K dashboard camera featuring wide dynamic range and automatic collision lock.',
    price: 68,
    originalPrice: 88,
    currency: 'GBP',
    country: 'UK',
    supplierName: 'Halfords UK Partner',
    trackingUrl: 'https://www.halfords.com/search?q=4k+dash+cam',
    category: 'Automotive',
    image: '/images/affiliate-demo/auto-dashcam.jpg',
    isDemo: false,
    isFeaturedOnHome: true,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:29:00.000Z',
  },
  {
    id: 'demo-aff-auto-3',
    name: '360° Magnetic Alloy Car Air Vent Phone Mount',
    shortDescription: 'Machined aluminum MagSafe-compatible vent grip engineered for bumpy roads.',
    description: 'High-strength neodymium magnetic dashboard/vent phone mount with anti-slip silicone hook.',
    price: 1950,
    originalPrice: 2500,
    currency: 'PKR',
    country: 'Pakistan',
    supplierName: 'PakWheels Store Partner',
    trackingUrl: 'https://www.pakwheels.com/accessories-spare-parts/search/-/featured?q=magnetic+phone+mount',
    category: 'Automotive',
    image: '/images/affiliate-demo/auto-mount.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:30:00.000Z',
  },
  {
    id: 'demo-aff-auto-4',
    name: '15000Pa Cordless Handheld Car Vacuum Cleaner',
    shortDescription: 'High-suction brushless car vacuum with HEPA filter and crevice nozzle attachments.',
    description: 'Lightweight cordless car interior vacuum cleaner with washable HEPA filter and brush tools.',
    price: 145,
    originalPrice: 185,
    currency: 'AED',
    country: 'UAE',
    supplierName: 'Amazon UAE Auto',
    trackingUrl: 'https://www.amazon.ae/s?k=cordless+car+vacuum+cleaner',
    category: 'Automotive',
    image: '/images/affiliate-demo/auto-vacuum.jpg',
    isDemo: false,
    isFeaturedOnHome: false,
    isActive: true,
    clickCount: 0,
    createdAt: '2026-12-01T09:31:00.000Z',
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
  whatsappNumber: '+92 309 7668510',
  hakeemProfile: {
    name: '',
    qualifications: '',
    registrationNumber: '',
    experience: '',
    specialization: '',
    languages: '',
    bio: '',
    photoUrl: '',
    clinicAddress: '',
    clinicTimings: '',
    contactPhone: '+92 309 7668510',
    showVerifiedBadge: false,
  },
  sections: DEFAULT_HOMEPAGE_SECTIONS,
  customSections: [],
  dealMediaItems: DEFAULT_DEAL_MEDIA_ITEMS,
  affiliateProducts: DEFAULT_AFFILIATE_PRODUCTS,
};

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

export function formatAffiliatePrice(amount: number, currencyCode = 'PKR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const code = String(currencyCode || 'PKR').trim().toUpperCase();
  const matched = AFFILIATE_CURRENCIES.find((c) => c.code === code);
  if (matched) {
    const isWhole = Math.abs(safe - Math.round(safe)) < 0.005;
    const decimals = matched.code === 'PKR' ? (isWhole ? 0 : 2) : matched.decimals;
    const numStr = formatWithSeparators(decimals === 0 ? Math.round(safe) : safe, decimals, '.', ',');
    return `${matched.symbol} ${numStr}`.trim();
  }
  return `${code} ${formatWithSeparators(safe, Number.isInteger(safe) ? 0 : 2, '.', ',')}`.trim();
}

export const HERO_SLIDES = [
  {
    id: 'slide-1',
    titleTop: 'Pure Unani,',
    titleHighlight: 'Herbal Care',
    badgeTop: 'PURE',
    badgeMain: 'HERBS',
    badgeBottom: 'COD',
    primaryCta: 'Shop Now',
    secondaryCta: 'Hakeem se Mashwara',
    image: '/src/assets/images/hero_herbs_clean_1798270209169.jpg',
  },
  {
    id: 'slide-2',
    titleTop: 'Natural Oils,',
    titleHighlight: 'Daily Wellness',
    badgeTop: 'DEAL',
    badgeMain: 'SAVE',
    badgeBottom: 'PACKS',
    primaryCta: 'Shop Now',
    secondaryCta: 'Hakeem se Mashwara',
    image: '/src/assets/images/hero_slide_unani_oils_1795867640787.jpg',
  },
  {
    id: 'slide-3',
    titleTop: 'Traditional Herbs,',
    titleHighlight: 'Modern Care',
    badgeTop: 'FREE',
    badgeMain: 'COD',
    badgeBottom: '2000+',
    primaryCta: 'Shop Now',
    secondaryCta: 'Hakeem se Mashwara',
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
