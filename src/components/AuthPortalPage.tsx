import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Heart,
  Lock,
  LogOut,
  Mail,
  PackageCheck,
  Phone,
  ShieldCheck,
  ShoppingBag,
  User,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getProfile } from '../lib/supabaseService';
import {
  wcCustomerForgotPassword,
  wcCustomerLogin,
  wcCustomerRegister,
  type WcCustomerProfile,
} from '../lib/woocommerceAuth';
import type { PlacedOrder } from './StoreModals';

const MALE_VOICE_EXCLUDE_RE =
  /\b(male|man|boy|david|mark|george|daniel|james|alex|fred|paul|richard|ryan|guy|christopher|eric|steffan|roger|thomas|oliver|rishi|aaron|arthur|bruce|lee|prabhat|hemant|ravi|brian|andrew|amit|william|liam|noah|benjamin|lucas|mason|ethan|jacob|michael|matthew|joshua|edward|albert|junior|ralph|reed|eddy|rocko|grandpa)\b|google uk english male|(^|[-_])(iom|iol|tpd|gbb|gbd|end|ene|aub|aud)([-_]|$)/i;

const FEMALE_VOICE_HINT_RE =
  /\b(female|woman|girl|aria|jenny|ava|emma|michelle|ana|zira|hazel|susan|libby|sonia|natasha|clara|neerja|swara|heera|kalpana|samantha|victoria|karen|tessa|moira|fiona|serena|kate|allison|veena|nicky|kathy|shelley|sandy|flo|grandma)\b|google uk english female|(^|[-_])(sfg|iob|tpf|gba|gbc|ena|enc|aua|auc)([-_]|$)/i;

const GOOGLE_US_FEMALE_RE = /^google us english$/i;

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
  } catch {}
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

function speakAuthMessage(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.96;
    utterance.volume = 1;

    const voices = refreshCachedVoices();
    const { voice, isVerifiedFemale, isMaleFallback } = pickBestFemaleEnglishVoice(voices);
    if (voice) {
      utterance.voice = voice;
      if (voice.lang) utterance.lang = voice.lang;
      utterance.pitch = isVerifiedFemale ? 1.16 : isMaleFallback ? 1.62 : 1.48;
    } else {
      utterance.pitch = 1.5;
    }

    synth.speak(utterance);
    if (synth.paused) {
      synth.resume();
    }
  } catch {}
}

interface AuthPortalPageProps {
  initialMode?: 'login' | 'register' | 'forgot';
  wcActive?: boolean;
  user: { name: string; email: string } | null;
  orders: PlacedOrder[];
  onLogin: (user: { name: string; email: string }, token: string | null, wcProfile?: WcCustomerProfile) => void;
  onLogout: () => void;
  onBackHome: () => void;
  onOpenCustomerHub: () => void;
  onTrackOrders: () => void;
}

