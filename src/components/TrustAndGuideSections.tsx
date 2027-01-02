import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Calendar,
  Camera,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Leaf,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  ShieldCheck,
  Truck,
  Wallet,
} from 'lucide-react';
import type { StoreLanguage } from '../i18n/translations';
import { formatStorePrice, type HakeemProfileConfig } from '../data/products';
import { buildWhatsAppOrderUrl } from './StoreModals';
import { EASE_PREMIUM } from './MotionPrimitives';
import {
  formatPublicPostDate,
  isBlogPubliclyVisible,
  sanitizeBlogHtml,
} from '../lib/blogSanitize';
import herbHeroImg from '../assets/images/hero_herbs_clean_1798270209169.jpg';
import herbImmunityImg from '../assets/images/hero_slide_immunity_jars_1795867639411.jpg';
import herbOilsImg from '../assets/images/hero_slide_unani_oils_1795867640787.jpg';
import herbRawImg from '../assets/images/cat_pure_raw_herbs_1795874986147.jpg';
import herbHaldiImg from '../assets/images/super_haldi_mortar_1798115698635.jpg';
import herbSaffronImg from '../assets/images/super_khamira_saffron_1798115698866.jpg';
import herbShilajitImg from '../assets/images/best_pure_shilajit_1798115738409.jpg';
import herbBundleImg from '../assets/images/bundle_unani_trio_1798115695489.jpg';

const BLOG_FALLBACK_IMAGES = [
  herbHeroImg,
  herbImmunityImg,
  herbOilsImg,
  herbRawImg,
  herbHaldiImg,
  herbSaffronImg,
  herbShilajitImg,
  herbBundleImg,
];

export function PractitionerDisclaimer({
  lang = 'en',
  compact = false,
  className = '',
}: {
  lang?: StoreLanguage;
  compact?: boolean;
  className?: string;
}) {
  const isUr = lang === 'ur';
  return (
    <div
      role="note"
      className={`rounded-xl border border-[#d6c9a5] dark:border-amber-900/50 bg-[#fdf9ee] dark:bg-[#192116] text-[#4a3f21] dark:text-amber-100/90 ${
        compact ? 'px-3.5 py-2.5 text-[11.5px]' : 'px-4 py-3 text-xs'
      } leading-relaxed flex items-start gap-2.5 ${className}`}
    >
      <ShieldCheck className="w-4 h-4 text-[#054223] dark:text-[#dcb555] shrink-0 mt-0.5" />
      <p>
        {isUr ? (
          <>
            <strong className="font-bold text-[#054223] dark:text-[#dcb555]">اہم نوٹ:</strong>{' '}
            یہ روایتی یونانی اور ہربل مصنوعات عمومی صحت اور معاونت کے لیے ہیں، کسی بیماری کے یقینی یا گارنٹی شدہ علاج کا دعویٰ نہیں کرتیں۔ حمل، رضاعت، کسی دائمی بیماری یا دیگر ادویات کے استعمال کی صورت میں مستند حکیم یا ڈاکٹر سے مشورہ ضرور کریں۔
          </>
        ) : (
          <>
            <strong className="font-bold text-[#054223] dark:text-[#dcb555]">Wellness Notice:</strong>{' '}
            Traditional Unani herbal formulations are intended for general wellness support and do not claim guaranteed cures for any medical condition. Please consult a qualified Hakeem or physician before use, especially if pregnant, nursing, or taking prescription medicines.
          </>
        )}
      </p>
    </div>
  );
}

