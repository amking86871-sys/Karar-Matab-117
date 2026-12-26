import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface GoogleSignInButtonProps {
  label?: string;
  disabled?: boolean;
  onError?: (msg: string) => void;
  onStart?: () => void;
  className?: string;
}

export function GoogleSignInButton({
  label = 'Continue with Google',
  disabled = false,
  onError,
  onStart,
  className = '',
}: GoogleSignInButtonProps) {
  const [busy, setBusy] = useState(false);

  const handleGoogleSignIn = async () => {
    if (busy || disabled) return;
    if (!supabase) {
      onError?.('Google Sign-In is not configured right now. Please try email login.');
      return;
    }

    setBusy(true);
    onStart?.();

    try {
      const redirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/`
          : undefined;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        onError?.(error.message || 'Could not start Google Sign-In. Please try again.');
        setBusy(false);
      }
    } catch {
      onError?.('Unable to connect to Google Sign-In. Please check your internet connection.');
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleGoogleSignIn()}
      disabled={busy || disabled}
      className={`w-full py-2.5 px-4 rounded-xl border border-gray-300 dark:border-emerald-800 bg-white dark:bg-[#13241b] hover:bg-gray-50 dark:hover:bg-[#193326] text-gray-800 dark:text-white text-sm font-bold flex items-center justify-center gap-2.5 shadow-xs transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
    >
      {busy ? (
        <Loader2 className="w-4 h-4 animate-spin text-[#074d1b] dark:text-[#facc15]" />
      ) : (
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09A6.97 6.97 0 0 1 5.48 12c0-.73.13-1.43.36-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
          />
        </svg>
      )}
      <span>{busy ? 'Connecting to Google...' : label}</span>
    </button>
  );
}
