'use client';

import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import { RegistrationMark } from '@/components/brand/RegistrationMark';
import { HeroVinylScene } from '@/components/canvas/HeroVinylScene';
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
      className="relative min-h-screen flex flex-col justify-center px-6 sm:px-14 lg:px-24 pt-28 pb-32 max-w-7xl mx-auto"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
        {/* Left: Editorial Developer Typography */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-paper-pressed border border-diecut">
            <span className="w-1.5 h-1.5 rounded-full bg-orange" aria-hidden="true" />
            <span className="font-mono text-[11px] tracking-[0.16em] text-ink-secondary">
              {PORTFOLIO_DATA.profile.tagline}
            </span>
          </div>

          <h1
            ref={titleRef}
            className="font-display font-extrabold text-[clamp(2.9rem,6.8vw,5.9rem)] leading-[0.93] tracking-[-0.035em] text-ink md:will-change-transform"
          >
            {PORTFOLIO_DATA.profile.fullName}
          </h1>

          <p
            ref={thesisRef}
            className="font-display font-semibold text-2xl sm:text-4xl text-ink max-w-2xl leading-[1.15]"
          >
            {PORTFOLIO_DATA.profile.thesisLine1}{' '}
            {PORTFOLIO_DATA.profile.thesisLine2Prefix}
            <span className="text-orange">{PORTFOLIO_DATA.profile.thesisLine2Accent}</span>
          </p>

          <p className="font-sans text-base sm:text-lg text-ink-secondary max-w-xl leading-relaxed">
            {PORTFOLIO_DATA.profile.bioLead}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <PeelButton onClick={() => scrollTo('#proyectos')} variant="orange">
              Ver Proyectos ↗
            </PeelButton>
            <PeelButton onClick={() => scrollTo('#contacto')} variant="vinyl">
              Contáctame
            </PeelButton>
          </div>
        </div>

        {/* Right: Architectural 3D Web / Software / Mobile Sculpture */}
        <div className="lg:col-span-5">
          <HeroVinylScene />
        </div>
      </div>

      {/* Scroll registration indicator */}
      <button
        type="button"
        onClick={() => scrollTo('#proyectos')}
        data-cursor="pointer"
        className="hidden sm:inline-flex items-center gap-2.5 self-start mt-10 font-mono text-[11px] tracking-[0.16em] text-guide hover:text-ink transition-colors"
      >
        <RegistrationMark className="w-4 h-4 text-orange animate-spin [animation-duration:18s]" />
        <span>SCROLL PARA EXPLORAR</span>
      </button>
    </section>
  );
}
