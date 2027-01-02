import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  BadgeCheck,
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