export function ConcernsQuickStrip({
  lang = 'en',
  onOpenConcern,
}: {
  lang?: StoreLanguage;
  onOpenConcern: (concern: { category?: string; searchQuery?: string }) => void;
}) {
  const isUr = lang === 'ur';
  const concerns = [
    {
      id: 'digestion',
      title: isUr ? 'ہاضمہ اور معدہ' : 'Digestion & Gut',
      sub: isUr ? 'تیزابیت، قبض اور جگر کی صفائی' : 'Acidity, bowel comfort & gut balance',
      category: 'Piles & Gut Care',
      searchQuery: 'digestion',
    },
    {
      id: 'joints',
      title: isUr ? 'جوڑ اور درد' : 'Joints & Mobility',
      sub: isUr ? 'گھٹنوں، کمر اور پٹھوں کی سختی' : 'Knees, back & muscular stiffness',
      category: 'Joint & Pain Relief',
      searchQuery: 'joint',
    },
    {
      id: 'hair',
      title: isUr ? 'بال اور کھوپڑی' : 'Hair & Scalp Care',
      sub: isUr ? 'ہربل آئلز اور جڑوں کی پرورش' : 'Cold-pressed oils & scalp nourishment',
      category: 'Herbal Oils',
      searchQuery: 'hair',
    },
    {
      id: 'skin',
      title: isUr ? 'جلد اور نکھار' : 'Skin & Radiance',
      sub: isUr ? 'قدرتی جڑی بوٹیوں سے صفائی' : 'Gentle herbal skin & seasonal care',
      searchQuery: 'skin',
    },
  ];

  return (
    <section className="bg-[#FAF8F2] dark:bg-[#0d1c14] py-7 border-b border-[#e8e1d1] dark:border-emerald-950">
      <div className="max-w-[980px] mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
          <div>
            <p className="text-[11px] font-bold tracking-wide text-[#9a7820] dark:text-[#dcb555]">
              {isUr ? 'صحت کے مسئلے کے مطابق' : 'Shop by Health Concern'}
            </p>
            <h2 className="font-display font-bold text-lg sm:text-[21px] text-[#054223] dark:text-white text-balance">
              {isUr ? 'اپنی ضرورت کے مطابق نسخہ منتخب کریں' : 'Find Herbal Care by Concern'}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {concerns.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onOpenConcern({ category: c.category, searchQuery: c.searchQuery })}
              className="group text-start p-4 rounded-2xl bg-white dark:bg-[#13241b] border border-[#e5dfd0] dark:border-emerald-900/80 hover:border-[#054223] dark:hover:border-[#dcb555] transition-all cursor-pointer flex flex-col justify-between gap-2 shadow-2xs"
            >
              <div>
                <h3 className="font-display font-bold text-sm text-[#054223] dark:text-white group-hover:text-[#074d1b] dark:group-hover:text-[#dcb555]">
                  {c.title}
                </h3>
                <p className="text-[11.5px] text-gray-600 dark:text-emerald-100/75 mt-1 leading-snug">
                  {c.sub}
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#9a7820] dark:text-[#dcb555] inline-flex items-center gap-1">
                <span>{isUr ? 'مصنوعات دیکھیں' : 'Explore Remedies'}</span>
                <span aria-hidden="true">{isUr ? '←' : '→'}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HakeemProfileSection({
  lang = 'en',
  whatsappNumber = '+92 309 7668510',
  profile,
  photoUrl,
  showVerifiedBadge = false,
  onBookConsult,
  onOpenWhatsApp,
}: {
  lang?: StoreLanguage;
  whatsappNumber?: string;
  profile?: HakeemProfileConfig;
  photoUrl?: string;
  /** Keep false until practitioner credentials are officially verified. */
  showVerifiedBadge?: boolean;
  onBookConsult: () => void;
  onOpenWhatsApp?: () => void;
}) {
  const isUr = lang === 'ur';

  const resolvedPhoto = (profile?.photoUrl || photoUrl || '').trim();
  const resolvedName = (profile?.name || '').trim();
  const resolvedQual = (profile?.qualifications || '').trim();
  const resolvedRegNo = (profile?.registrationNumber || '').trim();
  const resolvedExp = (profile?.experience || '').trim();
  const resolvedSpec = (profile?.specialization || '').trim();
  const resolvedLangs = (profile?.languages || '').trim();
  const resolvedBio = (profile?.bio || '').trim();
  const resolvedAddress = (profile?.clinicAddress || '').trim();
  const resolvedTimings = (profile?.clinicTimings || '').trim();
  const resolvedPhone = (profile?.contactPhone || whatsappNumber || '+92 309 7668510').trim();
  const isVerified = Boolean(profile?.showVerifiedBadge ?? showVerifiedBadge);

  const waUrl = buildWhatsAppOrderUrl(
    isUr
      ? 'السلام علیکم حکیم صاحب! میں قرار مطب سے آن لائن مشاورت لینا چاہتا ہوں۔'
      : 'Assalam-o-Alaikum Hakeem Sahib! I would like to book an online consultation via Karar Matab.',
    resolvedPhone
  );

  const infoChips = [
    {
      label: isUr ? 'تجربہ' : 'Experience',
      value: resolvedExp || (isUr ? '[درج کریں]' : '[Placeholder]'),
    },
    {
      label: isUr ? 'تخصص' : 'Specialization',
      value: resolvedSpec || (isUr ? '[درج کریں]' : '[Placeholder]'),
    },
    {
      label: isUr ? 'زبانیں' : 'Languages',
      value: resolvedLangs || (isUr ? '[درج کریں]' : '[Placeholder]'),
    },
  ];

  return (
    <section
      id="hakeem-profile"
      className="bg-[#FAF8F2] dark:bg-[#0d1c14] py-10 sm:py-12 border-y border-[#e6dfd0] dark:border-emerald-950"
    >
      <div className="max-w-[920px] mx-auto px-4 space-y-4">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.48, ease: EASE_PREMIUM }}
          className="rounded-3xl bg-white dark:bg-[#13241b] border border-[#e3dac4] dark:border-emerald-900 shadow-[0_14px_40px_-18px_rgba(5,66,35,0.18)] overflow-hidden"
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-[#054223] via-[#dcb555] to-[#054223]" />

          <div className="p-5 sm:p-7 md:p-8 grid md:grid-cols-12 gap-6 md:gap-8 items-center">
            {/* Portrait Column */}
            <div className="md:col-span-4 flex flex-col items-center">
              <motion.div
                whileHover={{ y: -3 }}
                transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                className="w-full max-w-[205px] sm:max-w-[225px] md:max-w-full rounded-[24px] p-2 bg-gradient-to-b from-[#faf6ea] to-[#f1ead6] dark:from-[#0f2218] dark:to-[#0a1811] border border-[#dcb555]/75 shadow-sm"
              >
                <div className="aspect-[4/5] w-full rounded-[18px] bg-gradient-to-b from-[#054223] to-[#032a16] overflow-hidden flex items-center justify-center">
                  {resolvedPhoto ? (
                    <img
                      src={resolvedPhoto}
                      alt={resolvedName || (isUr ? 'حکیم صاحب کی تصویر' : 'Hakeem Portrait')}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center px-4 gap-2.5">
                      <div className="w-12 h-12 rounded-full border border-dashed border-[#dcb555]/80 bg-[#dcb555]/12 flex items-center justify-center">
                        <Camera className="w-5 h-5 text-[#e8cf83]" />
                      </div>
                      <p className="text-xs font-bold tracking-wide text-[#f2df9e]">
                        {isUr ? 'حکیم کی تصویر شامل کریں' : 'Add Hakeem Photo'}
                      </p>
                      <p className="text-[10.5px] text-emerald-100/70">
                        {isUr ? '4:5 پورٹریٹ پلیس ہولڈر' : '4:5 portrait placeholder'}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>

            {/* Profile Details Column */}
            <div className="md:col-span-8 flex flex-col gap-4 text-center md:text-start">
              {/* 1. Small Label with Leaf icon */}
              <div className="inline-flex items-center justify-center md:justify-start gap-1.5 text-[11px] font-bold tracking-wider uppercase text-[#8f6d19] dark:text-[#dcb555]">
                <Leaf className="w-3.5 h-3.5 text-[#054223] dark:text-[#dcb555]" />
                <span>{isUr ? 'مطب و مشاورتی پروفائل' : 'Matab Practitioner Profile'}</span>
              </div>

              {/* 2. Name, Qualification & Registration */}
              <div className="space-y-1.5 -mt-1.5">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <h2 className="font-display font-extrabold text-2xl sm:text-[26px] leading-tight text-[#054223] dark:text-white">
                    {resolvedName || (isUr ? '[حکیم صاحب کا نام]' : '[Practitioner Name Placeholder]')}
                  </h2>
                  {isVerified && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#e9f6ee] dark:bg-emerald-950 border border-[#dcb555]/70 text-[10.5px] font-bold text-[#054223] dark:text-[#f2df9e]">
                      <BadgeCheck className="w-3.5 h-3.5 text-[#b58c27] dark:text-[#dcb555]" />
                      <span>{isUr ? 'تصدیق شدہ' : 'Verified'}</span>
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm font-medium text-gray-700 dark:text-emerald-100/85 leading-snug">
                  {resolvedQual || (isUr ? '[ڈگری / سند یہاں شامل کریں]' : '[Qualification Placeholder]')}{' '}
                  <span className="text-[#c59b38] mx-1">·</span>{' '}
                  <span className="text-gray-600 dark:text-emerald-200/80">
                    {isUr ? 'رجسٹریشن نمبر: ' : 'Reg. No: '}
                    <strong className="font-semibold text-[#054223] dark:text-[#f2df9e]">
                      {resolvedRegNo || (isUr ? '[درج کریں]' : '[Placeholder]')}
                    </strong>
                  </span>
                </p>
              </div>

              {/* 3. Three Info Chips */}
              <div className="grid grid-cols-3 gap-2.5">
                {infoChips.map((chip) => (
                  <div
                    key={chip.label}
                    className="rounded-xl bg-[#FAF8F2] dark:bg-[#0e1b14] border border-[#e6dec9] dark:border-emerald-900/80 px-2.5 py-2.5 flex flex-col items-center md:items-start min-w-0 hover:border-[#dcb555]/80 transition-colors"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wide text-[#8f6d19] dark:text-[#dcb555] truncate max-w-full">
                      {chip.label}
                    </span>
                    <span className="text-[11.5px] font-semibold text-[#054223] dark:text-white mt-0.5 truncate max-w-full">
                      {chip.value}
                    </span>
                  </div>
                ))}
              </div>

              {/* 4. Two-Line Bio */}
              <p className="text-xs sm:text-[13.5px] text-gray-600 dark:text-gray-300 leading-relaxed line-clamp-2 max-w-[540px] mx-auto md:mx-0">
                {resolvedBio ||
                  (isUr
                    ? '[مختصر تعارف یہاں شامل کریں — مطب کا طریقہ کار اور مشاورت کی تفصیل دو سطروں میں۔]'
                    : '[Two-line bio placeholder — share your verified Unani practice focus and patient consultation approach via Admin Settings.]')}
              </p>

              {/* 5. Buttons: Gold WhatsApp Consultation & Outlined Book Appointment */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-0.5">
                <motion.a
                  whileHover={{ y: -1, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (onOpenWhatsApp) {
                      e.preventDefault();
                      onOpenWhatsApp();
                    }
                  }}
                  className="btn-sheen px-5 py-2.5 rounded-xl bg-[#dcb555] hover:bg-[#c59b38] text-[#142611] text-xs sm:text-[13px] font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{isUr ? 'واٹس ایپ مشاورت' : 'WhatsApp Consultation'}</span>
                </motion.a>
                <motion.button
                  whileHover={{ y: -1, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={onBookConsult}
                  className="px-5 py-2.5 rounded-xl bg-white dark:bg-transparent hover:bg-[#eef6f0] dark:hover:bg-emerald-950 border border-[#054223] dark:border-[#dcb555]/75 text-[#054223] dark:text-white text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Calendar className="w-4 h-4 text-[#054223] dark:text-[#dcb555] shrink-0" />
                  <span>{isUr ? 'اپائنٹمنٹ بُک کریں' : 'Book Appointment'}</span>
                </motion.button>
              </div>

              {/* 6. Divider */}
              <div className="w-full h-px bg-[#e7dec6] dark:bg-emerald-900/80" />

              {/* 7. Address, Timings & Contact */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-5 gap-y-2 text-[11.5px] text-gray-700 dark:text-emerald-100/85">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#b58c27] dark:text-[#dcb555] shrink-0" />
                  <span>{resolvedAddress || (isUr ? '[مطب کا پتہ — شہر، پاکستان]' : '[Clinic Address — City, Pakistan]')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#b58c27] dark:text-[#dcb555] shrink-0" />
                  <span>{resolvedTimings || (isUr ? '[اوقاتِ مطب درج کریں]' : '[Clinic Timings Placeholder]')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#054223] dark:text-[#f2df9e] tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#b58c27] dark:text-[#dcb555] shrink-0" />
                  <span>{resolvedPhone}</span>
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        <PractitionerDisclaimer lang={lang} compact />
      </div>
    </section>
  );
}

export function HowOrderingWorksSection({
  lang = 'en',
  freeDeliveryThreshold = 2000,
  standardShippingFee = 200,
  currency = 'PKR',
}: {
  lang?: StoreLanguage;
  freeDeliveryThreshold?: number;
  standardShippingFee?: number;
  currency?: 'PKR' | 'USD' | 'AED';
}) {
  const isUr = lang === 'ur';
  const steps = [
    {
      num: '01',
      icon: Package,
      title: isUr ? 'مصنوعات منتخب کریں' : 'Choose Your Remedy',
      desc: isUr
        ? 'زمرے، پیک سائز، اجزاء اور احتیاطی ہدایات دیکھ کر کارٹ میں شامل کریں۔'
        : 'Review pack size, ingredients, usage notes, and precautions before adding to your cart.',
    },
    {
      num: '02',
      icon: ClipboardCheck,
      title: isUr ? 'آسان چیک آؤٹ یا واٹس ایپ' : 'Checkout or WhatsApp',
      desc: isUr
        ? 'صرف نام، فون نمبر، شہر اور مکمل پتہ درج کریں — یا ایک کلک پر واٹس ایپ آرڈر کریں۔'
        : 'Enter just your name, phone, city, and address — or send your cart directly on WhatsApp.',
    },
    {
      num: '03',
      icon: Wallet,
      title: isUr ? 'ادائیگی کا طریقہ' : 'Pay Clearly Your Way',
      desc: isUr
        ? 'کیش آن ڈیلیوری (COD) دستیاب ہے۔ JazzCash اور Easypaisa دستی (Manual) تصدیق کے ساتھ ہیں۔'
        : 'Cash on Delivery (COD) nationwide. JazzCash & Easypaisa are handled as manual payment verification.',
    },
    {
      num: '04',
      icon: Truck,
      title: isUr ? 'محفوظ ڈیلیوری' : 'Delivered Across Pakistan',
      desc: isUr
        ? `${formatStorePrice(freeDeliveryThreshold, currency)} سے زائد آرڈر پر مفت ڈیلیوری، ورنہ ${formatStorePrice(standardShippingFee, currency)} چارجز۔`
        : `Free delivery over ${formatStorePrice(freeDeliveryThreshold, currency)}; otherwise ${formatStorePrice(standardShippingFee, currency)} shown clearly before placing your order.`,
    },
  ];

  return (
    <section
      id="how-ordering-works"
      className="bg-white dark:bg-[#0e1b14] py-9 border-b border-[#e8e1d1] dark:border-emerald-950"
    >
      <div className="max-w-[980px] mx-auto px-4">
        <div className="text-center max-w-xl mx-auto mb-6">
          <p className="text-[11px] font-bold tracking-wide text-[#9a7820] dark:text-[#dcb555]">
            {isUr ? 'آسان آرڈرنگ کا طریقہ' : 'Simple & Transparent'}
          </p>
          <h2 className="font-display font-bold text-xl sm:text-[23px] text-[#054223] dark:text-white mt-0.5 text-balance">
            {isUr ? 'آرڈر کیسے کریں؟' : 'How Ordering Works'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="p-4 sm:p-5 rounded-2xl bg-[#FAF8F2] dark:bg-[#13241b] border border-[#e7e0d0] dark:border-emerald-900/70 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="w-9 h-9 rounded-xl bg-[#054223] text-[#dcb555] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="font-display font-extrabold text-sm text-[#9a7820] dark:text-[#dcb555] tabular-nums">
                    {step.num}
                  </span>
                </div>
                <h3 className="font-display font-bold text-sm text-gray-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function HomeFaqSection({
  lang = 'en',
  freeDeliveryThreshold = 2000,
  standardShippingFee = 200,
  currency = 'PKR',
  onViewFullFaq,
}: {
  lang?: StoreLanguage;
  freeDeliveryThreshold?: number;
  standardShippingFee?: number;
  currency?: 'PKR' | 'USD' | 'AED';
  onViewFullFaq: () => void;
}) {
  const isUr = lang === 'ur';
  const [openIdx, setOpenIdx] = useState<number>(0);

  const items = isUr
    ? [
        {
          q: 'ڈیلیوری چارجز کتنے ہیں اور پارسل کتنے دن میں ملتا ہے؟',
          a: `${formatStorePrice(freeDeliveryThreshold, currency)} یا اس سے زیادہ کے آرڈر پر پاکستان بھر میں مفت ڈیلیوری ہے۔ اس سے کم آرڈر پر ${formatStorePrice(standardShippingFee, currency)} فلیٹ چارجز آرڈر کنفرم کرنے سے پہلے دکھائے جاتے ہیں۔ عام طور پر 2 سے 4 ورکنگ ڈیز لگتے ہیں۔`,
        },
        {
          q: 'کون کون سے ادائیگی کے طریقے دستیاب ہیں؟',
          a: 'کیش آن ڈیلیوری (COD) تمام شہروں کے لیے دستیاب ہے۔ JazzCash اور Easypaisa اس وقت دستی (Manual) پیمنٹ کے طور پر کام کرتے ہیں — جب تک لائیو پیمنٹ گیٹ وے منسلک نہ ہو، رقم کی تصدیق ہماری ٹیم کرتی ہے۔',
        },
        {
          q: 'کیا میں آرڈر سے پہلے حکیم سے مشورہ لے سکتا ہوں؟',
          a: 'جی ہاں! آپ "حکیم سے مشورہ" فارم بھر سکتے ہیں یا واٹس ایپ بٹن پر رابطہ کر کے اپنی صحت کے حوالے سے رہنمائی لے سکتے ہیں۔',
        },
        {
          q: 'اگر پارسل خراب یا ٹوٹا ہوا پہنچے تو واپسی کی پالیسی کیا ہے؟',
          a: 'اگر سیل خراب، لیک یا غلط آئٹم موصول ہو تو ڈیلیوری کے 7 دن کے اندر تصویر واٹس ایپ پر بھیجیں۔ مکمل تفصیل ہمارے Return & Refund صفحہ پر موجود ہے۔',
        },
      ]
    : [
        {
          q: 'How much are delivery charges and how long does shipping take?',
          a: `Orders of ${formatStorePrice(freeDeliveryThreshold, currency)} or more qualify for Free Delivery across Pakistan. Below that threshold, a flat ${formatStorePrice(standardShippingFee, currency)} delivery fee is shown clearly before you place your order. Standard courier delivery takes approximately 2–4 working days.`,
        },
        {
          q: 'How do Cash on Delivery, JazzCash, and Easypaisa work?',
          a: 'Cash on Delivery (COD) is available nationwide. JazzCash, Easypaisa, and Bank Transfer are currently handled as manual payments pending team verification (no automated payment gateway is connected unless configured by the store owner).',
        },
        {
          q: 'Are Karar Matab remedies guaranteed cures?',
          a: 'No. Traditional Unani herbal formulations are prepared for general wellness support and are not a substitute for professional medical diagnosis or emergency care. Please consult a qualified Hakeem or physician.',
        },
        {
          q: 'What is the return and refund policy?',
          a: 'Unopened, sealed items damaged, leaked, or mismatched in transit can be requested for replacement or refund within 7 days of delivery by sharing a photo with our WhatsApp support desk.',
        },
      ];

  return (
    <section id="home-faq" className="bg-[#FAF8F2] dark:bg-[#0d1c14] py-9 border-b border-[#e8e1d1] dark:border-emerald-950">
      <div className="max-w-[820px] mx-auto px-4 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold tracking-wide text-[#9a7820] dark:text-[#dcb555]">
              {isUr ? 'عام سوالات' : 'Common Questions'}
            </p>
            <h2 className="font-display font-bold text-xl sm:text-[23px] text-[#054223] dark:text-white text-balance">
              {isUr ? 'اکثر پوچھے گئے سوالات (FAQ)' : 'Frequently Asked Questions'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onViewFullFaq}
            className="text-xs font-bold text-[#054223] dark:text-[#dcb555] hover:underline cursor-pointer self-start sm:self-auto"
          >
            {isUr ? 'مکمل پالیسیاں دیکھیں ←' : 'View Full Policies & FAQ →'}
          </button>
        </div>

        <div className="space-y-2.5">
          {items.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl bg-white dark:bg-[#13241b] border border-[#e5dfd0] dark:border-emerald-900/70 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-4 sm:px-5 py-3.5 text-start flex items-center justify-between gap-3 cursor-pointer hover:bg-[#faf8f2] dark:hover:bg-emerald-950/30 transition-colors"
                >
                  <span className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#054223] dark:text-[#dcb555] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 sm:px-5 pb-4 text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed border-t border-[#f0eadc] dark:border-emerald-900/50 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export interface HomeArticlePreview {
  id: string;
  title: string;
  slug?: string;
  author?: string;
  readTime: string;
  category: string;
  summary: string;
  excerpt?: string;
  content?: string[];
  contentHtml?: string;
  image?: string;
  coverImage?: string;
  status?: 'draft' | 'published' | 'scheduled';
  scheduledAt?: string;
  tags?: string;
  metaTitle?: string;
  metaDescription?: string;
  showInRelated?: boolean;
  isFeatured?: boolean;
  createdAt?: string;
}

export function HomeArticlesSection({
  lang = 'en',
  articles,
  onViewAllArticles,
  onSelectArticle,
  standalonePage = false,
}: {
  lang?: StoreLanguage;
  articles: HomeArticlePreview[];
  onViewAllArticles?: () => void;
  onSelectArticle?: (articleId: string) => void;
  standalonePage?: boolean;
}) {
  const isUr = lang === 'ur';
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [cornerOffset, setCornerOffset] = useState<number>(0);
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);

  const enrichedArticles = useMemo(() => {
    const publicOnly = (articles || []).filter((a) => isBlogPubliclyVisible(a));
    const sorted = [...publicOnly].sort((a, b) => {
      const featDiff = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
      if (featDiff !== 0) return featDiff;
      const aTime = Date.parse(a.scheduledAt || a.createdAt || '') || 0;
      const bTime = Date.parse(b.scheduledAt || b.createdAt || '') || 0;
      return bTime - aTime;
    });
    return sorted.map((a, idx) => ({
      ...a,
      resolvedSummary: a.excerpt || a.summary || '',
      resolvedDate: formatPublicPostDate(a.scheduledAt || a.createdAt),
      resolvedImage:
        (a.coverImage && a.coverImage.trim()) ||
        (a.image && a.image.trim()) ||
        BLOG_FALLBACK_IMAGES[idx % BLOG_FALLBACK_IMAGES.length],
    }));
  }, [articles]);

  const categories = useMemo(() => {
    const uniq = Array.from(
      new Set(
        enrichedArticles
          .map((a) => (a.category || '').trim())
          .filter(Boolean)
      )
    );
    return ['All', ...uniq];
  }, [enrichedArticles]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: enrichedArticles.length };
    for (const a of enrichedArticles) {
      const cat = (a.category || '').trim();
      if (cat) counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [enrichedArticles]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return enrichedArticles;
    return enrichedArticles.filter((a) => a.category === selectedCategory);
  }, [enrichedArticles, selectedCategory]);

  const featured = enrichedArticles[0];
  const latestFour = enrichedArticles.slice(1, 5);
  const cornerPool = enrichedArticles.length >= 4 ? enrichedArticles : enrichedArticles;
  const maxCornerOffset = Math.max(0, cornerPool.length - 3);
  const visibleCorner = cornerPool.slice(cornerOffset, cornerOffset + 3);

  const gridPageSize = 6;
  const totalPages = useMemo(() => {
    if (selectedCategory === 'All') {
      const rest = Math.max(0, filtered.length - 5);
      return rest > 0 ? 1 + Math.ceil(rest / gridPageSize) : 1;
    }
    return Math.max(1, Math.ceil(filtered.length / gridPageSize));
  }, [filtered.length, selectedCategory]);

  const safePage = Math.min(currentPage, totalPages);

  const gridItems = useMemo(() => {
    if (selectedCategory === 'All') {
      if (safePage === 1) return [];
      const start = 5 + (safePage - 2) * gridPageSize;
      return filtered.slice(start, start + gridPageSize);
    }
    const start = (safePage - 1) * gridPageSize;
    return filtered.slice(start, start + gridPageSize);
  }, [filtered, selectedCategory, safePage]);

  const activeArticle = useMemo(
    () =>
      activeArticleId
        ? enrichedArticles.find((a) => a.id === activeArticleId) || null
        : null,
    [activeArticleId, enrichedArticles]
  );

  if (enrichedArticles.length === 0) return null;

  const openArticle = (articleId: string) => {
    if (standalonePage || !onSelectArticle) {
      setActiveArticleId(articleId);
      document.getElementById('wellness-articles')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      onSelectArticle(articleId);
    }
  };

  return (
    <section
      id="wellness-articles"
      className="bg-[#F1E5DA] dark:bg-[#0b1610] py-8 sm:py-12 px-3 sm:px-6 border-b border-[#e5d8ca] dark:border-emerald-950"
    >
      <div className="max-w-[1140px] mx-auto bg-white dark:bg-[#13241b] rounded-[28px] sm:rounded-[36px] shadow-[0_22px_60px_-28px_rgba(5,66,35,0.16)] px-5 sm:px-9 lg:px-12 py-6 sm:py-9 space-y-7 sm:space-y-9">
        {/* Top Editorial Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-[#054223] text-[#dcb555] flex items-center justify-center shrink-0">
              <Leaf className="w-4 h-4" />
            </span>
            <div>
              <p className="text-[11px] font-bold tracking-wider uppercase text-[#8f6d19] dark:text-[#dcb555]">
                {isUr ? 'قرار مطب بلاگ' : 'Karar Matab Journal'}
              </p>
              <h2 className="font-display font-extrabold text-lg sm:text-[22px] text-[#1A1A1A] dark:text-white leading-tight">
                {isUr ? 'صحت اور یونانی مضامین' : 'Wellness Articles & Guides'}
              </h2>
            </div>
          </div>

          {onViewAllArticles && !standalonePage && (
            <button
              type="button"
              onClick={onViewAllArticles}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#054223] hover:bg-[#074d1b] text-white text-[11px] font-bold tracking-wide uppercase transition-colors cursor-pointer"
            >
              <span>{isUr ? 'تمام مضامین' : 'All Articles'}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        {categories.length > 1 && (
          <div className="-mx-1 px-1 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-2 min-w-max pb-1" role="tablist" aria-label="Blog categories">
              {categories.map((cat) => {
                const isActive = !activeArticle && selectedCategory === cat;
                const label = cat === 'All' ? (isUr ? 'سب' : 'All') : cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setCurrentPage(1);
                      setActiveArticleId(null);
                    }}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#054223] text-white shadow-xs'
                        : 'bg-[#F6F2EC] dark:bg-[#0e1b14] text-[#2F2B28] dark:text-emerald-100 hover:bg-[#ece4da] dark:hover:bg-emerald-950'
                    }`}
                  >
                    <span>{label}</span>
                    <span
                      className={`text-[10.5px] px-1.5 py-0.5 rounded-full tabular-nums ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-white dark:bg-[#162a1f] text-[#6d665f] dark:text-[#dcb555]'
                      }`}
                    >
                      {categoryCounts[cat] || 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Inline Article Reader */}
        {activeArticle ? (
          <article className="space-y-6">
            <button
              type="button"
              onClick={() => setActiveArticleId(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#054223] dark:text-[#dcb555] hover:underline cursor-pointer"
            >
              <ArrowLeft className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
              <span>{isUr ? 'واپس مضامین پر جائیں' : 'Back to Articles'}</span>
            </button>

            <div className="max-w-3xl space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7F1E8] dark:bg-emerald-950 text-[11px] font-semibold text-[#1A1A1A] dark:text-emerald-100">
                <span className="w-2 h-2 rounded-full bg-[#c59b38]" />
                <span>{activeArticle.category}</span>
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1A1A1A] dark:text-white leading-tight">
                {activeArticle.title}
              </h3>
              <p className="text-xs text-[#7D766F] dark:text-emerald-200/70 flex flex-wrap items-center gap-2">
                {activeArticle.author && <span className="font-semibold text-[#054223] dark:text-[#dcb555]">{activeArticle.author}</span>}
                {activeArticle.author && <span aria-hidden="true">•</span>}
                {activeArticle.resolvedDate && <span>{activeArticle.resolvedDate}</span>}
                {activeArticle.resolvedDate && <span aria-hidden="true">•</span>}
                <span>{activeArticle.readTime}</span>
              </p>
            </div>

            <div className="rounded-[22px] overflow-hidden aspect-[16/9] max-h-[440px] w-full bg-[#F5EFEA]">
              <img
                src={activeArticle.resolvedImage}
                alt={activeArticle.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="max-w-[760px] space-y-4 text-sm sm:text-[15.5px] leading-[1.8] text-[#2F2B28] dark:text-gray-200">
              <p className="font-medium text-[#054223] dark:text-[#f2df9e]">
                {activeArticle.resolvedSummary}
              </p>
              {activeArticle.contentHtml && activeArticle.contentHtml.trim() ? (
                <div
                  className="blog-rich-content space-y-4 [&_h1]:text-2xl [&_h1]:font-extrabold [&_h1]:text-[#054223] dark:[&_h1]:text-[#f2df9e] [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-[#054223] dark:[&_h2]:text-[#f2df9e] [&_h3]:text-lg [&_h3]:font-bold [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:list-decimal [&_ol]:ps-6 [&_a]:text-[#054223] dark:[&_a]:text-[#dcb555] [&_a]:underline [&_img]:rounded-xl [&_img]:max-w-full [&_blockquote]:border-s-4 [&_blockquote]:border-[#dcb555] [&_blockquote]:ps-4 [&_blockquote]:italic [&_blockquote]:bg-[#FAF7F2] dark:[&_blockquote]:bg-[#0e1b14] [&_blockquote]:py-3 [&_blockquote]:rounded-e-xl [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-gray-200 [&_th]:p-2 [&_th]:bg-[#FAF7F2] dark:[&_th]:bg-[#0e1b14] [&_td]:border [&_td]:border-gray-200 [&_td]:p-2"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeBlogHtml(activeArticle.contentHtml),
                  }}
                />
              ) : (
                (activeArticle.content || []).map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))
              )}

              {activeArticle.tags && activeArticle.tags.trim() && (
                <div className="pt-4 flex flex-wrap items-center gap-2 border-t border-[#ECE6DF] dark:border-emerald-900/70">
                  {activeArticle.tags
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .slice(0, 8)
                    .map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-full bg-[#F6F2EC] dark:bg-[#0e1b14] text-[11px] font-semibold text-[#5C5650] dark:text-emerald-200"
                      >
                        #{tag}
                      </span>
                    ))}
                </div>
              )}
            </div>

            {enrichedArticles.filter((a) => a.id !== activeArticle.id && a.showInRelated !== false).length > 0 && (
              <div className="pt-6 border-t border-[#ECE6DF] dark:border-emerald-900/70 space-y-4">
                <h4 className="font-display font-bold text-base text-[#1A1A1A] dark:text-white">
                  {isUr ? 'متعلقہ مضامین' : 'Related Posts'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {enrichedArticles
                    .filter((a) => a.id !== activeArticle.id && a.showInRelated !== false)
                    .slice(0, 3)
                    .map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => openArticle(rel.id)}
                        className="group text-start rounded-2xl bg-[#FAF7F4] dark:bg-[#0e1b14] border border-[#ECE6DF] dark:border-emerald-900/70 p-3 flex items-start gap-3 hover:border-[#dcb555] transition-colors cursor-pointer"
                      >
                        <img
                          src={rel.resolvedImage}
                          alt={rel.title}
                          loading="lazy"
                          className="w-16 h-16 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1A1A1A] dark:text-white line-clamp-2 group-hover:text-[#054223] dark:group-hover:text-[#dcb555]">
                            {rel.title}
                          </p>
                          <p className="text-[11px] text-[#7D766F] mt-1">{rel.readTime}</p>
                        </div>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </article>
        ) : (
          <>
            {/* HERO 65/35 SPLIT (All + Page 1) */}
            {selectedCategory === 'All' && safePage === 1 ? (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
                  {/* Left: Large Featured Post (~65%) */}
                  {featured && (
                    <div className="lg:col-span-8">
                      <button
                        type="button"
                        onClick={() => openArticle(featured.id)}
                        className="group relative block w-full h-[340px] sm:h-[400px] lg:h-[430px] rounded-[20px] overflow-hidden text-start bg-[#042414] cursor-pointer shadow-xs"
                      >
                        <img
                          src={featured.resolvedImage}
                          alt={featured.title}
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-x-0 bottom-0 pt-24 pb-6 px-5 sm:px-7 bg-gradient-to-t from-[#032614]/90 via-[#054223]/55 to-transparent">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF7F2]/95 text-[11px] font-semibold text-[#1A1A1A] mb-3 shadow-2xs">
                            <span className="w-2 h-2 rounded-full bg-[#c59b38]" />
                            <span>{featured.category}</span>
                          </span>
                          <h3 className="text-xl sm:text-[26px] font-bold leading-[1.22] tracking-[-0.02em] text-white max-w-[580px] line-clamp-2">
                            {featured.title}
                          </h3>
                          <p className="mt-2 text-[12px] text-white/85 flex items-center gap-2">
                            <span>{featured.resolvedDate || featured.category}</span>
                            <span aria-hidden="true">•</span>
                            <span>{featured.readTime}</span>
                          </p>
                        </div>
                      </button>
                    </div>
                  )}

                  {/* Right: Latest Articles (~35%) */}
                  <aside className="lg:col-span-4 space-y-4">
                    <h3 className="font-display font-bold text-[19px] sm:text-[21px] text-[#1A1A1A] dark:text-white tracking-[-0.02em]">
                      {isUr ? 'تازہ ترین مضامین' : 'Latest post'}
                    </h3>
                    <div className="space-y-4">
                      {latestFour.length > 0 ? (
                        latestFour.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => openArticle(item.id)}
                            className="group w-full flex items-start gap-3.5 text-start rounded-2xl p-1 -m-1 hover:bg-[#FAF7F2] dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                          >
                            <div className="w-[68px] h-[68px] shrink-0 rounded-[14px] overflow-hidden bg-[#F2ECE4]">
                              <img
                                src={item.resolvedImage}
                                alt={item.title}
                                loading="lazy"
                                className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                              />
                            </div>
                            <div className="min-w-0 pt-0.5 space-y-1">
                              <h4 className="text-[13.5px] font-semibold leading-[1.35] text-[#1A1A1A] dark:text-white group-hover:text-[#054223] dark:group-hover:text-[#dcb555] transition-colors line-clamp-2">
                                {item.title}
                              </h4>
                              <p className="text-[11px] text-[#837C75] dark:text-emerald-200/70 flex items-center gap-1.5">
                                <span className="truncate">{item.resolvedDate || item.category}</span>
                                <span aria-hidden="true">•</span>
                                <span className="shrink-0">{item.readTime}</span>
                              </p>
                            </div>
                          </button>
                        ))
                      ) : (
                        <p className="text-xs text-[#7D766F] dark:text-emerald-200/70 py-4 leading-relaxed">
                          {isUr
                            ? 'مزید مضامین شامل کرنے کے لیے ایڈمن پینل → Blogs استعمال کریں۔'
                            : 'Add more articles in Admin → Blogs to fill this Latest Posts feed.'}
                        </p>
                      )}
                    </div>
                  </aside>
                </div>

                {/* Thin Divider */}
                <div className="h-px bg-[#ECE6DF] dark:bg-emerald-900/70" />

                {/* 3-CARD SLIDER (Hakeem's Corner) */}
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="font-display font-bold text-[19px] sm:text-[21px] text-[#1A1A1A] dark:text-white tracking-[-0.02em]">
                      {isUr ? 'حکیم کارنر' : "Hakeem's corner"}
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Previous articles"
                        disabled={cornerOffset === 0}
                        onClick={() => setCornerOffset((v) => Math.max(0, v - 1))}
                        className="w-9 h-9 rounded-full border border-[#DFD8D0] dark:border-emerald-800 flex items-center justify-center text-[#1A1A1A] dark:text-white hover:border-[#054223] hover:text-[#054223] dark:hover:border-[#dcb555] dark:hover:text-[#dcb555] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <ArrowLeft className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
                      </button>
                      <button
                        type="button"
                        aria-label="Next articles"
                        disabled={cornerOffset >= maxCornerOffset}
                        onClick={() => setCornerOffset((v) => Math.min(maxCornerOffset, v + 1))}
                        className="w-9 h-9 rounded-full border border-[#DFD8D0] dark:border-emerald-800 flex items-center justify-center text-[#1A1A1A] dark:text-white hover:border-[#054223] hover:text-[#054223] dark:hover:border-[#dcb555] dark:hover:text-[#dcb555] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {visibleCorner.map((article) => (
                      <motion.article
                        key={article.id}
                        whileHover={{ y: -4 }}
                        transition={{ duration: 0.24, ease: EASE_PREMIUM }}
                        onClick={() => openArticle(article.id)}
                        className="group rounded-[20px] bg-[#FAF7F4] dark:bg-[#0e1b14] border border-[#F0EAE4] dark:border-emerald-900/70 hover:border-[#dcb555] p-3.5 sm:p-4 flex flex-col h-full cursor-pointer shadow-2xs hover:shadow-[0_14px_30px_-20px_rgba(5,66,35,0.2)] transition-all"
                      >
                        <div className="w-full aspect-[16/10] rounded-[14px] overflow-hidden bg-[#EDE6DE] mb-4">
                          <img
                            src={article.resolvedImage}
                            alt={article.title}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                          />
                        </div>
                        <div className="flex flex-col flex-1 px-1 pb-1">
                          <span className="self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#162a1f] text-[10.5px] font-semibold text-[#3C3732] dark:text-emerald-100 mb-3 border border-[#EFE9E2] dark:border-emerald-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#c59b38]" />
                            <span>{article.category}</span>
                          </span>
                          <h4 className="text-[15.5px] font-bold leading-[1.3] text-[#1A1A1A] dark:text-white group-hover:text-[#054223] dark:group-hover:text-[#dcb555] transition-colors line-clamp-2">
                            {article.title}
                          </h4>
                          <p className="text-[12.5px] leading-[1.55] text-[#6E6862] dark:text-gray-300 mt-2 line-clamp-3 flex-1">
                            {article.resolvedSummary}
                          </p>
                          <div className="pt-4 mt-auto text-[11px] text-[#8D8780] dark:text-emerald-200/70 flex items-center gap-1.5">
                            <span>{article.resolvedDate || article.category}</span>
                            <span aria-hidden="true">•</span>
                            <span>{article.readTime}</span>
                          </div>
                        </div>
                      </motion.article>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              /* FILTERED 3-COLUMN GRID */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {gridItems.length === 0 ? (
                  <div className="col-span-full rounded-2xl bg-[#FAF7F4] dark:bg-[#0e1b14] border border-[#ECE6DF] dark:border-emerald-900 py-10 px-6 text-center space-y-2">
                    <BookOpen className="w-6 h-6 text-[#054223] dark:text-[#dcb555] mx-auto" />
                    <p className="text-sm font-bold text-[#1A1A1A] dark:text-white">
                      {isUr ? 'اس کیٹیگری میں کوئی مضمون نہیں ملا' : 'No articles found in this category yet'}
                    </p>
                  </div>
                ) : (
                  gridItems.map((article) => (
                    <motion.article
                      key={article.id}
                      whileHover={{ y: -4 }}
                      transition={{ duration: 0.24, ease: EASE_PREMIUM }}
                      onClick={() => openArticle(article.id)}
                      className="group rounded-[20px] bg-[#FAF7F4] dark:bg-[#0e1b14] border border-[#F0EAE4] dark:border-emerald-900/70 hover:border-[#dcb555] p-3.5 sm:p-4 flex flex-col h-full cursor-pointer"
                    >
                      <div className="w-full aspect-[16/10] rounded-[14px] overflow-hidden bg-[#EDE6DE] mb-4">
                        <img
                          src={article.resolvedImage}
                          alt={article.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      </div>
                      <span className="self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#162a1f] text-[10.5px] font-semibold text-[#3C3732] dark:text-emerald-100 mb-3 border border-[#EFE9E2] dark:border-emerald-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#c59b38]" />
                        <span>{article.category}</span>
                      </span>
                      <h4 className="text-[15.5px] font-bold leading-[1.3] text-[#1A1A1A] dark:text-white group-hover:text-[#054223] dark:group-hover:text-[#dcb555] transition-colors line-clamp-2">
                        {article.title}
                      </h4>
                      <p className="text-[12.5px] leading-[1.55] text-[#6E6862] dark:text-gray-300 mt-2 line-clamp-3 flex-1">
                        {article.resolvedSummary}
                      </p>
                      <div className="pt-4 mt-auto text-[11px] text-[#8D8780] dark:text-emerald-200/70 flex items-center gap-1.5">
                        <span>{article.resolvedDate || article.category}</span>
                        <span aria-hidden="true">•</span>
                        <span>{article.readTime}</span>
                      </div>
                    </motion.article>
                  ))
                )}
              </div>
            )}

            {/* Thin Divider & Pagination */}
            <div className="h-px bg-[#ECE6DF] dark:bg-emerald-900/70" />
            <nav aria-label="Blog pagination" className="flex items-center justify-between gap-4">
              <button
                type="button"
                aria-label="Previous page"
                disabled={safePage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#1A1A1A] dark:text-white hover:bg-[#F6F2EC] dark:hover:bg-emerald-950 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ArrowLeft className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
              </button>

              <div className="flex items-center gap-2 sm:gap-3">
                {Array.from({ length: totalPages }, (_, idx) => {
                  const num = idx + 1;
                  const active = safePage === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setCurrentPage(num)}
                      className={`w-8 h-8 rounded-full text-[12px] font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#054223] text-white shadow-2xs'
                          : 'text-[#5C5650] dark:text-emerald-200/80 hover:bg-[#F6F2EC] dark:hover:bg-emerald-950'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Next page"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#1A1A1A] dark:text-white hover:bg-[#F6F2EC] dark:hover:bg-emerald-950 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
              </button>
            </nav>
          </>
        )}
      </div>
    </section>
  );
}
