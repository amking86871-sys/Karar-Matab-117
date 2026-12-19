import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronRight,
  Search,
  Wifi,
  X,
} from 'lucide-react';
import {
  BANK_CATEGORY_LABELS,
  BankCategory,
  PAKISTAN_BANKS,
  PakistanBank,
} from '../data/pakistanBanks';
import { EASE_PREMIUM, MaskedTextReveal } from './MotionPrimitives';

interface BankSelectionPageProps {
  selectedBankId?: string | null;
  onSelectBank: (bank: PakistanBank) => void;
  onBack: () => void;
}

const FILTER_TABS: ('all' | BankCategory)[] = [
  'all',
  'commercial',
  'islamic',
  'microfinance',
  'digital',
  'international',
  'specialized',
];

export const BankSelectionPage: React.FC<BankSelectionPageProps> = ({
  selectedBankId,
  onSelectBank,
  onBack,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | BankCategory>('all');

  const filteredBanks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PAKISTAN_BANKS.filter((bank) => {
      const matchesCat = category === 'all' || bank.category === category;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        bank.name.toLowerCase().includes(q) ||
        bank.shortCode.toLowerCase().includes(q) ||
        bank.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_PREMIUM }}
      className="space-y-5 pt-1"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-emerald-100 dark:border-emerald-900">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#e6f3ea] hover:bg-[#054223] hover:text-white border border-[#96c9a5] text-[#054223] text-xs font-bold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Cards</span>
          </button>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#16a34a] dark:text-[#facc15]">
              Step 2 of 3 · Select Your Bank
            </span>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#054223] dark:text-white leading-tight">
              <MaskedTextReveal>Choose Bank for IBFT Transfer</MaskedTextReveal>
            </h1>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#054223] text-[#facc15] text-xs font-extrabold">
          <Building2 className="w-3.5 h-3.5" />
          <span>{PAKISTAN_BANKS.length} Banks</span>
        </span>
      </div>

      {/* Search + Category Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#054223]/60 dark:text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bank name or code (e.g. Meezan, HBL, UBL, Allied, MCB)..."
            aria-label="Search Pakistani bank"
            className="w-full rounded-2xl bg-[#f6fbf7] dark:bg-[#0e1b14] border border-[#b9d9c0] dark:border-emerald-800 focus:border-[#054223] dark:focus:border-[#facc15] pl-10 pr-10 py-3 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-gray-200 dark:bg-emerald-900 hover:bg-gray-300 flex items-center justify-center text-gray-600 dark:text-emerald-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter banks by category">
          {FILTER_TABS.map((tab) => {
            const active = category === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(tab)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#054223] text-[#facc15] border-[#054223] shadow-xs'
                    : 'bg-white dark:bg-[#0e1b14] hover:bg-[#edf7f0] text-[#054223] dark:text-emerald-200 border-[#c8dfd0] dark:border-emerald-800'
                }`}
              >
                {BANK_CATEGORY_LABELS[tab]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bank Cards Grid */}
      {filteredBanks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#b9d9c0] dark:border-emerald-800 bg-[#f6fbf7] dark:bg-[#0e1b14] p-8 text-center space-y-3">
          <Building2 className="w-8 h-8 mx-auto text-[#054223]/50 dark:text-emerald-400/50" />
          <p className="text-sm font-bold text-[#054223] dark:text-white">
            No bank found for &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
            className="px-4 py-2 rounded-full bg-[#054223] text-white text-xs font-bold cursor-pointer hover:bg-[#074d1b] transition-colors"
          >
            Show All Banks
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[62vh] overflow-y-auto pr-1 pb-1">
          {filteredBanks.map((bank) => {
            const isSelected = selectedBankId === bank.id;
            return (
              <motion.button
                key={bank.id}
                type="button"
                whileHover={{ y: -3, scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectBank(bank)}
                style={{
                  background: `linear-gradient(135deg, ${bank.accentFrom} 0%, ${bank.accentTo} 100%)`,
                  boxShadow: isSelected
                    ? `0 12px 26px ${bank.glowRgba}, 0 0 0 2px #facc15`
                    : `0 6px 18px rgba(0, 0, 0, 0.14)`,
                }}
                className="group relative rounded-2xl p-4 text-left text-white overflow-hidden flex flex-col justify-between min-h-[124px] cursor-pointer transition-shadow border border-white/15"
              >
                {/* Subtle card sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-10 w-28 h-28 rounded-full bg-white/15 blur-xl"
                />

                {/* Top Row: Short Code Badge + Chip/NFC */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-white/18 backdrop-blur-xs border border-white/25 font-display font-black text-[11px] tracking-wider uppercase text-white">
                    {bank.shortCode}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="w-6 h-4 rounded-[3px] bg-gradient-to-br from-[#fde68a] via-[#f59e0b] to-[#b45309] border border-white/55 inline-block"
                    />
                    <Wifi className="w-3.5 h-3.5 text-white/75 rotate-90" />
                    {isSelected && (
                      <CheckCircle2 className="w-4 h-4 text-[#facc15] shrink-0" />
                    )}
                  </div>
                </div>

                {/* Middle: Full Bank Name */}
                <div className="relative z-10 py-2">
                  <p className="font-display font-extrabold text-[13.5px] leading-snug text-white drop-shadow-2xs line-clamp-2">
                    {bank.name}
                  </p>
                </div>

                {/* Bottom Row: Category + Tap Cue */}
                <div className="relative z-10 flex items-center justify-between text-[10px] pt-1 border-t border-white/15">
                  <span className="uppercase tracking-widest font-semibold text-white/80">
                    {BANK_CATEGORY_LABELS[bank.category]}
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-extrabold text-[#fef08a] group-hover:translate-x-0.5 transition-transform">
                    <span>Select</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};
