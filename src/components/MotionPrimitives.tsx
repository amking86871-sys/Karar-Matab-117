import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Leaf } from 'lucide-react';

export const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const;

/* -------------------------------------------------------------------------- */
/*                     1. ELEGANT INITIAL PAGE LOAD REVEAL                    */
/* -------------------------------------------------------------------------- */
export function PageLoadCurtain() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="karar-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.45, ease: EASE_PREMIUM }}
          aria-hidden="true"
          className="fixed inset-0 z-[100] pointer-events-none flex flex-col items-center justify-center bg-[#032412] text-white overflow-hidden"
        >
          {/* Subtle background glow */}
          <div className="absolute w-[450px] h-[450px] rounded-full bg-gradient-to-tr from-[#074d1b]/30 via-[#facc15]/10 to-transparent blur-3xl animate-pulse" />

          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE_PREMIUM }}
            className="flex flex-col items-center gap-4 relative z-10"
          >
            {/* Logo Emblem matching video */}
            <div className="relative w-20 h-20 flex items-center justify-center my-1">
              <div className="absolute inset-0 rounded-2xl bg-[#04371d] border-2 border-[#facc15] shadow-2xl flex items-center justify-center">
                <Leaf className="w-9 h-9 text-[#facc15]" />
              </div>
            </div>

            <motion.div
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.15, ease: EASE_PREMIUM }}
              className="text-center"
            >
              <p className="font-display font-black text-2xl tracking-wider text-white drop-shadow-md">
                KARAR MATAB
              </p>
              <p className="text-[11.5px] tracking-[0.25em] uppercase text-[#facc15] mt-1 font-bold">
                100% PURE UNANI HERBAL CARE
              </p>
            </motion.div>

            <div className="w-48 h-1.5 bg-[#01180b] rounded-full overflow-hidden mt-2 border border-[#facc15]/30 shadow-inner">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.2, ease: EASE_PREMIUM }}
                style={{ originX: 0 }}
                className="h-full w-full bg-gradient-to-r from-[#86b87f] via-[#facc15] to-[#074d1b]"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*                    2. AMBIENT ANIMATED BOTANICAL BACKDROP                  */
/* -------------------------------------------------------------------------- */
export function AmbientBotanicalBackdrop({ variant = 'hero' }: { variant?: 'hero' | 'soft' }) {
  if (variant === 'soft') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={{ x: [0, 14, 0], y: [0, -10, 0], opacity: [0.22, 0.34, 0.22] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-12 -right-10 w-56 h-56 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(7, 77, 27, 0.14), transparent 70%)',
          }}
        />
        <motion.div
          animate={{ x: [0, -12, 0], y: [0, 10, 0], opacity: [0.18, 0.3, 0.18] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-12 -left-10 w-48 h-48 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(220, 181, 85, 0.22), transparent 70%)',
          }}
        />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        animate={{ x: [0, 18, 0], y: [0, -14, 0], scale: [1, 1.06, 1] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-10 left-8 w-64 h-64 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(163, 230, 53, 0.2), transparent 68%)',
        }}
      />
      <motion.div
        animate={{ x: [0, -16, 0], y: [0, 12, 0], scale: [1, 1.08, 1] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-12 left-1/3 w-72 h-72 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(250, 204, 21, 0.14), transparent 68%)',
        }}
      />
      <motion.div
        animate={{ y: [0, -8, 0], rotate: [-4, 4, -4], opacity: [0.12, 0.22, 0.12] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-5 left-4 text-[#a3e635]"
      >
        <Leaf className="w-10 h-10" />
      </motion.div>
      <motion.div
        animate={{ y: [0, 8, 0], rotate: [8, -2, 8], opacity: [0.1, 0.18, 0.1] }}
        transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-4 left-[42%] text-[#dcb555] hidden sm:block"
      >
        <Leaf className="w-8 h-8" />
      </motion.div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*               3. SCROLL-TRIGGERED FADE & SLIDE-UP CONTAINERS               */
/* -------------------------------------------------------------------------- */
export function ScrollRevealSection({
  children,
  className = '',
  delay = 0,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  id?: string;
}) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.52, delay, ease: EASE_PREMIUM }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

export function MaskedTextReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <span className={`block overflow-hidden ${className}`}>
      <motion.span
        initial={{ y: '105%', opacity: 0 }}
        whileInView={{ y: '0%', opacity: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.56, delay, ease: EASE_PREMIUM }}
        className="block"
      >
        {children}
      </motion.span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*                    4. STAGGERED GRIDS & PRODUCT CARDS                      */
/* -------------------------------------------------------------------------- */
export function StaggerGrid({
  children,
  className = '',
  stagger = 0.055,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: stagger,
            delayChildren: 0.04,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18, scale: 0.98 },
        show: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.45, ease: EASE_PREMIUM },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedImageReveal({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <motion.img
      src={src}
      alt={alt}
      initial={{ opacity: 0, scale: 0.92 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: EASE_PREMIUM }}
      className={className}
    />
  );
}