export function AuthPortalPage({
  initialMode = 'login',
  wcActive = false,
  user,
  orders,
  onLogin,
  onLogout,
  onBackHome,
  onOpenCustomerHub,
  onTrackOrders,
}: AuthPortalPageProps) {
  const prefersReduced = useReducedMotion();
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [lostPasswordUrl, setLostPasswordUrl] = useState<string | null>(null);
  const [authPhase, setAuthPhase] = useState<'idle' | 'loading' | 'success'>('idle');
  const [resetBusy, setResetBusy] = useState(false);
  const [activeSpokenText, setActiveSpokenText] = useState<string>('');

  useEffect(() => {
    setAuthMode(initialMode);
    setAuthError(null);
    setAuthNotice(null);
    setLostPasswordUrl(null);
    const greeting =
      initialMode === 'register'
        ? 'Create your Karar Matab account. Please fill in your details.'
        : initialMode === 'forgot'
        ? 'Enter your email address to reset your Karar Matab password.'
        : 'Welcome to Karar Matab login. Please enter your email and password.';
    setActiveSpokenText(greeting);
    const timer = window.setTimeout(() => speakAuthMessage(greeting), 350);
    return () => window.clearTimeout(timer);
  }, [initialMode]);

  useEffect(() => {
    if (user) {
      const msg = `Welcome back member ${user.name}. Your portal is active.`;
      setActiveSpokenText(msg);
      const timer = window.setTimeout(() => speakAuthMessage(msg), 300);
      return () => window.clearTimeout(timer);
    }
  }, [user]);

  const switchMode = (nextMode: 'login' | 'register' | 'forgot') => {
    setAuthMode(nextMode);
    setAuthError(null);
    setAuthNotice(null);
    setLostPasswordUrl(null);
    const greeting =
      nextMode === 'register'
        ? 'Switching to sign up. Create your new account.'
        : nextMode === 'forgot'
        ? 'Reset your password. Enter your registered email address.'
        : 'Switching to login. Please enter your credentials.';
    setActiveSpokenText(greeting);
    speakAuthMessage(greeting);
  };

  const finishSuccessLogin = (
    loggedUser: { name: string; email: string },
    token: string | null,
    wcProfile?: WcCustomerProfile
  ) => {
    setAuthPhase('success');
    setPassword('');
    setConfirmPassword('');
    const successMsg = `Welcome back, ${loggedUser.name}! Login successful.`;
    setActiveSpokenText(successMsg);
    speakAuthMessage(successMsg);
    if (prefersReduced) {
      onLogin(loggedUser, token, wcProfile);
      setAuthPhase('idle');
    } else {
      window.setTimeout(() => {
        onLogin(loggedUser, token, wcProfile);
        setAuthPhase('idle');
      }, 650);
    }
  };

  const handleForgotPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setLostPasswordUrl(null);
    const emailNormalized = email.trim().toLowerCase();
    if (!emailNormalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalized)) {
      setAuthError('Please enter your email address first to receive a reset link.');
      return;
    }
    setResetBusy(true);
    try {
      // 1. Try WooCommerce / WordPress password reset first when active
      if (wcActive) {
        const wcRes = await wcCustomerForgotPassword(emailNormalized);
        if (wcRes.ok) {
          setAuthNotice(
            wcRes.message ||
              `If an account exists for ${emailNormalized}, WordPress has sent a password reset link.`
          );
          if (wcRes.lostPasswordUrl && wcRes.lostPasswordUrl.startsWith('https://')) {
            setLostPasswordUrl(wcRes.lostPasswordUrl);
          }
          return;
        }
        if (wcRes.code !== 'WC_AUTH_NOT_CONFIGURED') {
          setAuthError(wcRes.error || 'Could not request password reset from WordPress.');
          if (wcRes.lostPasswordUrl && wcRes.lostPasswordUrl.startsWith('https://')) {
            setLostPasswordUrl(wcRes.lostPasswordUrl);
          }
          return;
        }
      }

      // 2. Fallback to Supabase Auth password reset
      if (!supabase) {
        setAuthError(
          'Password reset requires WooCommerce server credentials (WOOCOMMERCE_URL, CONSUMER_KEY, CONSUMER_SECRET) or Supabase connection.'
        );
        return;
      }
      const { error } = await supabase.auth.resetPasswordForEmail(emailNormalized, {
        redirectTo: `${window.location.origin}/#page/login`,
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setAuthNotice(`Password reset link sent to ${emailNormalized}. Please check your inbox.`);
      }
    } catch {
      setAuthError('Could not send password reset email. Please try again.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === 'forgot') {
      await handleForgotPassword();
      return;
    }
    if (authPhase !== 'idle') return;
    setAuthError(null);
    setAuthNotice(null);
    setLostPasswordUrl(null);

    const emailNormalized = email.trim().toLowerCase();
    if (!emailNormalized || !password) {
      setAuthError('Please enter your email address and password.');
      return;
    }

    // 1. SIGN UP WITH SUPABASE AUTH
    if (authMode === 'register') {
      const displayName = fullName.trim();
      if (displayName.length < 2) {
        setAuthError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setAuthError('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match. Please re-enter carefully.');
        return;
      }

      setAuthPhase('loading');
      try {
        // 1. Primary: Create real WooCommerce customer account via server-side API
        if (wcActive) {
          const wcReg = await wcCustomerRegister({
            name: displayName,
            email: emailNormalized,
            phone: phone.trim(),
            password,
          });
          if (wcReg.ok && wcReg.customer) {
            setAuthNotice('Welcome to Karar Matab! Your WooCommerce account is active.');
            finishSuccessLogin(
              { name: wcReg.customer.name, email: wcReg.customer.email },
              null,
              wcReg.customer
            );
            return;
          }
          if (wcReg.code !== 'WC_AUTH_NOT_CONFIGURED' && wcReg.configured !== false) {
            setAuthError(wcReg.error || 'Could not create your WooCommerce account.');
            setAuthPhase('idle');
            return;
          }
        }

        if (supabase) {
          const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
            email: emailNormalized,
            password,
            options: {
              data: {
                full_name: displayName,
                phone: phone.trim(),
              },
            },
          });

          if (signUpErr) {
            setAuthError(signUpErr.message);
            setAuthPhase('idle');
            return;
          }

          if (signUpData.user) {
            const role =
              emailNormalized === 'mushahidrafiqe744@gmail.com' ? 'admin' : 'customer';

            if (signUpData.session) {
              try {
                await supabase.from('profiles').upsert({
                  id: signUpData.user.id,
                  full_name: displayName,
                  email: emailNormalized,
                  phone: phone.trim(),
                  role,
                });
              } catch {
                // Trigger handle_new_user also creates the profile row
              }

              setAuthNotice('Welcome to Karar Matab! Your account is active.');
              finishSuccessLogin(
                { name: displayName, email: emailNormalized },
                signUpData.session.access_token
              );
              return;
            }

            // Email confirmation required by Supabase project settings
            setPassword('');
            setConfirmPassword('');
            setAuthPhase('idle');
            setAuthNotice(
              'Account created! Please check your email inbox to confirm your account, then sign in.'
            );
            setAuthMode('login');
            return;
          }
        }

        // Local server fallback only if Supabase client is not configured
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: displayName,
            email: emailNormalized,
            phone: phone.trim(),
            password,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          user?: { name: string; email: string };
          error?: string;
        };

        if (!res.ok || !data.token || !data.user) {
          setAuthError(data.error || 'Could not create your account. Please try again.');
          setAuthPhase('idle');
          return;
        }

        setAuthNotice('Welcome to Karar Matab! Your account is active.');
        finishSuccessLogin(data.user, data.token);
      } catch {
        setAuthError('Unable to reach authentication server. Please check your connection.');
        setAuthPhase('idle');
      }
      return;
    }

    // 2. LOGIN (WooCommerce primary, Supabase fallback when REST keys unset)
    setAuthPhase('loading');
    try {
      if (wcActive) {
        const wcLogin = await wcCustomerLogin(emailNormalized, password);
        if (wcLogin.ok && wcLogin.customer) {
          finishSuccessLogin(
            { name: wcLogin.customer.name, email: wcLogin.customer.email },
            null,
            wcLogin.customer
          );
          return;
        }
        if (wcLogin.code !== 'WC_AUTH_NOT_CONFIGURED' && wcLogin.configured !== false) {
          setAuthError(wcLogin.error || 'Invalid email or password.');
          setAuthPhase('idle');
          return;
        }
      }

      if (supabase) {
        const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
          email: emailNormalized,
          password,
        });

        if (!signInErr && signInData.user && signInData.session) {
          const meta = signInData.user.user_metadata || {};
          const profile = await getProfile(signInData.user.id);
          const resolvedName =
            profile?.fullName ||
            (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
            (emailNormalized === 'mushahidrafiqe744@gmail.com'
              ? 'Mushahid Rafiqe'
              : emailNormalized.split('@')[0]);

          // Ensure profile record exists in public.profiles
          if (!profile) {
            try {
              await supabase.from('profiles').upsert({
                id: signInData.user.id,
                full_name: resolvedName,
                email: emailNormalized,
                phone: typeof meta.phone === 'string' ? meta.phone : '',
                role: emailNormalized === 'mushahidrafiqe744@gmail.com' ? 'admin' : 'customer',
              });
            } catch {
              // ignore non-fatal profile upsert error
            }
          }

          finishSuccessLogin(
            { name: resolvedName, email: emailNormalized },
            signInData.session.access_token
          );
          return;
        }

        if (signInErr) {
          setAuthError(signInErr.message);
          setAuthPhase('idle');
          return;
        }
      }

      // Fallback to Express auth if Supabase client is not configured
      const loginRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailNormalized,
          password,
        }),
      });
      const loginData = (await loginRes.json().catch(() => ({}))) as {
        token?: string;
        user?: { name: string; email: string };
        error?: string;
      };

      if (loginRes.ok && loginData.token && loginData.user) {
        finishSuccessLogin(loginData.user, loginData.token);
        return;
      }

      setAuthError(
        loginData.error || 'Invalid email or password. Please check your credentials or sign up.'
      );
      setAuthPhase('idle');
    } catch {
      setAuthError('Unable to reach authentication server. Please try again.');
      setAuthPhase('idle');
    }
  };

  const isAdminUser = Boolean(user && user.email.toLowerCase() === 'mushahidrafiqe744@gmail.com');

  return (
    <main className="flex-1 min-h-screen bg-[#074d1b] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="max-w-[1100px] w-full bg-[#074d1b] rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0 border border-emerald-800">
        {/* LEFT SECTION (col-span-7) — Matching Admin Portal Standalone Aesthetic */}
        <div
          className="lg:col-span-7 p-8 sm:p-12 text-white flex flex-col justify-between relative overflow-hidden bg-cover bg-center"
          style={{ backgroundImage: `url('/images/admin-bg.jpg')` }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-transparent pointer-events-none z-0" />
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
              MEMBER PORTAL
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white leading-tight mb-4">
              {user ? (
                <>
                  Welcome Back, <span className="text-[#facc15]">{user.name}</span>
                </>
              ) : authMode === 'register' ? (
                <>
                  Create Your <span className="text-[#facc15]">Karar Matab</span> Account
                </>
              ) : authMode === 'forgot' ? (
                <>
                  Reset Your <span className="text-[#facc15]">Account Password</span>
                </>
              ) : (
                <>
                  Welcome to <span className="text-[#facc15]">Karar Matab</span> Account
                </>
              )}
            </h1>

            <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed mb-8 max-w-lg">
              Sign in or register to manage your Unani herbal orders, track Cash on Delivery parcels, and save favorite remedies.
            </p>

            <div className="space-y-3.5 max-w-md">
              {[
                {
                  title: 'Live Parcel Tracking',
                  desc: 'Track Cash on Delivery orders from dispatch to doorstep',
                  icon: <PackageCheck className="w-5 h-5 text-amber-300" />,
                },
                {
                  title: 'Fast Express Checkout',
                  desc: 'Save shipping addresses and reorder your herbal care',
                  icon: <ShoppingBag className="w-5 h-5 text-amber-300" />,
                },
                {
                  title: 'Saved Herbal Wishlist',
                  desc: 'Keep favorite remedies, oils & custom baskets synced',
                  icon: <Heart className="w-5 h-5 text-amber-300" />,
                },
                {
                  title: 'Trusted Unani Support',
                  desc: 'Direct guidance from Karar Matab Hikmat specialists',
                  icon: <ShieldCheck className="w-5 h-5 text-amber-300" />,
                },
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

        {/* RIGHT SECTION - STANDALONE LOGIN & SIGN UP FORM (col-span-5) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0c1811] p-8 sm:p-12 flex flex-col justify-center relative">
          <div className="w-full max-w-sm mx-auto">
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-full bg-[#f0f9f3] dark:bg-emerald-950/80 mx-auto flex items-center justify-center p-2 mb-3 shadow-inner border border-emerald-100 dark:border-emerald-900 overflow-hidden">
                <img src="/assets/aistudio/6e2ae29e-fa1a-4cb9-b228-ae8edc3fa0e3_f3d29f58.png" alt="Karar Matab" className="w-full h-full object-contain rounded-full" />
              </div>
              <h3 className="font-display font-black text-2xl text-gray-900 dark:text-white tracking-tight">Karar Matab</h3>
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider mt-0.5">
                Pure Unani Herbal Care
              </p>
              <div className="w-12 h-1 bg-amber-400 mx-auto mt-2 rounded-full" />
            </div>

            {user ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#f3fbf1] dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-800 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-[#074d1b] text-[#facc15] flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-gray-900 dark:text-white truncate">{user.name}</p>
                    <p className="text-xs text-gray-600 dark:text-emerald-300/80 truncate">{user.email}</p>
                  </div>
                </div>

                {authNotice && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 font-medium">
                    {authNotice}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="w-full py-3 rounded-xl bg-[#074d1b] hover:bg-[#053b14] text-white font-bold text-sm cursor-pointer transition-colors"
                  >
                    Continue Shopping →
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCustomerHub}
                    className="w-full py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 text-[#074d1b] dark:text-[#facc15] hover:bg-[#f3fbf1] dark:hover:bg-emerald-950/40 font-bold text-xs cursor-pointer transition-colors"
                  >
                    Open Customer Hub ({orders.length} Orders)
                  </button>
                  <button
                    type="button"
                    onClick={onTrackOrders}
                    className="w-full py-2.5 rounded-xl border border-gray-200 dark:border-emerald-900 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-emerald-950/30 font-semibold text-xs cursor-pointer transition-colors"
                  >
                    Track My Parcels
                  </button>
                  {isAdminUser && (
                    <a
                      href="#admin"
                      className="w-full py-2.5 rounded-xl bg-[#dcb555] text-[#142611] font-extrabold text-xs text-center"
                    >
                      Open Admin Dashboard →
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={onLogout}
                    className="w-full py-2.5 rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="text-center mb-5">
                  <h2 className="font-display font-extrabold text-xl text-gray-900 dark:text-white mb-1">
                    {authMode === 'register'
                      ? 'Create Account'
                      : authMode === 'forgot'
                      ? 'Forgot Password'
                      : 'Customer Login'}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-emerald-300/80">
                    {authMode === 'register'
                      ? 'Create your WooCommerce customer account in seconds'
                      : authMode === 'forgot'
                      ? 'Enter your email and we will send a password reset link'
                      : 'Sign in to access your My Account dashboard & orders'}
                  </p>
                </div>

                {activeSpokenText && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="mb-4 flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/15 dark:bg-emerald-950/70 border border-emerald-400/40 text-emerald-900 dark:text-emerald-100 shadow-xs"
                  >
                    <Volume2 className="w-4 h-4 text-emerald-600 dark:text-amber-400 shrink-0 animate-pulse" />
                    <span className="text-xs font-bold leading-snug">
                      &ldquo;{activeSpokenText}&rdquo;
                    </span>
                  </motion.div>
                )}

                {/* Segmented Login / Sign Up Switcher */}
                <div className="grid grid-cols-2 gap-1.5 p-1 mb-5 rounded-xl bg-gray-100 dark:bg-[#13241b] border border-gray-200/80 dark:border-emerald-900">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                      authMode === 'login'
                        ? 'bg-[#074d1b] text-white shadow-xs'
                        : 'text-gray-600 dark:text-emerald-200/75 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className={`py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                      authMode === 'register'
                        ? 'bg-[#074d1b] text-white shadow-xs'
                        : 'text-gray-600 dark:text-emerald-200/75 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  {authError && (
                    <motion.div
                      key={authError}
                      role="alert"
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -8 }}
                      animate={
                        prefersReduced
                          ? { opacity: 1 }
                          : { opacity: 1, x: [0, -6, 6, -4, 4, 0] }
                      }
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.36 }}
                      className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-600 dark:text-red-300 font-medium leading-relaxed"
                    >
                      {authError}
                    </motion.div>
                  )}
                </AnimatePresence>

                {authNotice && (
                  <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 font-medium leading-relaxed space-y-1.5">
                    <p>{authNotice}</p>
                    {lostPasswordUrl && (
                      <a
                        href={lostPasswordUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block font-bold text-[#074d1b] dark:text-[#facc15] underline"
                      >
                        Reset directly on WordPress My Account →
                      </a>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  {authMode === 'register' && (
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        autoComplete="name"
                        disabled={authPhase !== 'idle'}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Full Name"
                        className="w-full pl-10 pr-4 py-3 text-sm border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#13241b] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b] transition-shadow disabled:opacity-75"
                      />
                    </div>
                  )}

                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      disabled={authPhase !== 'idle'}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email Address"
                      className="w-full pl-10 pr-4 py-3 text-sm border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#13241b] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b] transition-shadow disabled:opacity-75"
                    />
                  </div>

                  {authMode === 'register' && (
                    <div className="relative">
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        autoComplete="tel"
                        disabled={authPhase !== 'idle'}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Phone / WhatsApp (Optional)"
                        className="w-full pl-10 pr-4 py-3 text-sm border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#13241b] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b] transition-shadow disabled:opacity-75"
                      />
                    </div>
                  )}

                  {authMode !== 'forgot' && (
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                        disabled={authPhase !== 'idle'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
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
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </motion.button>
                    </div>
                  )}

                  {authMode === 'register' && (
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        disabled={authPhase !== 'idle'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm Password"
                        className="w-full pl-10 pr-4 py-3 text-sm border border-gray-300 dark:border-emerald-800 rounded-xl bg-white dark:bg-[#13241b] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#074d1b] transition-shadow disabled:opacity-75"
                      />
                    </div>
                  )}

                  {authMode === 'login' && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-xs font-semibold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    </div>
                  )}

                  {authMode === 'forgot' && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="text-xs font-semibold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
                      >
                        ← Back to Login
                      </button>
                    </div>
                  )}

                  {/* Morphing Submit Button matching Admin Portal */}
                  <div className="flex justify-center pt-1">
                    <motion.button
                      type="submit"
                      disabled={authPhase !== 'idle'}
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
                            key="auth-label"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.85 }}
                            transition={{ duration: 0.18 }}
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap px-4"
                          >
                            <span>
                              {authMode === 'register'
                                ? 'Create Account'
                                : authMode === 'forgot'
                                ? resetBusy
                                  ? 'Sending Reset Link...'
                                  : 'Send Reset Link'
                                : 'Sign In'}
                            </span>
                            <span className="text-amber-400 font-bold">→</span>
                          </motion.span>
                        )}

                        {authPhase === 'loading' && (
                          <motion.span
                            key="auth-spinner"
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
                            key="auth-success"
                            initial={{ opacity: 0, scale: 0.6 }}
                            animate={{ opacity: 1, scale: [0.85, 1.12, 1] }}
                            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                            className="relative flex items-center justify-center"
                          >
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
              </>
            )}

            <div className="relative my-6 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200 dark:border-emerald-900/60" />
              </div>
              <span className="relative bg-white dark:bg-[#0c1811] px-3 text-[11px] uppercase tracking-wider text-gray-400">
                OR
              </span>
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
            <span>256-bit Secure Customer Account</span>
          </div>
        </div>
      </div>
    </main>
  );
}
