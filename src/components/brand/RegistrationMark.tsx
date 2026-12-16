import type { SVGProps } from 'react';

interface RegistrationMarkProps extends SVGProps<SVGSVGElement> {
  variant?: 'filled' | 'open';
}

/**
 * Precision print registration crosshair (⌖) reused across layout corners, rulers and scroll cues.
 */
export function RegistrationMark({
  variant = 'filled',
  className = 'w-4 h-4',
  ...props
}: RegistrationMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="6" stroke="currentColor" strokeWidth="1.5" />
      {variant === 'filled' && <circle cx="12" cy="12" r="2.2" fill="currentColor" />}
      <line x1="12" y1="2" x2="12" y2="22" stroke="currentColor" strokeWidth="1.4" />
      <line x1="2" y1="12" x2="22" y2="12" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/**
 * Subtle 6x6px CMYK offset proof calibration squares placed only in technical sheet margins.
 */
export function CmykProofBar({ dark = false }: { dark?: boolean }) {
  return (
    <div className="inline-flex items-center gap-[3px]" aria-hidden="true" title="Testigos de calibración CMYK">
      <span className="w-1.5 h-1.5 rounded-[1px] bg-cmyk-c" />
      <span className="w-1.5 h-1.5 rounded-[1px] bg-cmyk-m" />
      <span
        className={`w-1.5 h-1.5 rounded-[1px] bg-cmyk-y ${
          dark ? 'border border-white/20' : 'border border-ink/15'
        }`}
      />
      <span className={`w-1.5 h-1.5 rounded-[1px] ${dark ? 'bg-paper' : 'bg-ink'}`} />
    </div>
  );
}
