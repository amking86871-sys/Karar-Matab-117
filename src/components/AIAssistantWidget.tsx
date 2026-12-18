import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  Eye,
  Leaf,
  Loader2,
  Mic,
  RotateCcw,
  Send,
  ShoppingCart,
  Sparkles,
  Stethoscope,
  Truck,
  X,
} from 'lucide-react';
import { Product, formatStorePrice } from '../data/products';
import type { StoreLanguage } from '../i18n/translations';
import { EASE_PREMIUM } from './MotionPrimitives';
import { VoiceAIExchange, VoiceAIHologramModal } from './VoiceAIHologramModal';

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedProductIds?: string[];
  followUpSuggestions?: string[];
  isError?: boolean;
  retryPrompt?: string;
}

interface AIAssistantWidgetProps {
  catalog: Product[];
  currency: 'PKR' | 'USD' | 'AED';
  language: StoreLanguage;
  cartIds: string[];
  externalOpenSignal?: number;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onOpenConsult?: () => void;
  onOpenTrackOrder?: () => void;
}

const STARTER_PROMPTS_EN = [
  'Best remedy for joint & knee pain?',
  'Natural boost for daily energy & immunity',
  'Stomach acidity & digestion care',
  'How do delivery charges & COD work?',
];

const STARTER_PROMPTS_UR = [
  'Ghutno aur joron ke dard ka ilaj batayen',
  'Kamzori aur stamina ke liye behtareen dawa?',
  'Maiday aur hazmay ki kharabi ka nuskha',
  'Delivery charges aur Cash on Delivery ki maloomat',
];

