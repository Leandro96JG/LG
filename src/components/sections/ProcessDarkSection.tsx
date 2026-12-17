'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useEffect, useRef } from 'react';
import { RegistrationMark } from '@/components/brand/RegistrationMark';
import { PORTFOLIO_DATA } from '@/data/portfolio';
import { useReducedMotion } from '@/hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * Dark technical section (#1E252E) entered via Die-Cut Optical Expand (Apertura de Troquel ⌖)
 * presenting the 3 core engineering pillars.
 */
export function ProcessDarkSection() {
  const wrapperRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const sheet = sheetRef.current;
    const heading = headingRef.current;
    if (!wrapper || !sheet || !heading || reducedMotion) return;

    let cancelled = false;
    let ctx: gsap.Context | null = null;

    const init = async () => {
      await document.fonts.ready;
      if (cancelled) return;

      const isDesktop = window.matchMedia('(min-width: 768px)').matches;

      ctx = gsap.context(() => {
        // Die-Cut Expand transition on desktop (Apertura de Troquel ⌖)
        if (isDesktop) {
          gsap.fromTo(
            sheet,
            { clipPath: 'inset(4% 5% round 28px)' },
            {
              clipPath: 'inset(0% 0% round 0px)',
              ease: 'none',
              scrollTrigger: {
                trigger: wrapper,
                start: 'top 88%',
                end: 'top 15%',
                scrub: 0.6,
              },
            },
          );

          const marks = gsap.utils.toArray<HTMLElement>(wrapper.querySelectorAll('[data-die-mark]'));
          marks.forEach((mark) => {
            gsap.fromTo(
              mark,
              { scale: 0.85, rotate: 0 },
              {
                scale: 1.1,
                rotate: 45,
                ease: 'none',
                scrollTrigger: {
                  trigger: wrapper,
                  start: 'top 88%',
                  end: 'top 15%',
                  scrub: 0.6,
                },
              },
            );
          });
        }

        // Heading SplitText reveal
        SplitText.create(heading, {
          type: 'lines,words',
          mask: 'lines',
          autoSplit: true,
          onSplit(self) {
            return gsap.from(self.words, {
              yPercent: 105,
              opacity: 0,
              duration: 0.8,
              stagger: 0.055,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: heading,
                start: 'top 84%',
                once: true,
              },
            });
          },
        });
      }, wrapper);
    };

    void init();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [reducedMotion]);

  return (
    <section id="proceso" ref={wrapperRef} className="relative py-6 sm:py-10">
      <div
        ref={sheetRef}
        className="relative bg-ink text-paper overflow-hidden px-6 sm:px-14 lg:px-24 pt-28 pb-24 sm:py-32 lg:py-36"
      >
        {/* 4 Die-Cut Registration Marks anchoring the optical aperture */}
        <RegistrationMark
          data-die-mark
          className="hidden md:block absolute top-8 left-8 w-5 h-5 text-orange/80 pointer-events-none"
        />
        <RegistrationMark
          data-die-mark
          className="hidden md:block absolute top-8 right-12 w-5 h-5 text-orange/80 pointer-events-none"
        />
        <RegistrationMark
          data-die-mark
          className="hidden md:block absolute bottom-8 left-8 w-5 h-5 text-orange/80 pointer-events-none"
        />
        <RegistrationMark
          data-die-mark
          className="hidden md:block absolute bottom-8 right-12 w-5 h-5 text-orange/80 pointer-events-none"
        />

        {/* Subtle technical grid inside dark sheet */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundSize: '36px 36px',
            backgroundImage:
              'linear-gradient(to right, rgba(247,247,245,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(247,247,245,0.06) 1px, transparent 1px)',
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-paper/15 pb-4 mb-10 font-mono text-[11px] tracking-[0.16em] text-paper/65">
            <span className="inline-flex items-center gap-2 text-orange">
              <RegistrationMark className="w-3.5 h-3.5" />
              <span>03 // INGENIERÍA &amp; PROCESO</span>
            </span>
            <span>TOLERANCIA 0.1MM</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end mb-12 lg:mb-14">
            <div className="lg:col-span-7">
              <h2
                ref={headingRef}
                className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-[1.02] tracking-[-0.03em] text-paper"
              >
                Sistemas pensados al <span className="text-orange">milímetro.</span>
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="font-sans text-base sm:text-lg text-paper/75 leading-relaxed">
                Cada línea de código responde a un objetivo concreto: arquitectura sólida en
                servidor, software confiable y experiencias rápidas en web, PC y celular.
              </p>
            </div>
          </div>

          {/* 3 Capabilities Pillars */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            {PORTFOLIO_DATA.capabilities.map((cap) => (
              <article
                key={cap.index}
                className="rounded-2xl border border-paper/15 bg-paper/[0.03] p-6 sm:p-7 flex flex-col justify-between transition-colors hover:border-orange/60"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-xs mb-5">
                    <span className="text-orange tracking-[0.14em]">{cap.code}</span>
                    <span className="text-paper/45">{cap.index}</span>
                  </div>

                  <h3 className="font-display font-bold text-2xl text-paper tracking-tight">
                    {cap.title}
                  </h3>
                  <p className="font-sans text-sm sm:text-base text-paper/75 mt-3 leading-relaxed">
                    {cap.description}
                  </p>

                  <ul className="mt-6 space-y-2.5 border-t border-paper/10 pt-5">
                    {cap.deliverables.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 font-sans text-sm text-paper/85"
                      >
                        <span className="text-orange mt-1 text-xs" aria-hidden="true">
                          ⌖
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-dashed border-paper/15 flex flex-wrap gap-1.5">
                  {cap.stack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 rounded-md bg-paper/10 border border-paper/15 font-mono text-[11px] text-paper/90"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
