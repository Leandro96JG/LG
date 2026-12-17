'use client';

import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { RegistrationMark } from '@/components/brand/RegistrationMark';
import { HeroDesktopBackdrop, HeroVinylScene } from '@/components/canvas/HeroVinylScene';
import { useSmoothScroll } from '@/components/chrome/SmoothScrollProvider';
import { PeelButton } from '@/components/ui/PeelButton';
import { PORTFOLIO_DATA } from '@/data/portfolio';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface HeroSectionProps {
  readyToAnimate: boolean;
}

export function HeroSection({ readyToAnimate }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const thesisRef = useRef<HTMLParagraphElement>(null);
  const [desktop3DSupported, setDesktop3DSupported] = useState(false);
  const [desktopCanvasReady, setDesktopCanvasReady] = useState(false);
  const { scrollTo, lenisVelocityRef } = useSmoothScroll();
  const reducedMotion = useReducedMotion();

  // Gentle non-hiding settle when portal reveal finishes so content stays crisp inside the hole
  useEffect(() => {
    if (!readyToAnimate || reducedMotion || !titleRef.current || !thesisRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        [titleRef.current, thesisRef.current],
        { y: 8 },
        {
          y: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform',
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [readyToAnimate, reducedMotion]);

  // Subtle velocity skew response on desktop only while actively scrolling through Hero
  useEffect(() => {
    const titleEl = titleRef.current;
    const sectionEl = sectionRef.current;
    if (reducedMotion || !titleEl || !sectionEl) return;

    const desktopQuery = window.matchMedia('(pointer: fine) and (min-width: 768px)');
    let rafId = 0;
    let isHeroVisible = true;
    let hasSkew = false;
    let listening = false;
    let observer: IntersectionObserver | null = null;

    const clearSkew = () => {
      if (hasSkew && titleRef.current) {
        titleRef.current.style.transform = '';
        hasSkew = false;
      }
    };

    const tick = () => {
      rafId = 0;
      const currentTitle = titleRef.current;
      const velocity = lenisVelocityRef.current;

      if (!currentTitle || !isHeroVisible || Math.abs(velocity) <= 0.05) {
        clearSkew();
        return;
      }

      const v = Math.max(-18, Math.min(18, velocity * 0.18));
      currentTitle.style.transform = `skewY(${(v * 0.09).toFixed(3)}deg)`;
      hasSkew = true;
      rafId = window.requestAnimationFrame(tick);
    };

    const onScroll = () => {
      if (!isHeroVisible || rafId !== 0) return;
      if (Math.abs(lenisVelocityRef.current) > 0.05) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        clearSkew();
      }
    };

    const enableDesktopSkew = () => {
      if (listening) return;
      listening = true;
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isHeroVisible = Boolean(entry?.isIntersecting);
          if (!isHeroVisible) {
            if (rafId !== 0) {
              window.cancelAnimationFrame(rafId);
              rafId = 0;
            }
            clearSkew();
          }
        },
        { threshold: 0.01 },
      );
      observer.observe(sectionEl);
      window.addEventListener('scroll', onScroll, { passive: true });
    };

    const disableDesktopSkew = () => {
      if (!listening) return;
      listening = false;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      observer?.disconnect();
      observer = null;
      window.removeEventListener('scroll', onScroll);
      clearSkew();
    };

    const syncMode = () => {
      if (desktopQuery.matches) {
        enableDesktopSkew();
      } else {
        disableDesktopSkew();
      }
    };

    syncMode();
    desktopQuery.addEventListener('change', syncMode);

    return () => {
      desktopQuery.removeEventListener('change', syncMode);
      disableDesktopSkew();
    };
  }, [lenisVelocityRef, reducedMotion]);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative w-full min-h-[100svh] flex flex-col justify-center pt-20 sm:pt-24 lg:pt-28 pb-28 sm:pb-32 overflow-x-clip"
    >
      {/* Full-bleed desktop 3D LG sculpture layer behind editorial content */}
      <HeroDesktopBackdrop
        readyToAnimate={readyToAnimate}
        sectionRef={sectionRef}
        onSupportChange={setDesktop3DSupported}
        onCanvasReadyChange={setDesktopCanvasReady}
      />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-14 lg:px-24 lg:pointer-events-none">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-6 items-center">
          {/* Visual-first on mobile (above the fold), right column spacer/preview on desktop */}
          <div className="order-1 lg:order-2 lg:col-span-6 lg:pointer-events-none">
            {desktop3DSupported ? (
              <div
                aria-hidden="true"
                className={`hidden lg:block transition-opacity duration-300 pointer-events-none ${
                  desktopCanvasReady && readyToAnimate ? 'opacity-0' : 'opacity-100'
                }`}
              >
                <HeroVinylScene staticPreview sectionRef={sectionRef} />
              </div>
            ) : (
              <HeroVinylScene sectionRef={sectionRef} />
            )}
          </div>

          {/* Left on desktop, Second on mobile: Editorial Developer Typography */}
          <div className="order-2 lg:order-1 lg:col-span-6 space-y-3.5 sm:space-y-5 lg:space-y-6">
            <div className="inline-flex max-w-full items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full bg-paper-pressed border border-diecut">
              <span className="w-1.5 h-1.5 rounded-full bg-orange shrink-0" aria-hidden="true" />
              <span className="font-mono text-[9px] sm:text-[11px] tracking-[0.055em] sm:tracking-[0.15em] text-ink-secondary whitespace-nowrap">
                {PORTFOLIO_DATA.profile.tagline}
              </span>
            </div>

            <h1
              ref={titleRef}
              className="font-display font-extrabold text-[clamp(2.35rem,9.6vw,3.1rem)] sm:text-[clamp(3rem,6.4vw,4.5rem)] lg:text-[clamp(3rem,4.9vw,5.1rem)] leading-[0.94] tracking-[-0.035em] text-ink md:will-change-transform"
            >
              {PORTFOLIO_DATA.profile.fullName}
            </h1>

            <p
              ref={thesisRef}
              className="font-display font-semibold text-xl sm:text-3xl lg:text-[2.15rem] text-ink max-w-2xl leading-[1.15]"
            >
              {PORTFOLIO_DATA.profile.thesisLine1}{' '}
              {PORTFOLIO_DATA.profile.thesisLine2Prefix}
              <span className="text-orange">{PORTFOLIO_DATA.profile.thesisLine2Accent}</span>
            </p>

            <p className="font-sans text-sm sm:text-base lg:text-lg text-ink-secondary max-w-xl leading-relaxed">
              {PORTFOLIO_DATA.profile.bioLead}
            </p>

            <div className="pt-1 sm:pt-2 flex flex-wrap items-center gap-3 sm:gap-4 lg:pointer-events-auto">
              <PeelButton onClick={() => scrollTo('#proyectos')} variant="orange">
                Ver Proyectos ↗
              </PeelButton>
              <PeelButton onClick={() => scrollTo('#contacto')} variant="vinyl">
                Contáctame
              </PeelButton>
            </div>
          </div>
        </div>

        {/* Scroll registration indicator */}
        <button
          type="button"
          onClick={() => scrollTo('#proyectos')}
          data-cursor="pointer"
          className="hidden lg:inline-flex items-center gap-2.5 self-start mt-8 font-mono text-[11px] tracking-[0.16em] text-guide hover:text-ink transition-colors lg:pointer-events-auto"
        >
          <RegistrationMark className="w-4 h-4 text-orange animate-spin [animation-duration:18s]" />
          <span>SCROLL PARA EXPLORAR</span>
        </button>
      </div>
    </section>
  );
}
