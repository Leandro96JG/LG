'use client';

import { motion } from 'motion/react';
import { useRef, useState, type PointerEvent, type ReactNode } from 'react';

type PeelButtonVariant = 'orange' | 'ink' | 'vinyl';

interface PeelButtonProps {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  target?: string;
  rel?: string;
  variant?: PeelButtonVariant;
  className?: string;
  ariaLabel?: string;
  active?: boolean;
}

const VARIANT_CLASSES: Record<PeelButtonVariant, string> = {
  orange: 'bg-orange text-vinyl border-orange hover:bg-orange-hover',
  ink: 'bg-ink text-paper border-ink',
  vinyl: 'bg-vinyl text-ink border-diecut hover:border-ink/40',
};

/**
 * Signature tactile sticker CTA with pre-lifted peel corner on hover,
 * hand cursor ("grab"), and elastic micro-peel snap on click or short drag.
 */
export function PeelButton({
  children,
  onClick,
  href,
  target,
  rel,
  variant = 'orange',
  className = '',
  ariaLabel,
  active = false,
}: PeelButtonProps) {
  const [peeledSnap, setPeeledSnap] = useState(false);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);

  const triggerSnap = () => {
    setPeeledSnap(true);
    window.setTimeout(() => setPeeledSnap(false), 260);
  };

  const handlePointerDown = (e: PointerEvent<HTMLElement>) => {
    startPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: PointerEvent<HTMLElement>) => {
    if (!startPosRef.current) return;
    const dx = e.clientX - startPosRef.current.x;
    const dy = e.clientY - startPosRef.current.y;
    startPosRef.current = null;
    // Allow short pull gesture to also trigger activation
    if (Math.hypot(dx, dy) > 16 && onClick) {
      triggerSnap();
      onClick();
    }
  };

  const content = (
    <>
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>

      {/* Pre-lifted peel corner revealing white vinyl backing + soft crease shadow */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-0 bottom-0 transition-all duration-200 ease-out ${
          active || peeledSnap
            ? 'w-4 h-4 opacity-100'
            : 'w-2.5 h-2.5 opacity-80 group-hover:w-4 group-hover:h-4 group-hover:opacity-100'
        }`}
        style={{
          background:
            'linear-gradient(135deg, #FFFFFF 46%, #D8DCE2 50%, rgba(30,37,46,0.22) 56%, transparent 62%)',
          borderTopLeftRadius: '4px',
        }}
      />
    </>
  );

  const sharedClasses = `group relative inline-flex items-center justify-center overflow-hidden rounded-lg border font-sans font-semibold text-sm tracking-tight px-5 py-3 shadow-sticker transition-shadow duration-200 hover:shadow-sticker-lift select-none ${VARIANT_CLASSES[variant]} ${className}`;

  if (href) {
    return (
      <motion.a
        href={href}
        target={target}
        rel={rel}
        aria-label={ariaLabel}
        data-cursor="grab"
        whileHover={{ y: -2, rotate: -0.6 }}
        whileTap={{ scale: 0.96, y: 0 }}
        transition={{ type: 'spring', stiffness: 460, damping: 28 }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onClick={triggerSnap}
        className={sharedClasses}
      >
        {content}
      </motion.a>
    );
  }

  return (
    <motion.button
      type="button"
      aria-label={ariaLabel}
      data-cursor="grab"
      whileHover={{ y: -2, rotate: -0.6 }}
      whileTap={{ scale: 0.96, y: 0 }}
      animate={peeledSnap ? { scale: 1.03, rotate: -1.2 } : { scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 460, damping: 24 }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onClick={() => {
        triggerSnap();
        onClick?.();
      }}
      className={sharedClasses}
    >
      {content}
    </motion.button>
  );
}