export const AIAssistantWidget: React.FC<AIAssistantWidgetProps> = ({
  catalog,
  currency,
  language,
  cartIds,
  externalOpenSignal = 0,
  onOpenProduct,
  onAddToCart,
  onOpenConsult,
  onOpenTrackOrder,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);

  const welcomeMessage: AssistantMessage = useMemo(
    () => ({
      id: 'welcome',
      role: 'assistant',
      text:
        language === 'ur'
          ? 'Assalam-o-Alaikum! Main Karar Matab ka AI Hikmat Assistant hoon. Aap mujh se kisi bhi sehat ke maslay, jari-bootiyon, products, ya order delivery ke baray mein English ya Urdu mein pooch saktay hain.'
          : 'Assalam-o-Alaikum! I am the Karar Matab AI Hikmat Assistant. Ask me about Unani herbal remedies, product matching, ingredients, or order & delivery details in English or Urdu.',
      followUpSuggestions: language === 'ur' ? STARTER_PROMPTS_UR.slice(0, 3) : STARTER_PROMPTS_EN.slice(0, 3),
    }),
    [language]
  );

  const [messages, setMessages] = useState<AssistantMessage[]>([welcomeMessage]);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (externalOpenSignal > 0) {
      setIsOpen(true);
    }
  }, [externalOpenSignal]);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => {
        scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        inputRef.current?.focus();
      }, 120);
    }
  }, [isOpen, messages.length, isSending]);

  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of catalog) {
      map.set(p.id, p);
    }
    return map;
  }, [catalog]);

  const buildClientAssistantFallback = (q: string) => {
    const lower = q.toLowerCase();
    const isRomanOrUr =
      /[\u0600-\u06FF]/.test(q) ||
      language === 'ur' ||
      /\b(kya|hai|hain|kaise|kese|kitna|batayen|batao|ilaj|dard|maida|hazma|taqat|kamzori|ghutno|joron|dawa|salam|assalam)\b/i.test(
        lower
      );

    const tokens = lower.split(/[^a-z0-9\u0600-\u06FF]+/).filter((t) => t.length >= 3);
    const matched = catalog
      .map((p) => {
        const hay = `${p.name} ${p.category} ${p.description} ${(p.benefits || []).join(' ')}`.toLowerCase();
        let score = 0;
        for (const tok of tokens) {
          if (hay.includes(tok)) score += 2;
        }
        return { product: p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.product);

    const picks = matched.length > 0 ? matched : catalog.slice(0, 2);
    const names = picks.map((p) => p.name).join(', ');
    const text = isRomanOrUr
      ? `Aap ke sawal ke mutabiq Karar Matab par yeh behtareen Unani remedies mojood hain: ${names}. Cash on Delivery, EasyPaisa aur JazzCash sab available hain — mazeed maloomat ke liye kisi bhi product par click karen.`
      : `For your question, here are our top pure Unani picks at Karar Matab: ${names}. You can view full details, order with Cash on Delivery, or consult a Hakim for free anytime.`;

    return {
      text,
      suggestedProductIds: picks.map((p) => p.id),
      followUpSuggestions: isRomanOrUr
        ? STARTER_PROMPTS_UR.slice(0, 2)
        : STARTER_PROMPTS_EN.slice(0, 2),
    };
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const baseMessages = messages.filter((m) => !m.isError);
    const nextMessages = [...baseMessages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);

    try {
      const conversationPayload = nextMessages
        .filter((m) => m.id !== 'welcome')
        .slice(-6)
        .map((m) => ({
          role: m.role,
          text: m.text,
        }));

      const lightweightCatalog = catalog.slice(0, 20).map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        price: p.price,
        stock: p.stock ?? 25,
        benefits: (p.benefits || []).slice(0, 2),
        description: (p.shortDescription || p.description || '').slice(0, 65),
      }));

      const payloadJson = JSON.stringify({
        messages: conversationPayload,
        language,
        cartIds,
        catalog: lightweightCatalog,
      });

      let res: Response | null = null;
      let rawResponseText = '';
      let data: {
        reply?: string;
        suggestedProductIds?: string[];
        followUpSuggestions?: string[];
        error?: string;
      } = {};

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 8000);
      try {
        res = await fetch('/api/ai/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payloadJson,
          signal: controller.signal,
        });
        rawResponseText = await res.text();
        try {
          data = rawResponseText ? JSON.parse(rawResponseText) : {};
        } catch {
          data = {};
        }
      } catch {
        res = null;
      } finally {
        window.clearTimeout(timeoutId);
      }

      if (!res || !res.ok || !data.reply) {
        const directFallback = buildClientAssistantFallback(trimmed);
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            role: 'assistant',
            text: directFallback.text,
            suggestedProductIds: directFallback.suggestedProductIds,
            followUpSuggestions: directFallback.followUpSuggestions,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
          suggestedProductIds: Array.isArray(data.suggestedProductIds) ? data.suggestedProductIds : [],
          followUpSuggestions: Array.isArray(data.followUpSuggestions) ? data.followUpSuggestions : [],
        },
      ]);
    } catch {
      const directFallback = buildClientAssistantFallback(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          text: directFallback.text,
          suggestedProductIds: directFallback.suggestedProductIds,
          followUpSuggestions: directFallback.followUpSuggestions,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleVoiceExchangeComplete = (exchange: VoiceAIExchange) => {
    setMessages((prev) => [
      ...prev.filter((m) => !m.isError),
      {
        id: `voice-u-${Date.now()}`,
        role: 'user',
        text: exchange.userText,
      },
      {
        id: `voice-a-${Date.now() + 1}`,
        role: 'assistant',
        text: exchange.assistantText,
        suggestedProductIds: exchange.suggestedProductIds,
      },
    ]);
  };

  const handleResetChat = () => {
    setMessages([welcomeMessage]);
    setInput('');
  };

  return (
    <>
      {/* Floating AI Assistant Launcher Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 16 }}
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: 0.25, ease: EASE_PREMIUM }}
            onClick={() => setIsOpen(true)}
            aria-label="Open Karar Matab AI Assistant"
            className="fixed bottom-5 right-4 sm:right-5 z-[75] flex items-center gap-2.5 pl-3.5 pr-4 py-2.5 rounded-full bg-gradient-to-r from-[#054223] to-[#0a6335] text-white shadow-[0_12px_32px_rgba(5,66,35,0.4)] border border-[#facc15]/60 cursor-pointer group"
          >
            <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white p-1 ring-2 ring-[#facc15] shadow-xs">
              <img
                src="/images/logo-leaf.png"
                alt="Karar Matab Logo"
                className="w-full h-full object-contain"
              />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#054223]" />
            </span>
            <span className="flex flex-col items-start text-left leading-tight">
              <span className="text-[12px] font-extrabold tracking-tight text-white flex items-center gap-1">
                <span>AI Assistant</span>
                <Sparkles className="w-3 h-3 text-[#facc15]" />
              </span>
              <span className="text-[9.5px] font-semibold text-emerald-100/85 hidden sm:inline">
                Hikmat &amp; Store Guide
              </span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* AI Assistant Interactive Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.25, ease: EASE_PREMIUM }}
            className="fixed bottom-4 right-3 sm:bottom-5 sm:right-5 z-[80] w-[calc(100vw-1.5rem)] sm:w-[396px] h-[540px] max-h-[82vh] flex flex-col rounded-2xl bg-white dark:bg-[#0d1c14] border border-emerald-200 dark:border-emerald-800/80 shadow-[0_24px_64px_rgba(0,0,0,0.28)] overflow-hidden"
            role="dialog"
            aria-label="Karar Matab AI Assistant"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#04361d] via-[#054223] to-[#085c31] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 border-b border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white p-1 ring-1 ring-[#facc15]/80 flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                  <img
                    src="/images/logo-leaf.png"
                    alt="Karar Matab Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display font-extrabold text-[14px] text-white truncate">
                      Karar Matab AI Assistant
                    </h3>
                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#facc15]/20 text-[#facc15] border border-[#facc15]/40">
                      AI
                    </span>
                  </div>
                  <p className="text-[10.5px] text-emerald-100/85 truncate flex items-center gap-1 mt-0.5">
                    <Leaf className="w-3 h-3 text-[#4ade80] shrink-0" />
                    <span>Unani Remedies • Urdu &amp; English</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsVoiceModalOpen(true)}
                  title="Open 3D Holographic Voice AI"
                  aria-label="Open 3D Holographic Voice AI"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-400/20 hover:bg-sky-400/35 border border-sky-300/45 text-sky-100 text-[10.5px] font-extrabold cursor-pointer transition-colors"
                >
                  <Mic className="w-3 h-3 text-sky-300" />
                  <span>Voice AI</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="Start new conversation"
                  aria-label="Reset conversation"
                  className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close AI Assistant"
                  className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Store Actions Strip */}
            {(onOpenConsult || onOpenTrackOrder) && (
              <div className="bg-[#f4fbf1] dark:bg-[#09150f] border-b border-emerald-100 dark:border-emerald-900/70 px-3 py-1.5 flex items-center justify-between gap-2 text-[10.5px] shrink-0">
                <span className="text-emerald-900/70 dark:text-emerald-200/70 font-semibold truncate">
                  Need direct help?
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {onOpenConsult && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        onOpenConsult();
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-800 text-[#074d1b] dark:text-[#facc15] font-bold hover:bg-emerald-50 cursor-pointer transition-colors"
                    >
                      <Stethoscope className="w-3 h-3" />
                      <span>Consult Hakim</span>
                    </button>
                  )}
                  {onOpenTrackOrder && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        onOpenTrackOrder();
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-800 text-[#074d1b] dark:text-emerald-200 font-bold hover:bg-emerald-50 cursor-pointer transition-colors"
                    >
                      <Truck className="w-3 h-3" />
                      <span>Track Order</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Chat Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 bg-[#f9fcf8] dark:bg-[#0a150f]">
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const matchedProducts = (msg.suggestedProductIds || [])
                  .map((id) => productMap.get(id))
                  .filter((p): p is Product => Boolean(p));
                const isLatestAssistant = !isUser && idx === messages.length - 1;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-2`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed shadow-2xs ${
                        isUser
                          ? 'bg-[#074d1b] text-white rounded-br-sm'
                          : msg.isError
                          ? 'bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 rounded-bl-sm'
                          : 'bg-white dark:bg-[#13241b] border border-emerald-100 dark:border-emerald-900/80 text-gray-800 dark:text-gray-100 rounded-bl-sm'
                      }`}
                    >
                      {msg.isError && (
                        <div className="flex items-center gap-1.5 font-bold text-[11px] mb-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Assistant Notice</span>
                        </div>
                      )}
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                      {msg.isError && msg.retryPrompt && (
                        <button
                          type="button"
                          onClick={() => sendMessage(msg.retryPrompt!)}
                          disabled={isSending}
                          className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Try Again</span>
                        </button>
                      )}
                    </div>

                    {/* Product Recommendation Cards inside Assistant Reply */}
                    {matchedProducts.length > 0 && (
                      <div className="w-full max-w-[94%] space-y-1.5">
                        {matchedProducts.map((prod) => (
                          <div
                            key={`${msg.id}-${prod.id}`}
                            className="flex items-center gap-2.5 p-2 rounded-xl bg-white dark:bg-[#13241b] border border-emerald-200/80 dark:border-emerald-800/80 shadow-xs"
                          >
                            <img
                              src={prod.image}
                              alt={prod.name}
                              className="w-11 h-11 rounded-lg object-contain bg-[#f7faf7] dark:bg-[#0b1811] p-1 shrink-0 border border-gray-100 dark:border-emerald-950"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-[11.5px] font-bold text-gray-900 dark:text-white truncate">
                                {prod.name}
                              </p>
                              <p className="text-[10.5px] font-extrabold text-[#074d1b] dark:text-[#facc15]">
                                {formatStorePrice(prod.price, currency)}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setIsOpen(false);
                                  onOpenProduct(prod);
                                }}
                                title="View product"
                                className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-[#074d1b] dark:text-emerald-200 cursor-pointer transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onAddToCart(prod)}
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#074d1b] hover:bg-[#054223] text-white text-[10.5px] font-bold cursor-pointer transition-colors"
                              >
                                <ShoppingCart className="w-3 h-3" />
                                <span>Add</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Clickable Follow-up Chips */}
                    {isLatestAssistant &&
                      !isSending &&
                      msg.followUpSuggestions &&
                      msg.followUpSuggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5 max-w-[95%]">
                          {msg.followUpSuggestions.map((prompt) => (
                            <button
                              key={prompt}
                              type="button"
                              onClick={() => sendMessage(prompt)}
                              className="text-left text-[10.5px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/70 dark:hover:bg-emerald-900/80 text-[#074d1b] dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-800/80 transition-colors cursor-pointer"
                            >
                              {prompt}
                            </button>
                          ))}
                        </div>
                      )}
                  </div>
                );
              })}

              {isSending && (
                <div className="flex items-start">
                  <div className="bg-white dark:bg-[#13241b] border border-emerald-100 dark:border-emerald-900/80 rounded-2xl rounded-bl-sm px-3.5 py-2.5 flex items-center gap-2 text-[12px] text-gray-600 dark:text-emerald-200 shadow-2xs">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#074d1b] dark:text-[#facc15]" />
                    <span>Thinking with Hikmat AI...</span>
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Message Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-2.5 bg-white dark:bg-[#0d1c14] border-t border-emerald-100 dark:border-emerald-900/80 flex items-center gap-1.5 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  language === 'ur'
                    ? 'Sawal poochein (Urdu ya English)...'
                    : 'Ask about herbs, remedies, orders...'
                }
                disabled={isSending}
                className="flex-1 min-w-0 bg-[#f4f8f4] dark:bg-[#13241b] border border-emerald-200/80 dark:border-emerald-800 rounded-xl px-3 py-2 text-[12px] text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-[#074d1b] dark:focus:border-[#facc15]"
              />
              <button
                type="button"
                onClick={() => setIsVoiceModalOpen(true)}
                disabled={isSending}
                title="Open Holographic Voice AI"
                aria-label="Open Holographic Voice AI"
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/70 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/70"
              >
                <Mic className="w-4 h-4" />
              </button>
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                aria-label="Send message"
                className="w-9 h-9 rounded-xl bg-[#074d1b] hover:bg-[#054223] disabled:opacity-45 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <VoiceAIHologramModal
        isOpen={isVoiceModalOpen}
        mode="assistant"
        catalog={catalog}
        currency={currency}
        language={language}
        cartIds={cartIds}
        onClose={() => setIsVoiceModalOpen(false)}
        onOpenProduct={(prod) => {
          setIsVoiceModalOpen(false);
          setIsOpen(false);
          onOpenProduct(prod);
        }}
        onAddToCart={onAddToCart}
        onExchangeComplete={handleVoiceExchangeComplete}
      />
    </>
  );
};
