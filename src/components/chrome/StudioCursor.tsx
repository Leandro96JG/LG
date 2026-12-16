'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useReducedMotion } from '@/hooks/useReducedMotion';

type CursorVariant = 'default' | 'grab' | 'grabbing' | 'peel' | 'view' | 'drag' | 'pointer';

interface StudioCursorProps {
  isDarkTheme: boolean;
}

export function StudioCursor({ isDarkTheme }: StudioCursorProps) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [variant, setVariant] = useState<CursorVariant>('default');
  const [isPressed, setIsPressed] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      document.documentElement.classList.remove('has-studio-cursor');
      setEnabled(false);
      return;
    }

    const media = window.matchMedia('(pointer: fine)');
    const syncPointer = () => {
      const ok = media.matches;
      setEnabled(ok);
      document.documentElement.classList.toggle('has-studio-cursor', ok);
    };

    syncPointer();
    media.addEventListener('change', syncPointer);

    return () => {
      document.documentElement.classList.remove('has-studio-cursor');
      media.removeEventListener('change', syncPointer);
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (!enabled || !cursorRef.current) return;

    const el = cursorRef.current;
    gsap.set(el, { xPercent: -50, yPercent: -50, opacity: 0 });

    const xTo = gsap.quickTo(el, 'x', { duration: 0.14, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.14, ease: 'power3.out' });

    let isVisible = false;
    let lastX = 0;
    let lastY = 0;

    const resolveVariant = (target: EventTarget | null): CursorVariant => {
      if (!(target instanceof Element)) return 'default';
      const holder = target.closest<HTMLElement>('[data-cursor]');
      const attr = holder?.dataset.cursor;
      if (
        attr === 'grab' ||
        attr === 'grabbing' ||
        attr === 'peel' ||
        attr === 'view' ||
        attr === 'drag' ||
        attr === 'pointer'
      ) {
        return attr;
      }
      if (target.closest('a, button, [role="button"]')) {
        return 'pointer';
      }
      return 'default';
    };

    const syncAtLastPointer = () => {
      if (!isVisible) return;
      const topEl = document.elementFromPoint(lastX, lastY);
      setVariant(resolveVariant(topEl));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      lastX = e.clientX;
      lastY = e.clientY;
      if (!isVisible) {
        isVisible = true;
        gsap.set(el, { opacity: 1, x: e.clientX, y: e.clientY });
      }
      xTo(e.clientX);
      yTo(e.clientY);
      setVariant(resolveVariant(e.target));
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      lastX = e.clientX;
      lastY = e.clientY;
      setIsPressed(true);
      setVariant(resolveVariant(e.target));
    };

    const onPointerUp = () => {
      setIsPressed(false);
      window.requestAnimationFrame(syncAtLastPointer);
    };

    const onClick = () => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(syncAtLastPointer);
      });
    };

    const onMouseLeave = () => {
      isVisible = false;
      gsap.set(el, { opacity: 0 });
    };

    const observer = new MutationObserver(() => {
      window.requestAnimationFrame(syncAtLastPointer);
    });
    observer.observe(document.body, { childList: true, subtree: true });

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('click', onClick, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('click', onClick);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const activeVariant: CursorVariant =
    isPressed && (variant === 'grab' || variant === 'peel' || variant === 'drag')
      ? 'grabbing'
      : variant;

  const showHand =
    activeVariant === 'grab' ||
    activeVariant === 'grabbing' ||
    activeVariant === 'peel' ||
    activeVariant === 'drag';

  const badgeLabel =
    activeVariant === 'peel'
      ? 'DESPEGAR'
      : activeVariant === 'drag'
        ? 'ARRASTRAR'
        : activeVariant === 'view'
          ? 'VER PLIEGO'
          : null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="fixed top-0 left-0 z-[100] pointer-events-none select-none will-change-transform"
    >
      <div className="relative flex items-center justify-center">
        {showHand ? (
          <div
            className={`flex items-center justify-center w-9 h-9 rounded-full border shadow-md transition-transform duration-150 ${
              activeVariant === 'grabbing' ? 'scale-90' : 'scale-100'
            } ${
              isDarkTheme
                ? 'bg-paper text-ink border-white/25'
                : 'bg-vinyl text-ink border-ink/20'
            }`}
          >
            {activeVariant === 'grabbing' ? (
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 11V7a2 2 0 0 0-4 0v2" />
                <path d="M14 9V6a2 2 0 0 0-4 0v3" />
                <path d="M10 9V7a2 2 0 0 0-4 0v5" />
                <path d="M6 12v1a6 6 0 0 0 12 0v-2a2 2 0 0 0-4 0" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2" />
                <path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2" />
                <path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8" />
                <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
              </svg>
            )}
          </div>
        ) : activeVariant === 'view' ? (
          <div className="w-10 h-10 rounded-full bg-orange text-vinyl flex items-center justify-center shadow-md">
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="3" x2="12" y2="21" />
              <line x1="3" y1="12" x2="21" y2="12" />
            </svg>
          </div>
        ) : activeVariant === 'pointer' ? (
          <div className="w-5 h-5 rounded-full border-2 border-orange bg-orange/15 transition-transform duration-150 scale-110" />
        ) : (
          <div
            className={`w-3.5 h-3.5 rounded-full border transition-colors duration-200 flex items-center justify-center ${
              isDarkTheme ? 'border-paper/60' : 'border-ink/45'
            }`}
          >
            <span className="w-1 h-1 rounded-full bg-orange" />
          </div>
        )}

        {badgeLabel && (
          <span
            className={`absolute left-11 whitespace-nowrap px-2 py-0.5 rounded font-mono text-[10px] tracking-wider font-medium shadow-sm ${
              activeVariant === 'peel' || activeVariant === 'view'
                ? 'bg-orange text-vinyl'
                : 'bg-ink text-paper'
            }`}
          >
            {badgeLabel}
          </span>
        )}
      </div>
    </div>
  );
}
