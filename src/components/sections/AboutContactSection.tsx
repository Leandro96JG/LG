'use client';

import {
  Check,
  Copy,
  Github,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useRef, useState } from 'react';
import { LGPrintStudioLockup } from '@/components/brand/LGLogoMark';
import { RegistrationMark } from '@/components/brand/RegistrationMark';
import { useSmoothScroll } from '@/components/chrome/SmoothScrollProvider';
import { PeelButton } from '@/components/ui/PeelButton';
import {
  PORTFOLIO_DATA,
  type CollectibleStickerSpec,
  type ContactLink,
} from '@/data/portfolio';

const RESPONSIVE_STICKER_OFFSETS: Record<
  CollectibleStickerSpec['kind'],
  { leftPct: number; topPct: number }
> = {
  'full-stack': { leftPct: 6, topPct: 7 },
  'hand-coded': { leftPct: 58, topPct: 18 },
  'freelance-exp': { leftPct: 8, topPct: 40 },
  'mobile-pc': { leftPct: 42, topPct: 58 },
  'print-studio': { leftPct: 10, topPct: 76 },
};

function StickerFace({ kind }: { kind: CollectibleStickerSpec['kind'] }) {
  switch (kind) {
    case 'full-stack':
      return (
        <div className="px-4 py-2.5 rounded-xl bg-ink text-paper border-2 border-vinyl shadow-sticker inline-flex items-center gap-2 whitespace-nowrap">
          <RegistrationMark className="w-3.5 h-3.5 text-orange" />
          <span className="font-display font-bold text-xs sm:text-sm tracking-tight">
            FULL-STACK DEV
          </span>
        </div>
      );
    case 'hand-coded':
      return (
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-ink text-paper border-4 border-vinyl shadow-sticker flex flex-col items-center justify-center text-center p-2">
          <RegistrationMark className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange mb-1" />
          <span className="font-mono text-[9px] sm:text-[10px] tracking-[0.14em] font-semibold leading-tight">
            100% HAND
            <br />
            CODED
          </span>
        </div>
      );
    case 'freelance-exp':
      return (
        <div className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-orange text-vinyl border-2 border-vinyl shadow-sticker inline-flex items-center gap-2 whitespace-nowrap">
          <RegistrationMark className="w-3.5 h-3.5 text-vinyl" />
          <span className="font-display font-bold text-xs sm:text-sm tracking-tight">
            4+ AÑOS FREELANCE
          </span>
        </div>
      );
    case 'mobile-pc':
      return (
        <div className="px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl bg-vinyl text-ink border-2 border-ink shadow-sticker font-mono text-[11px] sm:text-xs font-semibold tracking-tight whitespace-nowrap">
          WEB <span className="text-orange">+</span> SOFTWARE <span className="text-orange">+</span> APPS
        </div>
      );
    case 'print-studio':
      return (
        <div className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl bg-vinyl border border-diecut shadow-sticker whitespace-nowrap">
          <LGPrintStudioLockup compact />
        </div>
      );
  }
}

function ContactIcon({ id }: { id: ContactLink['id'] }) {
  switch (id) {
    case 'whatsapp':
      return <MessageCircle className="w-5 h-5 text-orange shrink-0" />;
    case 'github':
      return <Github className="w-5 h-5 text-ink shrink-0" />;
    case 'linkedin':
      return <Linkedin className="w-5 h-5 text-ink shrink-0" />;
    case 'instagram':
      return <Instagram className="w-5 h-5 text-orange shrink-0" />;
  }
}

