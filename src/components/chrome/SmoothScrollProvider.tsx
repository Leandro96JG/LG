'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { type LenisRef, ReactLenis, useLenis } from 'lenis/react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

interface SmoothScrollContextValue {
  stopScroll: () => void;
  startScroll: () => void;
  scrollTo: (target: string | number, offset?: number) => void;
  lenisVelocityRef: MutableRefObject<number>;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue | null>(null);

function ScrollTriggerSync({
  lenisVelocityRef,
}: {
  lenisVelocityRef: MutableRefObject<number>;
}) {
  useLenis((lenis) => {
    lenisVelocityRef.current = lenis.velocity;
    ScrollTrigger.update();
  });
  return null;
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);
  const lenisVelocityRef = useRef<number>(0);
  const reducedMotion = useReducedMotion();
  const [isDesktopFinePointer, setIsDesktopFinePointer] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine) and (min-width: 768px)');
    const sync = () => setIsDesktopFinePointer(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const useLenisSmooth = isDesktopFinePointer && !reducedMotion;

  useEffect(() => {
    if (!useLenisSmooth) {
      lenisVelocityRef.current = 0;
      return;
    }

    const update = (time: number) => {
      lenisRef.current?.lenis?.raf(time * 1000);
    };

    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(update);
      lenisVelocityRef.current = 0;
    };
  }, [useLenisSmooth]);

  const stopScroll = useCallback(() => {
    const lenis = lenisRef.current?.lenis;
    if (lenis) {
      lenis.stop();
      return;
    }
    document.documentElement.style.overflow = 'hidden';
  }, []);

  const startScroll = useCallback(() => {
    const lenis = lenisRef.current?.lenis;
    if (lenis) {
      lenis.start();
      return;
    }
    document.documentElement.style.overflow = '';
  }, []);

  const scrollTo = useCallback(
    (target: string | number, offset = 0) => {
      const lenis = lenisRef.current?.lenis;
      if (lenis && useLenisSmooth) {
        lenis.scrollTo(target, { offset, duration: 1.05 });
        return;
      }

      const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
      if (typeof target === 'number') {
        window.scrollTo({ top: target, behavior });
        return;
      }

      const selector = target.startsWith('#') ? target : `#${target}`;
      const el = document.querySelector(selector);
      if (el) {
        el.scrollIntoView({ behavior });
      }
    },
    [reducedMotion, useLenisSmooth],
  );

  const contextValue = useMemo<SmoothScrollContextValue>(
    () => ({
      stopScroll,
      startScroll,
      scrollTo,
      lenisVelocityRef,
    }),
    [stopScroll, startScroll, scrollTo],
  );

  if (!useLenisSmooth) {
    return (
      <SmoothScrollContext.Provider value={contextValue}>
        {children}
      </SmoothScrollContext.Provider>
    );
  }

  return (
    <SmoothScrollContext.Provider value={contextValue}>
      <ReactLenis
        root
        ref={lenisRef}
        options={{
          autoRaf: false,
          lerp: 0.095,
          smoothWheel: true,
          wheelMultiplier: 0.95,
        }}
      >
        <ScrollTriggerSync lenisVelocityRef={lenisVelocityRef} />
        {children}
      </ReactLenis>
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll(): SmoothScrollContextValue {
  const ctx = useContext(SmoothScrollContext);
  if (!ctx) {
    throw new Error('useSmoothScroll must be used inside SmoothScrollProvider');
  }
  return ctx;
}
