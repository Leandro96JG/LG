'use client';

import { Github, Instagram, Linkedin, MessageCircle } from 'lucide-react';
import { PORTFOLIO_DATA, type ContactLink } from '@/data/portfolio';

export type SocialContactVariant = 'cards' | 'compact';

interface SocialContactLinksProps {
  variant?: SocialContactVariant;
  className?: string;
}

function ContactIcon({
  id,
  className = 'w-5 h-5',
}: {
  id: ContactLink['id'];
  className?: string;
}) {
  switch (id) {
    case 'whatsapp':
      return <MessageCircle className={`${className} text-orange shrink-0`} aria-hidden="true" />;
    case 'github':
      return <Github className={`${className} text-ink shrink-0`} aria-hidden="true" />;
    case 'linkedin':
      return <Linkedin className={`${className} text-ink shrink-0`} aria-hidden="true" />;
    case 'instagram':
      return <Instagram className={`${className} text-orange shrink-0`} aria-hidden="true" />;
  }
}

function openWhatsApp(): void {
  const { country, area, number } = PORTFOLIO_DATA.profile.whatsappParts;
  window.open(`https://wa.me/${country}${area}${number}`, '_blank', 'noopener,noreferrer');
}

export function SocialContactLinks({
  variant = 'cards',
  className = '',
}: SocialContactLinksProps) {
  if (variant === 'compact') {
    return (
      <div
        role="group"
        aria-label="Redes sociales y contacto"
        className={`flex flex-wrap items-center gap-2.5 ${className}`.trim()}
      >
        {PORTFOLIO_DATA.contactLinks.map((link) => {
          const itemClasses =
            'group inline-flex h-11 w-11 items-center justify-center rounded-xl bg-vinyl border border-diecut shadow-xs hover:border-ink hover:shadow-sticker hover:-translate-y-0.5 transition-all';
          const label = link.id === 'whatsapp' ? 'Contactar por WhatsApp' : `Abrir ${link.label}`;

          if (link.id === 'whatsapp') {
            return (
              <button
                key={link.id}
                type="button"
                onClick={openWhatsApp}
                data-cursor="pointer"
                aria-label={label}
                title={link.label}
                className={itemClasses}
              >
                <ContactIcon id={link.id} className="w-[19px] h-[19px]" />
              </button>
            );
          }

          return (
            <a
              key={link.id}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="pointer"
              aria-label={label}
              title={link.label}
              className={itemClasses}
            >
              <ContactIcon id={link.id} className="w-[19px] h-[19px]" />
            </a>
          );
        })}
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 ${className}`.trim()}>
      {PORTFOLIO_DATA.contactLinks.map((link) => {
        if (link.id === 'whatsapp') {
          return (
            <button
              key={link.id}
              type="button"
              onClick={openWhatsApp}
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
              <div className="font-sans text-sm font-semibold text-ink mt-2.5">{link.label}</div>
            </button>
          );
        }

        return (
          <a
            key={link.id}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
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
            <div className="font-sans text-sm font-semibold text-ink mt-2.5">{link.label}</div>
          </a>
        );
      })}
    </div>
  );
}