export function AboutContactSection() {
  const boardRef = useRef<HTMLDivElement>(null);
  const { scrollTo } = useSmoothScroll();
  const [copied, setCopied] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [topZById, setTopZById] = useState<Record<string, number>>({});
  const [zCounter, setZCounter] = useState(10);

  const buildEmailAddress = () => {
    const { user, domain } = PORTFOLIO_DATA.profile.emailParts;
    return `${user}@${domain}`;
  };

  const handleOpenEmail = () => {
    window.location.href = `mailto:${buildEmailAddress()}`;
  };

  const handleCopyEmail = async () => {
    const address = buildEmailAddress();
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${address}`;
    }
  };

  const handleOpenWhatsApp = () => {
    const { country, area, number } = PORTFOLIO_DATA.profile.whatsappParts;
    window.open(`https://wa.me/${country}${area}${number}`, '_blank', 'noopener,noreferrer');
  };

  const bringToFront = (id: string) => {
    const nextZ = zCounter + 1;
    setZCounter(nextZ);
    setTopZById((prev) => ({ ...prev, [id]: nextZ }));
  };

  const handleResetStickers = () => {
    setResetKey((k) => k + 1);
    setTopZById({});
  };

  return (
    <section
      id="sobre-mi"
      className="relative px-6 sm:px-14 lg:px-24 pt-28 sm:pt-32 pb-32 max-w-7xl mx-auto"
    >
      {/* Top technical divider */}
      <div className="flex items-center justify-between border-t border-dashed border-diecut pt-4 mb-12 font-mono text-[11px] tracking-[0.16em] text-guide">
        <span className="inline-flex items-center gap-2">
          <RegistrationMark className="w-3.5 h-3.5 text-orange" />
          <span>04 // SOBRE MÍ &amp; CONTACTO</span>
        </span>
        <span>{PORTFOLIO_DATA.profile.coordinates}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
        {/* Left Column: Developer Bio + Privacy-first Contact */}
        <div className="lg:col-span-6 space-y-7">
          <h2 className="font-display font-extrabold text-4xl sm:text-5xl tracking-[-0.03em] leading-[1.04] text-ink">
            Código pensado para <span className="text-orange">resolver problemas reales.</span>
          </h2>

          <p className="font-sans text-lg text-ink leading-relaxed font-medium">
            {PORTFOLIO_DATA.profile.bioLead}
          </p>

          <p className="font-sans text-base text-ink-secondary leading-relaxed">
            {PORTFOLIO_DATA.profile.bioBody}
          </p>

          {/* Direct Contact Card — zero personal addresses or numbers displayed in DOM */}
          <div
            id="contacto"
            className="scroll-mt-28 pt-6 border-t border-dashed border-diecut space-y-5"
          >
            <div className="font-mono text-xs tracking-[0.14em] text-guide uppercase">
              Contacto Directo // {PORTFOLIO_DATA.profile.coordinates}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <PeelButton onClick={handleOpenEmail} variant="orange">
                <span className="inline-flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  <span>Enviar Email</span>
                </span>
              </PeelButton>

              <button
                type="button"
                onClick={handleCopyEmail}
                data-cursor="pointer"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-vinyl border border-diecut font-sans text-sm font-medium text-ink hover:border-ink transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-orange" />
                    <span>¡Email copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-ink-secondary" />
                    <span>Copiar Email</span>
                  </>
                )}
              </button>
            </div>

            {/* Clean Icon + Title Redirect Cards (No personal handles or phone numbers exposed) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {PORTFOLIO_DATA.contactLinks.map((link) => {
                if (link.id === 'whatsapp') {
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={handleOpenWhatsApp}
                      data-cursor="pointer"
                      aria-label="Contactar por WhatsApp"
                      className="group rounded-xl bg-vinyl border border-diecut px-3.5 py-3.5 hover:border-ink transition-all hover:-translate-y-0.5 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <ContactIcon id={link.id} />
                        <span className="text-orange font-mono text-xs group-hover:translate-x-0.5 transition-transform">
                          ↗
                        </span>
                      </div>
                      <div className="font-sans text-sm font-semibold text-ink mt-2.5">
                        {link.label}
                      </div>
                    </button>
                  );
                }

                return (
                  <a
                    key={link.id}
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="pointer"
                    aria-label={`Abrir ${link.label}`}
                    className="group rounded-xl bg-vinyl border border-diecut px-3.5 py-3.5 hover:border-ink transition-all hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between">
                      <ContactIcon id={link.id} />
                      <span className="text-orange font-mono text-xs group-hover:translate-x-0.5 transition-transform">
                        ↗
                      </span>
                    </div>
                    <div className="font-sans text-sm font-semibold text-ink mt-2.5">
                      {link.label}
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Developer & Brand Sticker Sheet */}
        <div className="lg:col-span-6">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-[11px] tracking-[0.14em] text-ink-secondary">
              STACK &amp; PERFIL // ARRASTRA LOS STICKERS
            </span>
            <button
              type="button"
              onClick={handleResetStickers}
              data-cursor="pointer"
              className="font-mono text-[11px] tracking-wider text-orange hover:underline underline-offset-4"
            >
              Reordenar plancha ⌖
            </button>
          </div>

          <div
            ref={boardRef}
            className="relative min-h-[480px] sm:min-h-[450px] rounded-2xl bg-paper-pressed/85 border border-dashed border-ink/25 overflow-hidden select-none p-4"
          >
            {/* Inner sheet corner marks */}
            <RegistrationMark className="absolute top-3 left-3 w-3.5 h-3.5 text-guide/60 pointer-events-none" />
            <RegistrationMark className="absolute bottom-3 right-3 w-3.5 h-3.5 text-guide/60 pointer-events-none" />

            <div
              key={resetKey}
              className="relative w-full h-[448px] sm:h-[418px]"
            >
              {PORTFOLIO_DATA.collectibleStickers.map((sticker, index) => {
                const pos = RESPONSIVE_STICKER_OFFSETS[sticker.kind];
                return (
                  <motion.div
                    key={sticker.id}
                    drag
                    dragConstraints={boardRef}
                    dragElastic={0.12}
                    dragMomentum={false}
                    initial={{ scale: 0.92, opacity: 0, rotate: sticker.initialRotate }}
                    whileInView={{ scale: 1, opacity: 1, rotate: sticker.initialRotate }}
                    viewport={{ once: true, amount: 0.2 }}
                    whileHover={{ scale: 1.04 }}
                    whileDrag={{ scale: 1.08, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    onPointerDown={() => bringToFront(sticker.id)}
                    data-cursor="drag"
                    style={{
                      left: `${pos.leftPct}%`,
                      top: `${pos.topPct}%`,
                      zIndex: topZById[sticker.id] ?? index + 1,
                    }}
                    className="absolute touch-none select-none cursor-grab active:cursor-grabbing"
                    aria-label={`Sticker arrastrable: ${sticker.label}`}
                  >
                    <StickerFace kind={sticker.kind} />
                  </motion.div>
                );
              })}
            </div>

            <div className="absolute bottom-3 left-4 font-mono text-[10px] tracking-[0.14em] text-guide pointer-events-none">
              DESARROLLO FULL-STACK · WEB · SOFTWARE · MOBILE
            </div>
          </div>

          <p className="font-mono text-[11px] text-guide mt-3">
            {PORTFOLIO_DATA.profile.studioNote}
          </p>
        </div>
      </div>

      {/* Minimal Editorial Footer with extra bottom clearance for StickerDock */}
      <footer className="mt-20 pt-8 pb-12 border-t border-diecut flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono text-xs text-guide">
        <span>
          © {PORTFOLIO_DATA.profile.year} {PORTFOLIO_DATA.profile.fullName} · La Rioja, Argentina
        </span>
        <button
          type="button"
          onClick={() => scrollTo(0)}
          data-cursor="pointer"
          className="text-ink hover:text-orange transition-colors"
        >
          Volver arriba ↑
        </button>
      </footer>
    </section>
  );
}
