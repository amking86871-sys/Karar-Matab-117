import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Send } from 'lucide-react';

export type SendButtonPhase = 'idle' | 'flying' | 'checked' | 'sent';

interface SendAnimatedButtonProps {
  label: string;
  sentLabel?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  isSending?: boolean;
  isSent?: boolean;
  hasError?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  wrapperClassName?: string;
  icon?: React.ReactNode;
  size?: 'xs' | 'sm' | 'md';
  variant?: 'emerald' | 'whatsapp' | 'gold' | 'white';
  fullWidth?: boolean;
  autoResetMs?: number;
  title?: string;
  'aria-label'?: string;
}

/**
 * Animated Send button reproducing the 4-stage choreography:
 * 1) Idle pill with paper-plane icon + label
 * 2) Click -> plane launches diagonally up-right while button morphs into a centered circle
 * 3) Centered circle reveals crisp spring checkmark
 * 4) Circle stays as left badge while pill expands to reveal "Sent!"
 */
export function SendAnimatedButton({
  label,
  sentLabel = 'Sent!',
  type = 'button',
  disabled = false,
  isSending = false,
  isSent = false,
  hasError = false,
  onClick,
  className = '',
  wrapperClassName = '',
  icon,
  size = 'md',
  variant = 'emerald',
  fullWidth = false,
  autoResetMs = 0,
  title,
  'aria-label': ariaLabel,
}: SendAnimatedButtonProps) {
  const [phase, setPhase] = useState<SendButtonPhase>(isSent ? 'sent' : 'idle');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const runSequence = () => {
    clearTimers();
    setPhase('flying');

    const t1 = window.setTimeout(() => {
      setPhase('checked');
    }, 280);

    const t2 = window.setTimeout(() => {
      setPhase('sent');
    }, 640);

    timersRef.current.push(t1, t2);

    if (autoResetMs > 0) {
      const t3 = window.setTimeout(() => {
        setPhase('idle');
      }, 640 + autoResetMs);
      timersRef.current.push(t3);
    }
  };

  useEffect(() => {
    if (hasError) {
      clearTimers();
      setPhase('idle');
    }
  }, [hasError]);

  useEffect(() => {
    if (isSent && !hasError) {
      if (phase === 'idle') {
        runSequence();
      } else if (phase === 'flying') {
        const t = window.setTimeout(() => setPhase('sent'), 360);
        timersRef.current.push(t);
      } else if (phase === 'checked') {
        const t = window.setTimeout(() => setPhase('sent'), 200);
        timersRef.current.push(t);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSent, hasError]);

  useEffect(() => {
    if (isSending && phase === 'idle' && !hasError) {
      runSequence();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSending, hasError]);

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (type === 'submit' && e.currentTarget.form && !e.currentTarget.form.checkValidity()) {
      onClick?.(e);
      return;
    }
    if (phase === 'idle') {
      runSequence();
    }
    onClick?.(e);
  };

  const circleDim = size === 'xs' ? 32 : size === 'sm' ? 38 : 44;
  const padClass =
    size === 'xs'
      ? 'px-3 py-1.5 text-[11px] min-h-[32px]'
      : size === 'sm'
      ? 'px-4 py-2 text-xs min-h-[38px]'
      : 'px-5 py-2.5 text-sm min-h-[44px]';

  const variantClasses: Record<NonNullable<SendAnimatedButtonProps['variant']>, string> = {
    emerald:
      'bg-[#074d1b] hover:bg-[#053b14] text-white shadow-[0_6px_18px_rgba(7,77,27,0.28)]',
    whatsapp:
      'bg-[#1db344] hover:bg-[#189b39] text-white shadow-[0_6px_18px_rgba(29,179,68,0.28)]',
    gold:
      'bg-[#facc15] hover:bg-[#eab308] text-[#142611] shadow-[0_6px_18px_rgba(250,204,21,0.28)]',
    white:
      'bg-white hover:bg-slate-50 text-[#261a8b] shadow-[0_8px_22px_rgba(15,23,42,0.18)] border border-slate-200',
  };

  const checkBadgeColors: Record<NonNullable<SendAnimatedButtonProps['variant']>, string> = {
    emerald: 'bg-white text-[#074d1b]',
    whatsapp: 'bg-white text-[#15803d]',
    gold: 'bg-[#074d1b] text-[#facc15]',
    white: 'bg-[#2563eb] text-white',
  };

  const isCircle = phase === 'flying' || phase === 'checked';
  const targetWidth = isCircle ? circleDim : fullWidth && phase === 'idle' ? '100%' : 'auto';

  return (
    <div
      className={`inline-flex items-center justify-center ${
        fullWidth ? 'w-full' : ''
      } ${wrapperClassName}`}
    >
      <motion.button
        type={type}
        disabled={disabled}
        title={title}
        aria-label={ariaLabel || label}
        onClick={handleClick}
        whileHover={phase === 'idle' && !disabled ? { scale: 1.02 } : undefined}
        whileTap={phase === 'idle' && !disabled ? { scale: 0.96 } : undefined}
        animate={{
          width: targetWidth,
          borderRadius: isCircle || phase === 'sent' ? 9999 : 12,
        }}
        transition={{
          duration: 0.34,
          ease: [0.22, 1, 0.36, 1],
        }}
        style={{ height: isCircle ? circleDim : undefined }}
        className={`relative overflow-hidden inline-flex items-center justify-center font-bold cursor-pointer disabled:opacity-55 transition-colors select-none ${
          isCircle ? 'p-0' : padClass
        } ${variantClasses[variant]} ${className}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {phase === 'idle' && (
            <motion.span
              key="idle-content"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.14 } }}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span className="inline-flex items-center justify-center shrink-0">
                {icon || <Send className="w-3.5 h-3.5" />}
              </span>
              <span>{label}</span>
            </motion.span>
          )}

          {phase === 'flying' && (
            <motion.span
              key="flying-plane"
              initial={{ x: -2, y: 2, scale: 1, rotate: 0, opacity: 1 }}
              animate={{ x: 24, y: -22, scale: 0.85, rotate: -18, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </motion.span>
          )}

          {phase === 'checked' && (
            <motion.span
              key="checked-orb"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: [0.3, 1.18, 1], opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center justify-center"
            >
              <Check className="w-5 h-5 stroke-[3]" />
            </motion.span>
          )}

          {phase === 'sent' && (
            <motion.span
              key="sent-pill"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <motion.span
                initial={{ scale: 0.75 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                className={`w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0 shadow-xs ${checkBadgeColors[variant]}`}
              >
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </motion.span>
              <span className="tracking-tight pr-0.5">{sentLabel}</span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
